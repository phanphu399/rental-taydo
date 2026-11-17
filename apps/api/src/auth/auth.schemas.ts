import { z } from 'zod';

import { DomainErrors } from '../common/errors/domain-error.js';

export const loginInputSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ').max(320),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(200),
});

export const mfaVerifyInputSchema = z.object({
  mfaToken: z.string().min(20, 'Thiếu mfaToken'),
  code: z.string().trim().min(6).max(20),
});

export const enableTwoFactorInputSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Mã 2FA gồm 6 chữ số'),
});

export const disableTwoFactorInputSchema = z.object({
  password: z.string().min(8).max(200),
  code: z.string().trim().min(6).max(20),
});

export const refreshInputSchema = z.object({
  refreshToken: z.string().min(20).optional(),
});

/** Step-up (nâng quyền tạm thời) — mã TOTP hoặc mã dự phòng. */
export const stepUpInputSchema = z.object({
  code: z.string().trim().min(6, 'Thiếu mã xác thực').max(20),
});

export const changePasswordInputSchema = z
  .object({
    currentPassword: z.string().min(8, 'Mật khẩu hiện tại tối thiểu 8 ký tự').max(200),
    newPassword: z.string().min(8, 'Mật khẩu mới tối thiểu 8 ký tự').max(200),
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
    path: ['newPassword'],
  });

export const accessTokenPayloadSchema = z.object({
  sub: z.string().uuid(),
  sid: z.string().uuid(),
  roles: z.array(z.string()),
  ver: z.number().int().nonnegative(),
  jti: z.string().optional(),
  purpose: z.literal('access').optional(),
});

export const mfaChallengePayloadSchema = z.object({
  sub: z.string().uuid(),
  purpose: z.literal('mfa'),
  jti: z.string().optional(),
});

export const stepUpPayloadSchema = z.object({
  sub: z.string().uuid(),
  purpose: z.literal('step_up'),
  jti: z.string().uuid(),
});

/** Hỗ trợ `900`, `15m`, `7d`, `2h`. */
export function parseDurationSeconds(value: string): number {
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);
  const match = /^(\d+)([smhd])$/.exec(trimmed);
  if (match === null) {
    throw new Error(`Thời hạn không hợp lệ: ${value}`);
  }
  const amount = Number.parseInt(match[1] ?? '0', 10);
  const unit = match[2];
  const multiplier = unit === 's' ? 1 : unit === 'm' ? 60 : unit === 'h' ? 3_600 : 86_400;
  return amount * multiplier;
}

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw DomainErrors.validation('VALIDATION_ERROR', 'Dữ liệu không hợp lệ.', {
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
  return result.data;
}
