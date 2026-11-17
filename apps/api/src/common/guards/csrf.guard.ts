import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { IS_PUBLIC_KEY } from '../decorators/access.decorators.js';
import { DomainErrors } from '../errors/domain-error.js';
import type { AuthenticatedRequest } from '../security/access-token-resolver.js';
import { CSRF_COOKIE, CSRF_HEADER } from '../security/cookies.js';
import { constantTimeStringEqual } from '../security/totp.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Double-submit CSRF cho request xác thực bằng cookie.
 * Request dùng Bearer token không cần CSRF vì không bị trình duyệt tự gắn.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (SAFE_METHODS.has(request.method.toUpperCase())) return true;
    if (request.authSource === 'bearer') return true;

    const cookieToken = request.cookies[CSRF_COOKIE];
    const headerToken = request.headers[CSRF_HEADER];
    const headerValue = Array.isArray(headerToken) ? headerToken[0] : headerToken;
    if (
      typeof cookieToken !== 'string' ||
      typeof headerValue !== 'string' ||
      !constantTimeStringEqual(cookieToken, headerValue)
    ) {
      throw DomainErrors.csrfInvalid();
    }
    return true;
  }
}
