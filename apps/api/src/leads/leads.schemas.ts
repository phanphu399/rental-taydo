import { z } from 'zod';
import { isValidVietnamesePhone } from '@rental-taydo/shared-types';
import { DomainErrors } from '../common/errors/domain-error.js';

export const publicLeadCreateSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ và tên tối thiểu 2 ký tự').max(100),
  phone: z
    .string()
    .trim()
    .refine((val) => isValidVietnamesePhone(val), 'Số điện thoại Việt Nam không hợp lệ'),
  listingId: z
    .string()
    .uuid('listingId phải là UUID')
    .optional()
    .or(z.literal(''))
    .transform((v) => v || undefined),
  message: z.string().trim().max(1000).optional(),
  desiredViewingAt: z.string().datetime({ offset: true }).optional(),
  preferredContactChannel: z.enum(['PHONE', 'ZALO', 'SMS']).default('PHONE'),
  honeypot: z.string().optional(),
});

export const publicLeadLookupSchema = z.object({
  code: z.string().trim().min(5, 'Mã yêu cầu không hợp lệ').max(30),
  phoneLast4: z.string().trim().regex(/^\d{4}$/, '4 số cuối điện thoại gồm 4 chữ số'),
});

export const contactRevealSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Lý do xem số điện thoại tối thiểu 10 ký tự')
    .max(500, 'Lý do tối đa 500 ký tự'),
  fields: z
    .array(z.enum(['OWNER_PHONE', 'BROKER_PHONE', 'EXACT_ADDRESS', 'COMMISSION']))
    .optional(),
});

export const updateLeadStatusSchema = z.object({
  status: z.enum([
    'NEW',
    'CLAIMED',
    'CONTACTED',
    'VIEWING_SCHEDULED',
    'VIEWING_DONE',
    'CLOSED_WON',
    'CLOSED_LOST',
    'DUPLICATE',
    'SPAM',
  ]),
  dealValue: z.number().int().positive().optional(),
  actualCommission: z.number().int().positive().optional(),
  lostReason: z
    .enum([
      'NO_RESPONSE',
      'NO_DEMAND',
      'PRICE_TOO_HIGH',
      'LOCATION_UNSUITABLE',
      'RENTED_BY_OTHER',
      'DUPLICATE',
      'SPAM',
      'OTHER',
    ])
    .optional(),
  note: z.string().trim().max(1000).optional(),
});

export const leadQuerySchema = z.object({
  status: z
    .enum([
      'NEW',
      'CLAIMED',
      'CONTACTED',
      'VIEWING_SCHEDULED',
      'VIEWING_DONE',
      'CLOSED_WON',
      'CLOSED_LOST',
      'DUPLICATE',
      'SPAM',
    ])
    .optional(),
  claimedBy: z.string().uuid().optional(),
  provinceId: z.string().uuid().optional(),
  districtId: z.string().uuid().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export function parseBody<T>(schema: z.ZodType<T>, raw: unknown): T {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    const message = issue ? `${issue.path.join('.')}: ${issue.message}` : 'Dữ liệu không hợp lệ';
    throw DomainErrors.validation('VALIDATION_FAILED', message);
  }
  return result.data;
}
