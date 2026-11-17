import { z } from 'zod';

import {
  areaSchema,
  coordinatesSchema,
  moneySchema,
  personNameSchema,
  phoneSchema,
  slugSchema,
  uuidSchema,
} from './common.js';

export const propertyCategorySchema = z.enum([
  'BOARDING_ROOM',
  'APARTMENT_HOUSE',
  'COMMERCIAL_SPACE',
  'SALE_TRANSFER',
]);

export const partnerTypeSchema = z.enum(['OWNER', 'BROKER', 'BOTH']);
export const partnerSourceSchema = z.enum([
  'FIELD_VISIT',
  'REFERRAL',
  'ZALO',
  'FACEBOOK',
  'WEBSITE',
  'WALK_IN',
  'OTHER',
]);

export const commissionTypeSchema = z.enum([
  'PERCENT_FIRST_MONTH',
  'PERCENT_TOTAL',
  'FIXED_AMOUNT',
]);

/** Quy tắc hoa hồng: % (0-100) hoặc VND cố định (0-5 tỷ). */
export const commissionRuleSchema = z
  .object({
    type: commissionTypeSchema,
    value: z.number().min(0).max(5_000_000_000),
    minAmount: moneySchema.nullable().optional(),
  })
  .superRefine((rule, ctx) => {
    if (rule.type !== 'FIXED_AMOUNT' && rule.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Phần trăm hoa hồng phải nằm trong 0-100',
      });
    }
  });

export const createPartnerSchema = z.object({
  type: partnerTypeSchema,
  fullName: personNameSchema,
  displayName: z.string().min(2).max(120),
  phone: phoneSchema,
  email: z.string().email().max(254).nullable().optional(),
  idCardNumber: z
    .string()
    .regex(/^\d{9}$|^\d{12}$/, 'CCCD phải là 9 hoặc 12 chữ số')
    .nullable()
    .optional(),
  address: z.string().max(500).nullable().optional(),
  provinceId: uuidSchema,
  districtId: uuidSchema.nullable().optional(),
  wardId: uuidSchema.nullable().optional(),
  commission: commissionRuleSchema.nullable().optional(),
  commissionNote: z.string().max(1000).nullable().optional(),
  source: partnerSourceSchema.default('FIELD_VISIT'),
  notes: z.string().max(2000).nullable().optional(),
});
export type CreatePartnerInput = z.infer<typeof createPartnerSchema>;

export const createPropertySchema = z.object({
  partnerId: uuidSchema,
  provinceId: uuidSchema,
  districtId: uuidSchema,
  wardId: uuidSchema,
  propertyCategory: propertyCategorySchema,
  name: z.string().min(3).max(160),
  exactAddress: z.string().min(5).max(500),
  /** Server sinh publicAddress từ exactAddress; client không được tự gửi. */
  exactLocation: coordinatesSchema,
  landmarkId: uuidSchema.nullable().optional(),
  totalUnits: z.number().int().min(0).max(10_000).default(1),
  totalFloors: z.number().int().min(0).max(200).nullable().optional(),
  yearBuilt: z.number().int().min(1900).max(2100).nullable().optional(),
  frontageM: z.number().positive().max(1000).nullable().optional(),
  alleyWidthM: z.number().positive().max(1000).nullable().optional(),
  commission: commissionRuleSchema.nullable().optional(),
  descriptionInternal: z.string().max(4000).nullable().optional(),
});
export type CreatePropertyInput = z.infer<typeof createPropertySchema>;

export const propertyDuplicateCheckSchema = z.object({
  partnerId: uuidSchema,
  propertyCategory: propertyCategorySchema,
  exactLocation: coordinatesSchema,
  radiusM: z.number().int().min(10).max(500).default(50),
});
export type PropertyDuplicateCheckInput = z.infer<typeof propertyDuplicateCheckSchema>;

export const unitCategorySchema = z.enum([
  'SINGLE_ROOM',
  'DORM_BED',
  'SLEEPBOX',
  'SHARED_ROOM',
  'STUDIO',
  'ONE_BEDROOM',
  'TWO_BEDROOM',
  'THREE_BEDROOM',
  'WHOLE_HOUSE',
  'SHOPHOUSE',
  'OFFICE_FLOOR',
  'KIOSK',
  'WAREHOUSE',
  'LAND',
  'OTHER',
]);

export const createUnitSchema = z
  .object({
    propertyId: uuidSchema,
    code: z.string().min(1).max(20),
    name: z.string().min(2).max(120),
    unitCategory: unitCategorySchema,
    floor: z.number().int().min(-5).max(200).nullable().optional(),
    areaM2: areaSchema,
    maxOccupants: z.number().int().min(1).max(50).default(2),
    standardRentPrice: moneySchema.nullable().optional(),
    depositAmount: moneySchema.nullable().optional(),
    electricityBillingMode: z
      .enum(['METER', 'STATE_RATE', 'INCLUDED', 'PER_PERSON'])
      .default('METER'),
    electricityPricePerKwh: moneySchema.nullable().optional(),
    waterBillingMode: z.enum(['METER', 'PER_PERSON', 'INCLUDED']).default('METER'),
    waterPricePerM3: moneySchema.nullable().optional(),
    waterPricePerPerson: moneySchema.nullable().optional(),
    internetFee: moneySchema.default(0),
    parkingFee: moneySchema.default(0),
    serviceFee: moneySchema.default(0),
    garbageFee: moneySchema.default(0),
    furnishedLevel: z.enum(['UNFURNISHED', 'BASIC', 'FULL', 'LUXURY']).default('UNFURNISHED'),
    amenities: z.record(z.boolean()).default({}),
    totalRoomCount: z.number().int().min(0).max(10_000).default(1),
    availableRoomCount: z.number().int().min(0).max(10_000).default(1),
    status: z.enum(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'INACTIVE']).default('AVAILABLE'),
  })
  .superRefine((unit, ctx) => {
    if (unit.availableRoomCount > unit.totalRoomCount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['availableRoomCount'],
        message: 'Số phòng trống không được vượt tổng số phòng',
      });
    }
    if (unit.electricityBillingMode === 'METER' && unit.electricityPricePerKwh == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['electricityPricePerKwh'],
        message: 'Bắt buộc nhập giá điện khi tính theo công tơ',
      });
    }
    if (unit.waterBillingMode === 'METER' && unit.waterPricePerM3 == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['waterPricePerM3'],
        message: 'Bắt buộc nhập giá nước khi tính theo đồng hồ',
      });
    }
    if (unit.waterBillingMode === 'PER_PERSON' && unit.waterPricePerPerson == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['waterPricePerPerson'],
        message: 'Bắt buộc nhập giá nước theo người',
      });
    }
  });
export type CreateUnitInput = z.infer<typeof createUnitSchema>;

export const listingSlugParamsSchema = z.object({ slug: slugSchema });
