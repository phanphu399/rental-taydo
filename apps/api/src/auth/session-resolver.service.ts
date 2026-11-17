import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { isMfaGraceExpired, permissionsForRoles } from '../common/security/permissions.js';
import { AccessTokenResolver } from '../common/security/access-token-resolver.js';
import type { RequestUser } from '../common/security/request-user.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { getApiEnv } from '../config/env.js';

import { AuthRepository } from './auth.repository.js';
import { accessTokenPayloadSchema } from './auth.schemas.js';

@Injectable()
export class SessionResolverService extends AccessTokenResolver {
  constructor(
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(AuthRepository) private readonly repository: AuthRepository,
  ) {
    super();
  }

  override async resolveAccessToken(token: string): Promise<RequestUser> {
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
      throw DomainErrors.tokenExpired();
    }

    const parsed = accessTokenPayloadSchema.safeParse(raw);
    if (!parsed.success) throw DomainErrors.unauthenticated();
    const payload = parsed.data;

    const record = await this.repository.getSession(payload.sid);
    if (record === null) throw DomainErrors.unauthenticated();

    const { session, user } = record;
    if (session.userId !== payload.sub || session.revokedAt !== null) {
      throw DomainErrors.unauthenticated();
    }
    if (session.expiresAt.getTime() <= Date.now()) throw DomainErrors.tokenExpired();
    if (user.status !== 'ACTIVE' || user.deletedAt !== null) {
      throw DomainErrors.accountInactive();
    }
    if (user.tokenVersion !== payload.ver) throw DomainErrors.tokenExpired();

    const roles = await this.rolesOf(user.id);
    const scopes = await this.repository.listScopes(user.id);

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      status: user.status,
      roles,
      permissions: permissionsForRoles(roles),
      provinceScopes: scopes,
      tokenVersion: user.tokenVersion,
      sessionId: session.id,
      twoFactorEnabled: user.twoFactorEnabled,
      mfaGraceExpired: isMfaGraceExpired(roles, user.createdAt),
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt,
    };
  }

  private async rolesOf(userId: string): Promise<RequestUser['roles']> {
    const record = await this.repository.findUserById(userId);
    return record?.roles ?? [];
  }
}
