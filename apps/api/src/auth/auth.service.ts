import { randomUUID } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  type Database,
  decryptPii,
  encryptPii,
  userRecoveryCodes,
  users,
} from '@rental-taydo/db';
import type { AuditAction } from '@rental-taydo/shared-types';
import { and, eq, isNull, sql } from 'drizzle-orm';

import { DB, type DbTransaction } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { permissionsForRoles, isMfaGraceExpired } from '../common/security/permissions.js';
import { RateLimitService } from '../common/security/rate-limit.service.js';
import {
  buildOtpAuthUrl,
  generateRecoveryCode,
  generateTotpSecret,
  hashRecoveryCode,
  normalizeRecoveryCode,
  verifyTotp,
} from '../common/security/totp.js';
import { hashRefreshToken, randomOpaqueToken } from '../common/security/tokens.js';
import { getApiEnv } from '../config/env.js';
import { AuditService } from '../audit/audit.service.js';

import { AuthRepository } from './auth.repository.js';
import type { AuthUserRecord, IssuedTokens, MeDto, SessionMeta } from './auth.types.js';
import { PasswordService } from './password.service.js';
import {
  mfaChallengePayloadSchema,
  parseDurationSeconds,
} from './auth.schemas.js';

const MFA_CHALLENGE_TTL_SECONDS = 300;
const STEP_UP_TTL_SECONDS = 300;
const PASSWORD_HISTORY_LIMIT = 3;
const MAX_FAILED_BEFORE_LOCK_15M = 5;
const MAX_FAILED_BEFORE_LOCK_1H = 10;
const SECRET_AAD_PREFIX = 'user:totp:';

export interface LoginResult {
  readonly mfaRequired: true;
  readonly mfaToken: string;
  readonly expiresInSeconds: number;
}

export interface LoginSuccess {
  readonly mfaRequired: false;
  readonly tokens: IssuedTokens;
  readonly user: MeDto;
}

type RefreshOutcome =
  | { readonly kind: 'invalid' }
  | { readonly kind: 'expired' }
  | { readonly kind: 'reuse' }
  | {
      readonly kind: 'ok';
      readonly userId: string;
      readonly sessionId: string;
      readonly tokenVersion: number;
      readonly roles: AuthUserRecord['roles'];
      readonly refreshToken: string;
    };

@Injectable()
export class AuthService {
  constructor(
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(AuthRepository) private readonly repository: AuthRepository,
    @Inject(PasswordService) private readonly passwords: PasswordService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(RateLimitService) private readonly rateLimit: RateLimitService,
    @Inject(DB) private readonly db: Database,
  ) {}

  async login(
    input: { email: string; password: string },
    meta: SessionMeta & { requestId: string },
  ): Promise<LoginResult | LoginSuccess> {
    const isProd = getApiEnv().NODE_ENV === 'production';
    this.enforceRateLimit(`login:ip:${meta.ip ?? 'unknown'}`, isProd ? 20 : 1000, 900);

    const record = await this.repository.findUserByEmail(input.email);
    if (record === null) {
      await this.passwords.burnEqualTime(input.password);
      throw DomainErrors.invalidCredentials();
    }

    const { user } = record;
    if (user.deletedAt !== null) {
      await this.passwords.burnEqualTime(input.password);
      throw DomainErrors.invalidCredentials();
    }
    if (user.lockedUntil !== null && user.lockedUntil.getTime() > Date.now()) {
      throw DomainErrors.accountLocked(user.lockedUntil);
    }
    if (user.status !== 'ACTIVE') {
      throw DomainErrors.accountInactive();
    }

    const passwordOk = await this.passwords.verify(user.passwordHash, input.password);
    if (!passwordOk) {
      await this.registerFailedLogin(record, meta);
      throw DomainErrors.invalidCredentials();
    }

    if (user.twoFactorEnabled) {
      return {
        mfaRequired: true,
        mfaToken: await this.signMfaChallenge(user.id),
        expiresInSeconds: MFA_CHALLENGE_TTL_SECONDS,
      };
    }

    const tokens = await this.createSession(record, meta);
    return { mfaRequired: false, tokens, user: this.buildMe(record) };
  }

