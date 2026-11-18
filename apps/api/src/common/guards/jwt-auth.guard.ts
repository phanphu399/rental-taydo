import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { IS_PUBLIC_KEY } from '../decorators/access.decorators.js';
import { DomainErrors } from '../errors/domain-error.js';
import type { AuthenticatedRequest } from '../security/access-token-resolver.js';
import { AccessTokenResolver } from '../security/access-token-resolver.js';
import { ACCESS_COOKIE } from '../security/cookies.js';

function extractToken(request: AuthenticatedRequest): { token: string; source: 'cookie' | 'bearer' } | null {
  const header = request.headers.authorization;
  if (typeof header === 'string' && header.toLowerCase().startsWith('bearer ')) {
    const token = header.slice(7).trim();
    if (token.length > 0) return { token, source: 'bearer' };
  }
  const cookieToken =
    request.cookies[ACCESS_COOKIE] ??
    request.cookies['rental_at'] ??
    request.cookies['__Host-rental_at'];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return { token: cookieToken, source: 'cookie' };
  }
  return null;
}

/**
 * Xác thực access token từ Bearer hoặc cookie `__Host-rental_at`.
 * Kiểm tra cả trạng thái tài khoản và session trên mỗi request (docs/02 mục 4.3.2).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AccessTokenResolver) private readonly resolver: AccessTokenResolver,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const extracted = extractToken(request);
    if (extracted === null) throw DomainErrors.unauthenticated();

    request.user = await this.resolver.resolveAccessToken(extracted.token, request);
    request.authSource = extracted.source;
    return true;
  }
}
