import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { POLICY_KEY, type PolicyHandler } from '../decorators/access.decorators.js';
import { DomainErrors } from '../errors/domain-error.js';
import type { AuthenticatedRequest } from '../security/access-token-resolver.js';

@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const handler = this.reflector.getAllAndOverride<PolicyHandler | undefined>(POLICY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (handler === undefined) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) throw DomainErrors.unauthenticated();

    await handler(user, request);
    return true;
  }
}