  async verifyMfa(
    input: { mfaToken: string; code: string },
    meta: SessionMeta & { requestId: string },
  ): Promise<LoginSuccess> {
    const isProd = getApiEnv().NODE_ENV === 'production';
    this.enforceRateLimit(`mfa:ip:${meta.ip ?? 'unknown'}`, isProd ? 20 : 1000, 900);

    const payload = await this.verifyMfaChallenge(input.mfaToken);
    this.enforceRateLimit(`mfa:user:${payload.sub}`, MAX_FAILED_BEFORE_LOCK_15M, 900);

    const record = await this.repository.findUserById(payload.sub);
    if (record === null) throw DomainErrors.mfaInvalid();
    const { user } = record;
    if (user.status !== 'ACTIVE' || user.deletedAt !== null) throw DomainErrors.mfaInvalid();
    if (user.lockedUntil !== null && user.lockedUntil.getTime() > Date.now()) {
      throw DomainErrors.accountLocked(user.lockedUntil);
    }

    const tokens = await this.createSession(record, meta, async (tx) => {
      const ok = await this.consumeSecondFactor(tx, record, input.code);
      if (!ok) throw DomainErrors.mfaInvalid();
    });

    return { mfaRequired: false, tokens, user: this.buildMe(record) };
  }

  async refresh(
    rawToken: string,
    meta: SessionMeta & { requestId: string },
  ): Promise<IssuedTokens> {
    const isProd = getApiEnv().NODE_ENV === 'production';
    this.enforceRateLimit(`refresh:ip:${meta.ip ?? 'unknown'}`, isProd ? 60 : 2000, 900);
    const env = getApiEnv();
    const tokenHash = hashRefreshToken(rawToken, env.JWT_REFRESH_SECRET);
    const refreshTtl = parseDurationSeconds(env.JWT_REFRESH_TTL);
    const now = new Date();

    const outcome: RefreshOutcome = await this.db.transaction(async (tx) => {
      const row = await this.repository.findRefreshTokenForUpdate(tx, tokenHash);
      if (row === null) return { kind: 'invalid' };

      if (row.revokedAt !== null) {
        await this.repository.revokeFamily(tx, row.familyId);
        await this.repository.revokeSession(tx, row.sessionId, 'REUSE_DETECTED');
        await this.repository.bumpTokenVersion(tx, row.userId);
        await this.audit.record(tx, {
          actorId: row.userId,
          actorRole: null,
          action: 'REFRESH_REUSE_DETECTED',
          resourceType: 'USER',
          resourceId: row.userId,
          reason: 'Phát hiện dùng lại refresh token đã thu hồi',
          ip: meta.ip,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          before: null,
          after: { familyId: row.familyId, sessionId: row.sessionId },
        });
        return { kind: 'reuse' };
      }

      if (row.expiresAt.getTime() <= now.getTime()) return { kind: 'expired' };

      const sessionRecord = await this.repository.getSession(row.sessionId);
      if (sessionRecord === null) return { kind: 'invalid' };
      if (
        sessionRecord.session.revokedAt !== null ||
        sessionRecord.session.expiresAt.getTime() <= now.getTime() ||
        sessionRecord.user.status !== 'ACTIVE' ||
        sessionRecord.user.deletedAt !== null
      ) {
        return { kind: 'invalid' };
      }

      const record = await this.repository.findUserById(row.userId);
      if (record === null) return { kind: 'invalid' };

      const newToken = randomOpaqueToken();
      const newId = randomUUID();
      // Thứ tự bắt buộc: insert token mới TRƯỚC khi gắn `replaced_by` (FK tự tham chiếu).
      await this.repository.insertRefreshToken(tx, {
        id: newId,
        userId: row.userId,
        sessionId: row.sessionId,
        familyId: row.familyId,
        tokenHash: hashRefreshToken(newToken, env.JWT_REFRESH_SECRET),
        expiresAt: new Date(now.getTime() + refreshTtl * 1000),
        meta,
      });
      await this.repository.rotateRefreshToken(tx, { oldId: row.id, replacedBy: newId });
      await this.repository.touchSession(tx, row.sessionId);

      return {
        kind: 'ok',
        userId: row.userId,
        sessionId: row.sessionId,
        tokenVersion: record.user.tokenVersion,
        roles: record.roles,
        refreshToken: newToken,
      };
    });

    if (outcome.kind === 'reuse') {
      throw DomainErrors.forbidden(
        'REFRESH_TOKEN_REUSED',
        'Refresh token đã bị thu hồi; toàn bộ phiên đã bị hủy.',
      );
    }
    if (outcome.kind !== 'ok') throw DomainErrors.tokenExpired();

    const accessToken = await this.signAccessToken(
      outcome.userId,
      outcome.sessionId,
      outcome.roles,
      outcome.tokenVersion,
    );
    return {
      accessToken,
      refreshToken: outcome.refreshToken,
      csrfToken: randomOpaqueToken(16),
      expiresInSeconds: parseDurationSeconds(env.JWT_ACCESS_TTL),
    };
  }

