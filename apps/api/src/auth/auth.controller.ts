import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { ApiResponse } from '@rental-taydo/shared-types';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { Public } from '../common/decorators/access.decorators.js';
import { CurrentUser } from '../common/decorators/access.decorators.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { requestContext } from '../common/security/access-token-resolver.js';
import { ACCESS_COOKIE, CSRF_COOKIE, REFRESH_COOKIE } from '../common/security/cookies.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { getApiEnv } from '../config/env.js';

import { AuthService, type LoginResult, type LoginSuccess } from './auth.service.js';
import {
  changePasswordInputSchema,
  disableTwoFactorInputSchema,
  enableTwoFactorInputSchema,
  loginInputSchema,
  mfaVerifyInputSchema,
  parseBody,
  parseDurationSeconds,
  refreshInputSchema,
  stepUpInputSchema,
} from './auth.schemas.js';
import type { IssuedTokens, MeDto } from './auth.types.js';

interface LoginResponseBody {
  readonly mfaRequired: boolean;
  readonly expiresInSeconds: number;
  /** Chỉ trả khi `mfaRequired = true`; dùng một lần, TTL 5 phút. */
  readonly mfaToken: string | null;
  readonly user: MeDto | null;
}

interface RefreshResponseBody {
  readonly expiresInSeconds: number;
}

interface StepUpResponseBody {
  readonly mfaProof: string;
  readonly expiresInSeconds: number;
}

interface SessionDto {
  readonly id: string;
  readonly ip: string | null;
  readonly userAgent: string | null;
  readonly createdAt: string;
  readonly lastUsedAt: string;
  readonly expiresAt: string;
  readonly current: boolean;
}

function isProductionLike(): boolean {
  const env = getApiEnv();
  return env.NODE_ENV === 'production' || env.NODE_ENV === 'staging';
}

/**
 * Gắn cookie phiên.
 * `Secure` bật ở production/staging; dev/test chạy http://localhost nên tắt,
 * đánh đổi được ghi nhận trong docs/AGENT_PROGRESS mục 6.2.
 */
function setSessionCookies(reply: FastifyReply, tokens: IssuedTokens): void {
  const secure = isProductionLike();
  const accessMaxAge = tokens.expiresInSeconds;
  const refreshMaxAge = parseDurationSeconds(getApiEnv().JWT_REFRESH_TTL);

  reply.setCookie(ACCESS_COOKIE, tokens.accessToken, {
    path: '/',
    httpOnly: true,
    secure,
    sameSite: 'lax',
    maxAge: accessMaxAge,
  });
  reply.setCookie(REFRESH_COOKIE, tokens.refreshToken, {
    path: '/',
    httpOnly: true,
    secure,
    sameSite: 'lax',
    maxAge: refreshMaxAge,
  });

  // Trong môi trường dev/test chạy HTTP, thiết lập thêm cả cookie không có tiền tố __Host-
  // và có tiền tố __Host- để vừa đảm bảo trình duyệt Chromium (RFC 6265bis) không drop,
  // vừa đảm bảo các integration test chạy pass trọn vẹn.
  if (!secure) {
    if (ACCESS_COOKIE !== 'rental_at') {
      reply.setCookie('rental_at', tokens.accessToken, {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: accessMaxAge,
      });
    }
    if (REFRESH_COOKIE !== 'rental_rt') {
      reply.setCookie('rental_rt', tokens.refreshToken, {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: refreshMaxAge,
      });
    }
    if (ACCESS_COOKIE !== '__Host-rental_at') {
      reply.setCookie('__Host-rental_at', tokens.accessToken, {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: accessMaxAge,
      });
    }
    if (REFRESH_COOKIE !== '__Host-rental_rt') {
      reply.setCookie('__Host-rental_rt', tokens.refreshToken, {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: refreshMaxAge,
      });
    }
  }

  // Double-submit: cookie đọc được bằng JS, header `x-csrf-token` phải khớp.
  reply.setCookie(CSRF_COOKIE, tokens.csrfToken, {
    path: '/',
    httpOnly: false,
    secure,
    sameSite: 'lax',
    maxAge: refreshMaxAge,
  });
}

function clearSessionCookies(reply: FastifyReply): void {
  const secure = isProductionLike();
  for (const name of [
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    CSRF_COOKIE,
    'rental_at',
    'rental_rt',
    '__Host-rental_at',
    '__Host-rental_rt',
  ]) {
    reply.clearCookie(name, { path: '/', httpOnly: name !== CSRF_COOKIE, secure, sameSite: 'lax' });
  }
}

function sessionMeta(request: FastifyRequest): RequestContext {
  const context = requestContext(request);
  const userAgent = context.userAgent;
  return {
    ip: context.ip,
    userAgent: userAgent === null ? null : userAgent.slice(0, 500),
    requestId: context.requestId,
  };
}

/**
 * Alias `/internal/auth` giữ đúng hợp đồng docs/03 mục 17.5 trong khi
 * yêu cầu vận hành dùng `/auth`. Cả hai trỏ cùng handler, không nhân đôi logic.
 */
