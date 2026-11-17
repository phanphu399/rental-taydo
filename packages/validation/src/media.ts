import { z } from 'zod';

import { uuidSchema } from './common.js';

export const mediaKindSchema = z.enum(['IMAGE', 'VIDEO', 'DOCUMENT']);
export const mediaRoleSchema = z.enum([
  'COVER',
  'GALLERY',
  'VIDEO_REVIEW',
  'LEGAL_DOC',
  'CONTRACT',
  'ID_CARD',
  'FLOOR_PLAN',
  'AVATAR',
]);
export const mediaOwnerTypeSchema = z.enum(['LISTING', 'PROPERTY', 'UNIT', 'PARTNER', 'USER']);

const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'] as const;
const VIDEO_MIME = ['video/mp4', 'video/quicktime'] as const;
const DOC_MIME = ['application/pdf', 'image/jpeg', 'image/png'] as const;

export const presignMediaSchema = z
  .object({
    fileName: z
      .string()
      .min(1)
      .max(200)
      .regex(/^[^/\\]+$/, 'Tên file không được chứa đường dẫn'),
    mimeType: z.string().max(100),
    sizeBytes: z.number().int().positive(),
    kind: mediaKindSchema,
    role: mediaRoleSchema,
    ownerType: mediaOwnerTypeSchema,
    ownerId: uuidSchema,
    isPrivate: z.boolean().default(false),
    altText: z.string().max(300).nullable().optional(),
  })
  .superRefine((value, ctx) => {
    const mime = value.mimeType.toLowerCase();
    const allowed: readonly string[] =
      value.kind === 'IMAGE' ? IMAGE_MIME : value.kind === 'VIDEO' ? VIDEO_MIME : DOC_MIME;

    if (!allowed.includes(mime)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mimeType'],
        message: `Định dạng ${mime} không được phép cho ${value.kind}`,
      });
    }

    const maxBytes =
      value.kind === 'VIDEO'
        ? 150 * 1024 * 1024
        : value.kind === 'IMAGE'
          ? 15 * 1024 * 1024
          : 25 * 1024 * 1024;

    if (value.sizeBytes > maxBytes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sizeBytes'],
        message: `File vượt giới hạn ${Math.round(maxBytes / (1024 * 1024))} MB`,
      });
    }

    const privateRole =
      value.role === 'LEGAL_DOC' || value.role === 'CONTRACT' || value.role === 'ID_CARD';

    if (privateRole && !value.isPrivate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['isPrivate'],
        message: 'Giấy tờ pháp lý bắt buộc lưu private (BR-16)',
      });
    }

    if (value.role === 'COVER' && value.kind !== 'IMAGE') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['kind'],
        message: 'Ảnh bìa phải là IMAGE',
      });
    }
  });
export type PresignMediaInput = z.infer<typeof presignMediaSchema>;

export const completeMediaSchema = z.object({
  checksumSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/, 'Checksum phải là SHA-256 hex')
    .optional(),
  width: z.number().int().positive().max(20_000).optional(),
  height: z.number().int().positive().max(20_000).optional(),
  durationSec: z.number().positive().max(60).optional(),
});
export type CompleteMediaInput = z.infer<typeof completeMediaSchema>;

export const privateUrlSchema = z.object({
  reason: z.string().min(10).max(500),
});
export type PrivateUrlInput = z.infer<typeof privateUrlSchema>;