  async logout(user: RequestUser, meta: RequestContext): Promise<void> {
    await this.db.transaction(async (tx) => {
      await this.repository.revokeSession(tx, user.sessionId, 'LOGOUT');
      await this.audit.record(tx, {
        actorId: user.id,
        actorRole: user.roles.join(',') || null,
        action: 'AUTH_LOGOUT',
        resourceType: 'USER',
        resourceId: user.id,
        reason: 'Người dùng đăng xuất',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: null,
        after: { sessionId: user.sessionId },
      });
    });
  }

  async logoutAll(user: RequestUser, meta: RequestContext): Promise<void> {
    await this.db.transaction(async (tx) => {
      await this.repository.revokeAllSessions(tx, user.id);
      await this.repository.bumpTokenVersion(tx, user.id);
      await this.audit.record(tx, {
        actorId: user.id,
        actorRole: user.roles.join(',') || null,
        action: 'AUTH_LOGOUT',
        resourceType: 'USER',
        resourceId: user.id,
        reason: 'Người dùng thu hồi toàn bộ phiên đăng nhập',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: null,
        after: { allSessions: true },
      });
    });
  }

  async me(user: RequestUser): Promise<MeDto> {
    const record = await this.repository.findUserById(user.id);
    if (record === null) throw DomainErrors.unauthenticated();
    return this.buildMe(record);
  }

