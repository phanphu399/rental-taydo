import { Inject, Injectable } from '@nestjs/common';
import {
  type Database,
  passwordHistory,
  refreshTokens,
  roles as rolesTable,
  sessions,
  stepUpProofs,
  userProvinceScopes,
  userRoles,
  users,
  type RefreshTokenRow,
} from '@rental-taydo/db';
import type { RoleCode } from '@rental-taydo/shared-types';
import { and, asc, desc, eq, gt, isNull, ne, sql } from 'drizzle-orm';

import { DB, type DbTransaction } from '../common/database.module.js';

import type { AuthUserRecord, SessionMeta } from './auth.types.js';

interface UserJoinRow {
  readonly user: typeof users.$inferSelect;
  readonly roleCode: string | null;
}

@Injectable()
export class AuthRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    const rows = await this.db
      .select({ user: users, roleCode: rolesTable.code })
      .from(users)
      .leftJoin(userRoles, eq(userRoles.userId, users.id))
      .leftJoin(rolesTable, eq(rolesTable.id, userRoles.roleId))
      .where(and(eq(users.email, email.toLowerCase()), isNull(users.deletedAt)));

    return this.assemble(rows);
  }

  async findUserById(id: string): Promise<AuthUserRecord | null> {
    const rows = await this.db
      .select({ user: users, roleCode: rolesTable.code })
      .from(users)
      .leftJoin(userRoles, eq(userRoles.userId, users.id))
      .leftJoin(rolesTable, eq(rolesTable.id, userRoles.roleId))
      .where(and(eq(users.id, id), isNull(users.deletedAt)));

    return this.assemble(rows);
  }

  async listScopes(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ provinceId: userProvinceScopes.provinceId })
      .from(userProvinceScopes)
      .where(eq(userProvinceScopes.userId, userId));
    return rows.map((row) => row.provinceId);
  }

  async registerFailedLogin(
    tx: DbTransaction,
    userId: string,
    failedCount: number,
    lockedUntil: Date | null,
  ): Promise<void> {
    await tx
      .update(users)
      .set({ failedLoginCount: failedCount, lockedUntil })
      .where(eq(users.id, userId));
  }

  async registerSuccessfulLogin(tx: DbTransaction, userId: string): Promise<void> {
    await tx
      .update(users)
      .set({ failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() })
      .where(eq(users.id, userId));
  }

  async createSession(
    tx: DbTransaction,
    input: {
      userId: string;
      meta: SessionMeta;
      expiresAt: Date;
      maxSessions: number;
    },
  ): Promise<string> {
    const active = await tx
      .select({ id: sessions.id })
      .from(sessions)
      .where(
        and(
          eq(sessions.userId, input.userId),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, new Date()),
        ),
      )
      .orderBy(asc(sessions.lastUsedAt));

    const overflow = active.length - input.maxSessions + 1;
    if (overflow > 0) {
      const toRevoke = active.slice(0, overflow).map((row) => row.id);
      for (const sessionId of toRevoke) {
        await tx
          .update(sessions)
          .set({ revokedAt: new Date(), revokeReason: 'MAX_SESSIONS' })
          .where(eq(sessions.id, sessionId));
        await tx
          .update(refreshTokens)
          .set({ revokedAt: new Date() })
          .where(and(eq(refreshTokens.sessionId, sessionId), isNull(refreshTokens.revokedAt)));
      }
    }

    const inserted = await tx
      .insert(sessions)
      .values({
        userId: input.userId,
        ip: input.meta.ip,
        userAgent: input.meta.userAgent,
        expiresAt: input.expiresAt,
      })
      .returning({ id: sessions.id });

    const session = inserted[0];
    if (session === undefined) {
      throw new Error('Không tạo được session');
    }
    return session.id;
  }

  async insertRefreshToken(
    tx: DbTransaction,
    input: {
      id: string;
      userId: string;
      sessionId: string;
      familyId: string;
      tokenHash: string;
      expiresAt: Date;
      meta: SessionMeta;
    },
  ): Promise<void> {
    await tx.insert(refreshTokens).values({
      id: input.id,
      userId: input.userId,
      sessionId: input.sessionId,
      familyId: input.familyId,
      tokenHash: input.tokenHash,
      ip: input.meta.ip,
      userAgent: input.meta.userAgent,
      expiresAt: input.expiresAt,
    });
  }

  async findRefreshTokenForUpdate(
    tx: DbTransaction,
    tokenHash: string,
  ): Promise<RefreshTokenRow | null> {
    const rows = await tx
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .for('update');
    return rows[0] ?? null;
  }

  async rotateRefreshToken(
    tx: DbTransaction,
    input: { oldId: string; replacedBy: string },
  ): Promise<void> {
    await tx
      .update(refreshTokens)
      .set({ revokedAt: new Date(), replacedBy: input.replacedBy })
      .where(eq(refreshTokens.id, input.oldId));
  }

  async touchSession(tx: DbTransaction, sessionId: string): Promise<void> {
    await tx.update(sessions).set({ lastUsedAt: new Date() }).where(eq(sessions.id, sessionId));
  }

  async getSession(
    sessionId: string,
  ): Promise<{ session: typeof sessions.$inferSelect; user: typeof users.$inferSelect } | null> {
    const rows = await this.db
      .select({ session: sessions, user: users })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(eq(sessions.id, sessionId));
    return rows[0] ?? null;
  }

  async revokeSession(
    tx: DbTransaction,
    sessionId: string,
    reason: 'LOGOUT' | 'REUSE_DETECTED' | 'ADMIN_REVOKE' | 'MAX_SESSIONS',
  ): Promise<void> {
    await tx
      .update(sessions)
      .set({ revokedAt: new Date(), revokeReason: reason })
      .where(eq(sessions.id, sessionId));
    await tx
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.sessionId, sessionId), isNull(refreshTokens.revokedAt)));
  }

  async revokeFamily(tx: DbTransaction, familyId: string): Promise<void> {
    await tx
      .update(refreshTokens)
      .set({ revokedAt: new Date(), reuseDetected: true })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
  }

  async revokeAllSessions(tx: DbTransaction, userId: string): Promise<void> {
    await tx
      .update(sessions)
      .set({ revokedAt: new Date(), revokeReason: 'ADMIN_REVOKE' })
      .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
    await tx
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
  }

  async bumpTokenVersion(tx: DbTransaction, userId: string): Promise<void> {
    await tx
      .update(users)
      .set({ tokenVersion: sql`${users.tokenVersion} + 1` })
      .where(eq(users.id, userId));
  }

  /** `limit` hash gần nhất, mới nhất trước — dùng để chặn tái sử dụng mật khẩu. */
  async listRecentPasswordHashes(userId: string, limit: number): Promise<string[]> {
    const rows = await this.db
      .select({ passwordHash: passwordHistory.passwordHash })
      .from(passwordHistory)
      .where(eq(passwordHistory.userId, userId))
      .orderBy(desc(passwordHistory.createdAt))
      .limit(limit);
    return rows.map((row) => row.passwordHash);
  }

  async insertPasswordHistory(
    tx: DbTransaction,
    userId: string,
    passwordHash: string,
  ): Promise<void> {
    await tx.insert(passwordHistory).values({ userId, passwordHash });
  }

  /** Giữ tối đa `keep` bản ghi mới nhất; xóa phần cũ hơn để bảng không phình. */
  async prunePasswordHistory(tx: DbTransaction, userId: string, keep: number): Promise<void> {
    await tx.execute(sql`
      DELETE FROM password_history
      WHERE user_id = ${userId}::uuid
        AND id NOT IN (
          SELECT id FROM password_history
          WHERE user_id = ${userId}::uuid
          ORDER BY created_at DESC, id DESC
          LIMIT ${keep}
        )
    `);
  }

  async updatePassword(tx: DbTransaction, userId: string, passwordHash: string): Promise<void> {
    await tx
      .update(users)
      .set({
        passwordHash,
        passwordChangedAt: new Date(),
        mustChangePassword: false,
        failedLoginCount: 0,
        lockedUntil: null,
      })
      .where(eq(users.id, userId));
  }

  /** Thu hồi mọi phiên trừ phiên hiện tại (đổi mật khẩu không đăng xuất chính mình). */
  async revokeOtherSessions(
    tx: DbTransaction,
    userId: string,
    keepSessionId: string,
  ): Promise<void> {
    const revoked = await tx
      .update(sessions)
      .set({ revokedAt: new Date(), revokeReason: 'ADMIN_REVOKE' })
      .where(
        and(
          eq(sessions.userId, userId),
          isNull(sessions.revokedAt),
          ne(sessions.id, keepSessionId),
        ),
      )
      .returning({ id: sessions.id });
    for (const row of revoked) {
      await tx
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(and(eq(refreshTokens.sessionId, row.id), isNull(refreshTokens.revokedAt)));
    }
  }

  async insertStepUpProof(
    tx: DbTransaction,
    input: { jti: string; userId: string; expiresAt: Date },
  ): Promise<void> {
    await tx.insert(stepUpProofs).values(input);
  }

  /**
   * Tiêu thụ bằng chứng step-up nguyên tử. Trả false nếu không tồn tại,
   * đã dùng, hết hạn hoặc không thuộc người dùng hiện tại.
   */
  async consumeStepUpProof(userId: string, jti: string): Promise<boolean> {
    const rows = await this.db.execute<{ jti: string }>(sql`
      UPDATE step_up_proofs
      SET used_at = now()
      WHERE jti = ${jti}::uuid
        AND user_id = ${userId}::uuid
        AND used_at IS NULL
        AND expires_at > now()
      RETURNING jti
    `);
    return rows.length > 0;
  }

  async listUserSessions(userId: string): Promise<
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
    const rows = await this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)))
      .orderBy(asc(sessions.lastUsedAt));
    return rows.map((row) => ({
      id: row.id,
      ip: row.ip,
      userAgent: row.userAgent,
      createdAt: row.createdAt.toISOString(),
      lastUsedAt: row.lastUsedAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      current: false,
    }));
  }

  private async assemble(rows: UserJoinRow[]): Promise<AuthUserRecord | null> {
    const first = rows[0];
    if (first === undefined) return null;
    const roleSet = new Set<RoleCode>();
    for (const row of rows) {
      if (row.roleCode !== null) roleSet.add(row.roleCode as RoleCode);
    }
    const scopes = await this.listScopes(first.user.id);
    return { user: first.user, roles: [...roleSet], scopes };
  }
}
