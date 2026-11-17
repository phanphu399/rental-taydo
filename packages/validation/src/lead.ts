import { z } from 'zod';

import { moneySchema, personNameSchema, phoneSchema, uuidSchema } from './common.js';

export const leadChannelSchema = z.enum(['PHONE', 'ZALO', 'SMS']);
export const leadSourceSchema = z.enum([
  'WEBSITE',
  'ZALO',
  'FACEBOOK',
  'PHONE',
  'REFERRAL',
  'WALK_IN',
  'OTHER',
]);
export const leadLostReasonSchema = z.enum([
  'NO_RESPONSE',
  'NO_DEMAND',
  'PRICE_TOO_HIGH',
  'LOCATION_UNSUITABLE',
  'RENTED_BY_OTHER',
  'DUPLICATE',
  'SPAM',
  'OTHER',
]);
export const contactRevealFieldSchema = z.enum([
  'OWNER_PHONE',
  'BROKER_PHONE',
  'EXACT_ADDRESS',
  'COMMISSION',
]);

/** Lead công khai: có honeypot và đồng ý liên hệ, chống spam. */
export const createLeadSchema = z.object({
  listingId: uuidSchema,
  customerName: personNameSchema.max(80),
  customerPhone: phoneSchema,
  customerEmail: z.string().email().max(254).nullable().optional(),
  preferredContactChannel: leadChannelSchema.default('PHONE'),
  message: z.string().max(1000).nullable().optional(),
  desiredViewingAt: z.string().datetime({ offset: true }).nullable().optional(),
  source: leadSourceSchema.default('WEBSITE'),
  consentToContact: z.literal(true, {
    errorMap: () => ({ message: 'Cần đồng ý để được liên hệ lại' }),
  }),
  honeypot: z.string().max(0, 'Phát hiện spam').optional(),
  utm: z
    .object({
      source: z.string().max(100).optional(),
      medium: z.string().max(100).optional(),
      campaign: z.string().max(100).optional(),
      term: z.string().max(100).optional(),
      content: z.string().max(100).optional(),
    })
    .optional(),
});
export type CreateLeadInput = z.infer<typeof createLeadSchema>;

export const claimLeadSchema = z.object({
  note: z.string().max(500).nullable().optional(),
});
export type ClaimLeadInput = z.infer<typeof claimLeadSchema>;

/** Luật 5: lý do >= 10 ký tự, fields là tập con cố định. */
export const contactRevealSchema = z.object({
  reason: z.string().min(10, 'Lý do tối thiểu 10 ký tự').max(500),
  fields: z.array(contactRevealFieldSchema).min(1, 'Chọn ít nhất một trường').max(4),
});
export type ContactRevealInput = z.infer<typeof contactRevealSchema>;

export const updateLeadStatusSchema = z
  .object({
    status: z.enum(['CONTACTED', 'VIEWING_SCHEDULED', 'VIEWING_DONE', 'CLOSED_WON', 'CLOSED_LOST']),
    note: z.string().max(2000).nullable().optional(),
    viewingAt: z.string().datetime({ offset: true }).nullable().optional(),
    dealValue: moneySchema.nullable().optional(),
    actualCommission: moneySchema.nullable().optional(),
    lostReason: leadLostReasonSchema.nullable().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.status === 'CLOSED_LOST' && !value.lostReason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lostReason'],
        message: 'Đóng thất bại phải ghi lý do',
      });
    }
    if (value.status === 'VIEWING_SCHEDULED' && !value.viewingAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['viewingAt'],
        message: 'Cần thời điểm xem nhà',
      });
    }
  });
export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>;

export const leadLookupSchema = z.object({
  code: z.string().regex(/^LD-\d{6}-[A-Z0-9]{4}$/, 'Mã tra cứu không hợp lệ'),
  phone: phoneSchema,
});
export type LeadLookupInput = z.infer<typeof leadLookupSchema>;