  async setupTwoFactor(user: RequestUser): Promise<{
    secret: string;
    otpauthUrl: string;
    recoveryCodes: string[];
  }> {
    const env = getApiEnv();
    const secret = generateTotpSecret();
    const recoveryCodes = Array.from({ length: 10 }, () => generateRecoveryCode());
    const encrypted = encryptPii(secret, env.PII_ENCRYPTION_KEY, SECRET_AAD_PREFIX + user.id);

    await this.db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({
          twoFactorEnabled: false,
          twoFactorSecretEncrypted: encrypted,
          twoFactorConfirmedAt: null,
          lastTotpCounter: null,
        })
        .where(eq(users.id, user.id));
      await tx.delete(userRecoveryCodes).where(eq(userRecoveryCodes.userId, user.id));
      await tx.insert(userRecoveryCodes).values(
        recoveryCodes.map((code) => ({
          userId: user.id,
          codeHash: hashRecoveryCode(code, env.PII_ENCRYPTION_KEY),
        })),
      );
    });

    const record = await this.repository.findUserById(user.id);
    return {
      secret,
      otpauthUrl: buildOtpAuthUrl({
        secret,
        account: record?.user.email ?? user.email,
        issuer: 'TayDo Rental',
      }),
      recoveryCodes,
    };
  }

  async enableTwoFactor(user: RequestUser, code: string, meta: RequestContext): Promise<void> {
    const record = await this.repository.findUserById(user.id);
    if (record === null || record.user.twoFactorSecretEncrypted === null) {
      throw DomainErrors.validation(
        'MFA_SETUP_REQUIRED',
        'Cần gọi /auth/2fa/setup trước khi xác nhận.',
      );
    }

    await this.db.transaction(async (tx) => {
      const ok = await this.consumeSecondFactor(tx, record, code);
      if (!ok) throw DomainErrors.mfaInvalid();
      await tx
        .update(users)
        .set({ twoFactorEnabled: true, twoFactorConfirmedAt: new Date() })
        .where(eq(users.id, user.id));
      await this.audit.record(tx, {
        actorId: user.id,
        actorRole: user.roles.join(',') || null,
        action: 'AUTH_2FA_ENABLED',
        resourceType: 'USER',
        resourceId: user.id,
        reason: 'Bật xác thực hai lớp bằng TOTP',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { twoFactorEnabled: false },
        after: { twoFactorEnabled: true },
      });
    });
  }

  async disableTwoFactor(
    user: RequestUser,
    input: { password: string; code: string },
    meta: RequestContext,
  ): Promise<void> {
    const record = await this.repository.findUserById(user.id);
    if (record === null) throw DomainErrors.unauthenticated();
    if (!record.user.twoFactorEnabled) {
      throw DomainErrors.validation('MFA_NOT_ENABLED', 'Tài khoản chưa bật xác thực hai lớp.');
    }
    const passwordOk = await this.passwords.verify(record.user.passwordHash, input.password);
    if (!passwordOk) throw DomainErrors.invalidCredentials();

    await this.db.transaction(async (tx) => {
      const ok = await this.consumeSecondFactor(tx, record, input.code);
      if (!ok) throw DomainErrors.mfaInvalid();
      await tx
        .update(users)
        .set({
          twoFactorEnabled: false,
          twoFactorSecretEncrypted: null,
          twoFactorConfirmedAt: null,
          lastTotpCounter: null,
        })
        .where(eq(users.id, user.id));
      await tx
        .delete(userRecoveryCodes)
        .where(eq(userRecoveryCodes.userId, user.id));
      await this.repository.revokeAllSessions(tx, user.id);
      await this.repository.bumpTokenVersion(tx, user.id);
      await this.audit.record(tx, {
        actorId: user.id,
        actorRole: user.roles.join(',') || null,
        action: 'AUTH_2FA_DISABLED',
        resourceType: 'USER',
        resourceId: user.id,
        reason: 'Tắt xác thực hai lớp theo yêu cầu chủ tài khoản',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { twoFactorEnabled: true },
        after: { twoFactorEnabled: false },
      });
    });
  }

  async listSessions(user: RequestUser): Promise<
    Array<{
      id: string;
      ip: string | null;
      userAgent: string | null;
      createdAt: string;
      lastUsedAt: string;
      expiresAt: string;
      current: boolean;
    }>
  > {
    const rows = await this.repository.listUserSessions(user.id);
    return rows.map((row) => ({ ...row, current: row.id === user.sessionId }));
  }

  async revokeSession(user: RequestUser, sessionId: string, meta: RequestContext): Promise<void> {
    const record = await this.repository.getSession(sessionId);
    if (record === null || record.session.userId !== user.id) {
      throw DomainErrors.notFound('session');
    }
    await this.db.transaction(async (tx) => {
      await this.repository.revokeSession(tx, sessionId, 'LOGOUT');
      await this.audit.record(tx, {
        actorId: user.id,
        actorRole: user.roles.join(',') || null,
        action: 'AUTH_LOGOUT',
        resourceType: 'USER',
        resourceId: user.id,
        reason: 'Người dùng thu hồi một phiên đăng nhập',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: null,
        after: { sessionId },
      });
    });
  }

  /**
   * Đổi mật khẩu: xác minh mật khẩu hiện tại, chặn trùng mật khẩu hiện tại
   * và 3 hash gần nhất, lưu hash cũ vào lịch sử, thu hồi mọi phiên khác.
   */
  async changePassword(
    user: RequestUser,
    input: { currentPassword: string; newPassword: string },
    meta: RequestContext,
  ): Promise<void> {
    const record = await this.repository.findUserById(user.id);
    if (record === null) throw DomainErrors.unauthenticated();

    const currentOk = await this.passwords.verify(record.user.passwordHash, input.currentPassword);
    if (!currentOk) throw DomainErrors.invalidCredentials();

    const previousHashes = await this.repository.listRecentPasswordHashes(
      user.id,
      PASSWORD_HISTORY_LIMIT,
    );
    for (const hash of [record.user.passwordHash, ...previousHashes]) {
      if (await this.passwords.verify(hash, input.newPassword)) {
        throw DomainErrors.validation(
          'PASSWORD_REUSED',
          'Mật khẩu mới không được trùng mật khẩu hiện tại hoặc 3 mật khẩu gần nhất.',
        );
      }
    }

    const newHash = await this.passwords.hash(input.newPassword);
    await this.db.transaction(async (tx) => {
      await this.repository.insertPasswordHistory(tx, user.id, record.user.passwordHash);
      await this.repository.prunePasswordHistory(tx, user.id, PASSWORD_HISTORY_LIMIT);
      await this.repository.updatePassword(tx, user.id, newHash);
      await this.repository.revokeOtherSessions(tx, user.id, user.sessionId);
      await this.audit.record(tx, {
        actorId: user.id,
        actorRole: user.roles.join(',') || null,
        action: 'PASSWORD_CHANGED',
        resourceType: 'USER',
        resourceId: user.id,
        targetUserId: user.id,
        reason: 'Người dùng tự đổi mật khẩu',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: null,
        after: { otherSessionsRevoked: true },
      });
    });
  }

  /**
   * Phát hành bằng chứng step-up dùng một lần (TTL 5 phút).
   * Yêu cầu tài khoản đã bật 2FA và mã TOTP/mã dự phòng hợp lệ.
   */
  async issueStepUp(
    user: RequestUser,
    code: string,
  ): Promise<{ mfaProof: string; expiresInSeconds: number }> {
    const record = await this.repository.findUserById(user.id);
    if (record === null) throw DomainErrors.unauthenticated();
    if (!record.user.twoFactorEnabled) {
      throw DomainErrors.validation(
        'MFA_NOT_ENABLED',
        'Tài khoản chưa bật xác thực hai lớp nên không cần step-up.',
      );
    }

    const env = getApiEnv();
    const jti = randomUUID();
    const expiresAt = new Date(Date.now() + STEP_UP_TTL_SECONDS * 1000);

    await this.db.transaction(async (tx) => {
      const ok = await this.consumeSecondFactor(tx, record, code);
      if (!ok) throw DomainErrors.mfaInvalid();
      await this.repository.insertStepUpProof(tx, { jti, userId: user.id, expiresAt });
    });

    const mfaProof = await this.jwt.signAsync(
      { sub: user.id, purpose: 'step_up', jti },
      {
        secret: env.JWT_ACCESS_SECRET,
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
        algorithm: 'HS256',
        expiresIn: STEP_UP_TTL_SECONDS,
      },
    );
    return { mfaProof, expiresInSeconds: STEP_UP_TTL_SECONDS };
  }

  private async createSession(
    record: AuthUserRecord,
    meta: SessionMeta & { requestId: string },
    beforeCreate?: (tx: DbTransaction) => Promise<void>,
  ): Promise<IssuedTokens> {
    const env = getApiEnv();
    const accessTtl = parseDurationSeconds(env.JWT_ACCESS_TTL);
    const refreshTtl = parseDurationSeconds(env.JWT_REFRESH_TTL);

    return this.db.transaction(async (tx) => {
      if (beforeCreate !== undefined) await beforeCreate(tx);

      const sessionId = await this.repository.createSession(tx, {
        userId: record.user.id,
        meta,
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
        maxSessions: env.SESSION_MAX_PER_USER,
      });

      const refreshToken = randomOpaqueToken();
      await this.repository.insertRefreshToken(tx, {
        id: randomUUID(),
        userId: record.user.id,
        sessionId,
        familyId: randomUUID(),
        tokenHash: hashRefreshToken(refreshToken, env.JWT_REFRESH_SECRET),
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
        meta,
      });

      await this.repository.registerSuccessfulLogin(tx, record.user.id);
      await this.audit.record(tx, {
        actorId: record.user.id,
        actorRole: record.roles.join(',') || null,
        action: 'AUTH_LOGIN',
        resourceType: 'USER',
        resourceId: record.user.id,
        reason: null,
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: null,
        after: { sessionId },
      });

      const accessToken = await this.signAccessToken(
        record.user.id,
        sessionId,
        record.roles,
        record.user.tokenVersion,
      );

      return {
        accessToken,
        refreshToken,
        csrfToken: randomOpaqueToken(16),
        expiresInSeconds: accessTtl,
      };
    });
  }

  private async registerFailedLogin(
    record: AuthUserRecord,
    meta: SessionMeta & { requestId: string },
  ): Promise<void> {
    const { user, roles } = record;
    const nextCount = user.failedLoginCount + 1;
    let lockedUntil: Date | null = null;
    if (nextCount >= MAX_FAILED_BEFORE_LOCK_1H) {
      lockedUntil = new Date(Date.now() + 3_600_000);
    } else if (nextCount >= MAX_FAILED_BEFORE_LOCK_15M) {
      lockedUntil = new Date(Date.now() + 900_000);
    }

    await this.db.transaction(async (tx) => {
      await this.repository.registerFailedLogin(tx, user.id, nextCount, lockedUntil);
      await this.audit.record(tx, {
        actorId: user.id,
        actorRole: roles.join(',') || null,
        action: 'AUTH_LOGIN_FAILED',
        resourceType: 'USER',
        resourceId: user.id,
        reason: 'Đăng nhập thất bại do sai mật khẩu',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: null,
        after: { failedLoginCount: nextCount, lockedUntil: lockedUntil?.toISOString() ?? null },
      });
    });
  }

  /**
   * Tiêu thụ TOTP hoặc recovery code trong transaction hiện tại.
   * TOTP dùng `last_totp_counter` để chặn replay; recovery code bị đánh dấu `used_at`.
   */
  private async consumeSecondFactor(
    tx: DbTransaction,
    record: AuthUserRecord,
    code: string,
  ): Promise<boolean> {
    const env = getApiEnv();
    const trimmed = code.trim();

    if (/^\d{6}$/.test(trimmed)) {
      if (record.user.twoFactorSecretEncrypted === null) return false;
      let secret: string;
      try {
        secret = decryptPii(
          record.user.twoFactorSecretEncrypted,
          env.PII_ENCRYPTION_KEY,
          SECRET_AAD_PREFIX + record.user.id,
        );
      } catch {
        return false;
      }
      const counter = verifyTotp(secret, trimmed);
      if (counter === null) return false;

      const updated = await tx.execute<{ id: string }>(sql`
        UPDATE users
        SET last_totp_counter = ${counter}
        WHERE id = ${record.user.id}
          AND (last_totp_counter IS NULL OR last_totp_counter < ${counter})
        RETURNING id
      `);
      return updated.length > 0;
    }

    const normalized = normalizeRecoveryCode(trimmed);
    if (normalized.length !== 10) return false;
    const codeHash = hashRecoveryCode(normalized, env.PII_ENCRYPTION_KEY);

    const rows = await tx
      .select({ id: userRecoveryCodes.id })
      .from(userRecoveryCodes)
      .where(
        and(
          eq(userRecoveryCodes.userId, record.user.id),
          eq(userRecoveryCodes.codeHash, codeHash),
          isNull(userRecoveryCodes.usedAt),
        ),
      );
    const found = rows[0];
    if (found === undefined) return false;

    const consumed = await tx
      .update(userRecoveryCodes)
      .set({ usedAt: new Date() })
      .where(and(eq(userRecoveryCodes.id, found.id), isNull(userRecoveryCodes.usedAt)))
      .returning({ id: userRecoveryCodes.id });
    return consumed.length > 0;
  }

  private buildMe(record: AuthUserRecord): MeDto {
    const { user, roles, scopes } = record;
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      status: user.status,
      roles,
      permissions: permissionsForRoles(roles),
      provinceScopes: scopes,
      twoFactorEnabled: user.twoFactorEnabled,
      mfaSetupRequired: !user.twoFactorEnabled && isMfaGraceExpired(roles, user.createdAt),
      mustChangePassword: user.mustChangePassword,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
    };
  }

  private enforceRateLimit(key: string, limit: number, windowSeconds: number): void {
    const result = this.rateLimit.consume(key, limit, windowSeconds);
    if (!result.allowed) throw DomainErrors.rateLimited(result.retryAfterSec);
  }

  private async signAccessToken(
    userId: string,
    sessionId: string,
    roles: AuthUserRecord['roles'],
    tokenVersion: number,
  ): Promise<string> {
    const env = getApiEnv();
    return this.jwt.signAsync(
      {
        sub: userId,
        sid: sessionId,
        roles,
        ver: tokenVersion,
        purpose: 'access',
        jti: randomUUID(),
      },
      {
        secret: env.JWT_ACCESS_SECRET,
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
        algorithm: 'HS256',
        expiresIn: parseDurationSeconds(env.JWT_ACCESS_TTL),
      },
    );
  }

  private async signMfaChallenge(userId: string): Promise<string> {
    const env = getApiEnv();
    return this.jwt.signAsync(
      { sub: userId, purpose: 'mfa', jti: randomUUID() },
      {
        secret: env.JWT_ACCESS_SECRET,
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
        algorithm: 'HS256',
        expiresIn: MFA_CHALLENGE_TTL_SECONDS,
      },
    );
  }

  private async verifyMfaChallenge(token: string): Promise<{ sub: string }> {
    const env = getApiEnv();
    let raw: unknown;
    try {
      raw = await this.jwt.verifyAsync(token, {
        secret: env.JWT_ACCESS_SECRET,
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
        algorithms: ['HS256'],
        clockTolerance: 30,
      });
    } catch {
      throw DomainErrors.mfaInvalid('Phiên xác thực hai lớp đã hết hạn.');
    }
    const parsed = mfaChallengePayloadSchema.safeParse(raw);
    if (!parsed.success) throw DomainErrors.mfaInvalid();
    return { sub: parsed.data.sub };
  }
}

export type { AuditAction };
