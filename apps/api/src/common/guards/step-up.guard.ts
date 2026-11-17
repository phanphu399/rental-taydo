import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { AuthRepository } from '../../auth/auth.repository.js';
import { stepUpPayloadSchema } from '../../auth/auth.schemas.js';
import { getApiEnv } from '../../config/env.js';
import { REQUIRE_STEP_UP_KEY } from '../decorators/access.decorators.js';
import { DomainErrors } from '../errors/domain-error.js';
import type { AuthenticatedRequest } from '../security/access-token-resolver.js';

function headerValue(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
  }
  if (Array.isArray(value)) {
    const first = value[0];
    return typeof first === 'string' && first.trim().length > 0 ? first.trim() : null;
  }
  return null;
}

/**
 * Bảo vệ các thao tác cực kỳ nhạy cảm (gán/thu hồi vai trò, đổi phạm vi tỉnh,
 * vô hiệu hóa tài khoản) bằng bằng chứng step-up dùng một lần.
 *
 * - Chưa bật 2FA ⇒ bỏ qua (không có yếu tố thứ hai để chứng minh; 2FA đã bắt buộc
 *   với ADMIN/SUPER_ADMIN/MODERATOR ở tầng permissions).
 * - Đã bật 2FA ⇒ bắt buộc `x-mfa-proof`; tiêu thụ nguyên tử nên replay trả 403.
 */
@Injectable()
export class StepUpGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(AuthRepository) private readonly repository: AuthRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<boolean>(REQUIRE_STEP_UP_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (required !== true) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) throw DomainErrors.unauthenticated();
    if (!user.twoFactorEnabled) return true;

    const token = headerValue(request.headers['x-mfa-proof']);
    if (token === null) {
      throw DomainErrors.forbidden(
        'STEP_UP_REQUIRED',
        'Thao tác này cần xác thực bổ sung (step-up 2FA).',
      );
    }

    const env = getApiEnv();
    let raw: unknown;
    try {
      raw = await this.jwt.verifyAsync(token, {
        secret: env.JWT_ACCESS_SECRET,
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
        algorithms: ['HS256'],
        clockTolerance: 5,
      });
    } catch {
      throw DomainErrors.forbidden(
        'STEP_UP_INVALID',
        'Bằng chứng step-up không hợp lệ hoặc đã hết hạn.',
      );
    }

    const parsed = stepUpPayloadSchema.safeParse(raw);
    if (!parsed.success || parsed.data.sub !== user.id) {
      throw DomainErrors.forbidden('STEP_UP_INVALID', 'Bằng chứng step-up không hợp lệ.');
    }

    const consumed = await this.repository.consumeStepUpProof(user.id, parsed.data.jti);
    if (!consumed) {
      throw DomainErrors.forbidden(
        'STEP_UP_INVALID',
        'Bằng chứng step-up đã được sử dụng hoặc đã hết hạn.',
      );
    }
    return true;
  }
}
