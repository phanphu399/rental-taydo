import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { RoleCode } from '@rental-taydo/shared-types';

import { ROLES_KEY } from '../decorators/access.decorators.js';
import { DomainErrors } from '../errors/domain-error.js';
import type { AuthenticatedRequest } from '../security/access-token-resolver.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<RoleCode[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (required === undefined || required.length === 0) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) throw DomainErrors.unauthenticated();
    if (user.roles.includes('SUPER_ADMIN')) return true;
    if (required.some((role) => user.roles.includes(role))) return true;

    throw DomainErrors.forbidden('FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
  }
}
