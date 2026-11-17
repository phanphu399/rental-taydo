import { z } from 'zod';
import {
  areaSchema,
  createPropertySchema,
  createUnitSchema,
  moneySchema,
  propertyCategorySchema,
  propertyDuplicateCheckSchema,
  unitCategorySchema,
  uuidSchema,
  type CreatePropertyInput,
  type CreateUnitInput,
  type PropertyDuplicateCheckInput,
} from '@rental-taydo/validation';
import { DomainErrors } from '../common/errors/domain-error.js';

export { createPropertySchema, createUnitSchema, propertyDuplicateCheckSchema };
export type { CreatePropertyInput, CreateUnitInput, PropertyDuplicateCheckInput };

export const updatePropertySchema = createPropertySchema.partial();
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;

export const updateUnitSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  unitCategory: unitCategorySchema.optional(),
  floor: z.number().int().min(-5).max(200).nullable().optional(),
  areaM2: areaSchema.optional(),
  maxOccupants: z.number().int().min(1).max(50).optional(),
  standardRentPrice: moneySchema.nullable().optional(),
  depositAmount: moneySchema.nullable().optional(),
  depositMonths: z.number().min(0).max(24).nullable().optional(),
  electricityBillingMode: z.enum(['METER', 'STATE_RATE', 'INCLUDED', 'PER_PERSON']).optional(),
  electricityPricePerKwh: moneySchema.nullable().optional(),
  waterBillingMode: z.enum(['METER', 'PER_PERSON', 'INCLUDED']).optional(),
  waterPricePerM3: moneySchema.nullable().optional(),
  waterPricePerPerson: moneySchema.nullable().optional(),
  internetFee: moneySchema.optional(),
  parkingFee: moneySchema.optional(),
  serviceFee: moneySchema.optional(),
  garbageFee: moneySchema.optional(),
  furnishedLevel: z.enum(['UNFURNISHED', 'BASIC', 'FULL', 'LUXURY']).optional(),
  amenities: z.record(z.boolean()).optional(),
  totalRoomCount: z.number().int().min(0).max(10_000).optional(),
  availableRoomCount: z.number().int().min(0).max(10_000).optional(),
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'INACTIVE']).optional(),
});
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;

export const propertyListQuerySchema = z.object({
  provinceId: uuidSchema.optional(),
  districtId: uuidSchema.optional(),
  partnerId: uuidSchema.optional(),
  propertyCategory: propertyCategorySchema.optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ARCHIVED', 'MERGED']).optional(),
  search: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PropertyListQuery = z.infer<typeof propertyListQuerySchema>;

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
