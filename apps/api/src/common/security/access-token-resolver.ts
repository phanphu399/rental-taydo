import type { FastifyRequest } from 'fastify';

import type { RequestContext, RequestUser } from './request-user.js';

/**
 * Hợp đồng phân giải access token, do AuthModule cung cấp.
 * Guard toàn cục phụ thuộc abstraction này để tránh vòng lặp module với AuthModule.
 */
export abstract class AccessTokenResolver {
  abstract resolveAccessToken(token: string, request: FastifyRequest): Promise<RequestUser>;
}

export interface AuthenticatedRequest extends FastifyRequest {
  user?: RequestUser;
  authSource?: 'cookie' | 'bearer';
}

export function requestContext(request: FastifyRequest): RequestContext {
  const userAgent = request.headers['user-agent'];
  return {
    ip: request.ip || null,
    userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 500) : null,
    requestId: request.id,
  };
}
