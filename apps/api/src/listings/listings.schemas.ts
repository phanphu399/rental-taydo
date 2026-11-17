import { z } from 'zod';
import {
  createListingSchema,
  listingFilterSchema,
  updateListingStatusSchema,
  uuidSchema,
} from '@rental-taydo/validation';
import { DomainErrors } from '../common/errors/domain-error.js';

export { createListingSchema, listingFilterSchema, updateListingStatusSchema };

export const updateListingSchema = z.object({
  unitId: uuidSchema.nullable().optional(),
  title: z.string().min(10).max(200).optional(),
  slug: z.string().min(3).max(200).optional(),
  description: z.string().min(50).max(5000).optional(),
  priceAmount: z.number().nonnegative().nullable().optional(),
  priceUnit: z.enum(['PER_MONTH', 'PER_MONTH_PER_PERSON', 'TOTAL', 'PER_M2']).optional(),
  depositAmount: z.number().nonnegative().nullable().optional(),
  priceNote: z.string().max(200).nullable().optional(),
  areaM2: z.number().positive().optional(),
  bedrooms: z.number().int().min(0).max(100).nullable().optional(),
  bathrooms: z.number().int().min(0).max(100).nullable().optional(),
  seoTitle: z.string().max(70).nullable().optional(),
  seoDescription: z.string().max(160).nullable().optional(),
});
export type UpdateListingInput = z.infer<typeof updateListingSchema>;

export const internalListingListQuerySchema = z.object({
  provinceId: uuidSchema.optional(),
  propertyId: uuidSchema.optional(),
  status: z
    .enum([
      'DRAFT',
      'PENDING_REVIEW',
      'PUBLISHED',
      'REJECTED',
      'NEEDS_VERIFICATION',
      'PAUSED',
      'RENTED_SOLD',
      'ARCHIVED',
    ])
    .optional(),
  listingType: z.enum(['RENT', 'SALE']).optional(),
  propertyCategory: z
    .enum(['BOARDING_ROOM', 'APARTMENT_HOUSE', 'COMMERCIAL_SPACE', 'SALE_TRANSFER'])
    .optional(),
  search: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type InternalListingListQuery = z.infer<typeof internalListingListQuerySchema>;

export const reverifyListingSchema = z.object({
  evidenceType: z.enum(['PHONE_CALL', 'ZALO_MESSAGE', 'FIELD_VISIT', 'OTHER']),
  note: z.string().trim().min(5, 'Ghi chú xác minh tối thiểu 5 ký tự').max(1000),
});
export type ReverifyListingSchemaInput = z.infer<typeof reverifyListingSchema>;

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
