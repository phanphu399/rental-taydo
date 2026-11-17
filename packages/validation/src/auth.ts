import { z } from 'zod';

import { emailSchema } from './common.js';

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const verifyTwoFactorSchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/, 'Mã 2FA gồm 6 chữ số'),
});
export type VerifyTwoFactorInput = z.infer<typeof verifyTwoFactorSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(8).max(200),
    newPassword: z
      .string()
      .min(12, 'Mật khẩu mới tối thiểu 12 ký tự')
      .max(200)
      .regex(/[A-Z]/, 'Cần ít nhất một chữ hoa')
      .regex(/[a-z]/, 'Cần ít nhất một chữ thường')
      .regex(/\d/, 'Cần ít nhất một chữ số'),
    confirmPassword: z.string().min(12).max(200),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu xác nhận không khớp',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