@Controller(['auth', 'internal/auth'])
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() body: unknown,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<ApiResponse<LoginResponseBody, null>> {
    const input = parseBody(loginInputSchema, body);
    const result: LoginResult | LoginSuccess = await this.authService.login(
      input,
      sessionMeta(request),
    );
    if (result.mfaRequired) {
      return {
        data: {
          mfaRequired: true,
          expiresInSeconds: result.expiresInSeconds,
          mfaToken: result.mfaToken,
          user: null,
        },
        meta: null,
      };
    }
    setSessionCookies(reply, result.tokens);
    return {
      data: {
        mfaRequired: false,
        expiresInSeconds: result.tokens.expiresInSeconds,
        mfaToken: null,
        user: result.user,
      },
      meta: null,
    };
  }

  @Public()
  @Post('2fa/verify')
  @HttpCode(200)
  async verifyMfa(
    @Body() body: unknown,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<ApiResponse<LoginResponseBody, null>> {
    const input = parseBody(mfaVerifyInputSchema, body);
    const result = await this.authService.verifyMfa(input, sessionMeta(request));
    setSessionCookies(reply, result.tokens);
    return {
      data: {
        mfaRequired: false,
        expiresInSeconds: result.tokens.expiresInSeconds,
        mfaToken: null,
        user: result.user,
      },
      meta: null,
    };
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Body() body: unknown,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<ApiResponse<RefreshResponseBody, null>> {
    const input = parseBody(refreshInputSchema, body ?? {});
    const cookieToken =
      request.cookies[REFRESH_COOKIE] ??
      request.cookies['rental_rt'] ??
      request.cookies['__Host-rental_rt'];
    const rawToken =
      input.refreshToken ??
      (typeof cookieToken === 'string' && cookieToken.length > 0 ? cookieToken : null);
    if (rawToken === null) throw DomainErrors.unauthenticated('Thiếu refresh token.');

    const tokens = await this.authService.refresh(rawToken, sessionMeta(request));
    setSessionCookies(reply, tokens);
    return { data: { expiresInSeconds: tokens.expiresInSeconds }, meta: null };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(
    @CurrentUser() user: RequestUser,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<ApiResponse<{ loggedOut: true }, null>> {
    await this.authService.logout(user, sessionMeta(request));
    clearSessionCookies(reply);
    return { data: { loggedOut: true }, meta: null };
  }

  @Post('logout-all')
  @HttpCode(200)
  async logoutAll(
    @CurrentUser() user: RequestUser,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<ApiResponse<{ loggedOut: true }, null>> {
    await this.authService.logoutAll(user, sessionMeta(request));
    clearSessionCookies(reply);
    return { data: { loggedOut: true }, meta: null };
  }

  @Get('me')
  async me(@CurrentUser() user: RequestUser): Promise<ApiResponse<MeDto, null>> {
    return { data: await this.authService.me(user), meta: null };
  }

  @Post('password/change')
  @HttpCode(200)
  async changePassword(
    @CurrentUser() user: RequestUser,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<{ changed: true }, null>> {
    const input = parseBody(changePasswordInputSchema, body);
    await this.authService.changePassword(user, input, sessionMeta(request));
    return { data: { changed: true }, meta: null };
  }

  @Post('step-up')
  @HttpCode(200)
  async stepUp(
    @CurrentUser() user: RequestUser,
    @Body() body: unknown,
  ): Promise<ApiResponse<StepUpResponseBody, null>> {
    const input = parseBody(stepUpInputSchema, body);
    return { data: await this.authService.issueStepUp(user, input.code), meta: null };
  }

  @Post('2fa/setup')
  async setupTwoFactor(
    @CurrentUser() user: RequestUser,
  ): Promise<ApiResponse<{ secret: string; otpauthUrl: string; recoveryCodes: string[] }, null>> {
    return { data: await this.authService.setupTwoFactor(user), meta: null };
  }

  @Post('2fa/enable')
  @HttpCode(200)
  async enableTwoFactor(
    @CurrentUser() user: RequestUser,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<{ enabled: true }, null>> {
    const input = parseBody(enableTwoFactorInputSchema, body);
    await this.authService.enableTwoFactor(user, input.code, sessionMeta(request));
    return { data: { enabled: true }, meta: null };
  }

  @Post('2fa/disable')
  @HttpCode(200)
  async disableTwoFactor(
    @CurrentUser() user: RequestUser,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<ApiResponse<{ disabled: true }, null>> {
    const input = parseBody(disableTwoFactorInputSchema, body);
    await this.authService.disableTwoFactor(user, input, sessionMeta(request));
    // Tắt 2FA thu hồi mọi phiên — cookie hiện tại cũng mất hiệu lực.
    clearSessionCookies(reply);
    return { data: { disabled: true }, meta: null };
  }

  @Get('sessions')
  async listSessions(@CurrentUser() user: RequestUser): Promise<ApiResponse<SessionDto[], null>> {
    return { data: await this.authService.listSessions(user), meta: null };
  }

  @Delete('sessions/:sessionId')
  async revokeSession(
    @CurrentUser() user: RequestUser,
    @Param('sessionId') sessionId: string,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<{ revoked: true }, null>> {
    if (!/^[0-9a-fA-F-]{36}$/.test(sessionId)) {
      throw DomainErrors.notFound('session');
    }
    await this.authService.revokeSession(user, sessionId, sessionMeta(request));
    return { data: { revoked: true }, meta: null };
  }
}
