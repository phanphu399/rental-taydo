import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PERMISSIONS_KEY } from '../decorators/access.decorators.js';
import { DomainErrors } from '../errors/domain-error.js';
import type { AuthenticatedRequest } from '../security/access-token-resolver.js';
import { hasPermission, type Permission } from '../security/permissions.js';

/** Permission thuộc module nhạy cảm: hết grace 2FA thì chặn (docs/02 mục 4.3.3). */
const MFA_SENSITIVE_PREFIXES = ['moderation:', 'user:', 'role:', 'audit:', 'system:'];

function isMfaSensitive(permission: Permission): boolean {
  return (
    permission === 'lead:contact:reveal' ||
    MFA_SENSITIVE_PREFIXES.some((prefix) => permission.startsWith(prefix))
  );
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (required === undefined || required.length === 0) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) throw DomainErrors.unauthenticated();

    if (!hasPermission(user.roles, user.permissions, required)) {
      throw DomainErrors.forbidden('FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
    }

    if (
      user.mfaGraceExpired &&
      !user.twoFactorEnabled &&
      required.some((permission) => isMfaSensitive(permission))
    ) {
      throw DomainErrors.mfaEnrollmentRequired();
    }

    return true;
  }
}
