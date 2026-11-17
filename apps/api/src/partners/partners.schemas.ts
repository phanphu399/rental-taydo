import { z } from 'zod';
import {
  createPartnerSchema,
  partnerTypeSchema,
  phoneSchema,
  uuidSchema,
} from '@rental-taydo/validation';
import { DomainErrors } from '../common/errors/domain-error.js';

export { createPartnerSchema };

export const updatePartnerSchema = createPartnerSchema.partial();
export type UpdatePartnerInput = z.infer<typeof updatePartnerSchema>;

export const checkDuplicatePartnerSchema = z.object({
  phone: phoneSchema,
});
export type CheckDuplicatePartnerInput = z.infer<typeof checkDuplicatePartnerSchema>;

export const partnerListQuerySchema = z.object({
  provinceId: uuidSchema.optional(),
  type: partnerTypeSchema.optional(),
  search: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PartnerListQuery = z.infer<typeof partnerListQuerySchema>;

export function parseBody<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  body: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(body);
  if (!result.success) {
    const issues = result.error.issues;
    const first = issues[0];
    const path = first ? first.path.join('.') : 'body';
    const message = first ? first.message : 'Dữ liệu không hợp lệ';
    throw DomainErrors.validation('VALIDATION_ERROR', `${path}: ${message}`, { issues });
  }
  return result.data;
}
