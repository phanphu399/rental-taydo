import { z } from 'zod';

import { uuidSchema } from './common.js';

export const moderationDecisionSchema = z
  .discriminatedUnion('action', [
    z.object({
      action: z.literal('APPROVE'),
      note: z.string().max(2000).nullable().optional(),
      /** Chỉ dùng cho SALE >= 10 tỷ: cần người duyệt thứ hai. */
      secondApproverId: uuidSchema.nullable().optional(),
    }),
    z.object({
      action: z.literal('REJECT'),
      reasonCode: z.string().min(3).max(100),
      note: z.string().max(2000).nullable().optional(),
    }),
    z.object({
      action: z.literal('REQUEST_CHANGES'),
      note: z.string().min(10, 'Cần mô tả thay đổi mong muốn').max(2000),
    }),
    z.object({
      action: z.literal('UNPUBLISH'),
      reasonCode: z.string().min(3).max(100),
      note: z.string().max(2000).nullable().optional(),
    }),
  ])
  .superRefine((value, ctx) => {
    if (
      (value.action === 'REJECT' || value.action === 'UNPUBLISH') &&
      value.reasonCode === 'OTHER' &&
      (!value.note || value.note.length < 20)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['note'],
        message: 'Lý do OTHER cần ghi chú tối thiểu 20 ký tự',
      });
    }
  });
export type ModerationDecisionInput = z.infer<typeof moderationDecisionSchema>;
