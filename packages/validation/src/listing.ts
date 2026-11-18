import { z } from 'zod';

import { areaSchema, moneySchema, slugSchema, uuidSchema } from './common.js';
import { commissionRuleSchema, propertyCategorySchema } from './property.js';

export const listingTypeSchema = z.enum(['RENT', 'SALE']);

export const listingStatusSchema = z.enum([
  'DRAFT',
  'PENDING_REVIEW',
  'PUBLISHED',
  'REJECTED',
  'NEEDS_VERIFICATION',
  'PAUSED',
  'RENTED_SOLD',
  'ARCHIVED',
]);

const billingModeElectricity = z.enum(['METER', 'STATE_RATE', 'INCLUDED', 'PER_PERSON']);
const billingModeWater = z.enum(['METER', 'PER_PERSON', 'INCLUDED']);

export const rentalDetailsSchema = z.object({
  electricityPrice: moneySchema.nullable().optional(),
  electricityBillingMode: billingModeElectricity.default('METER'),
  waterPrice: moneySchema.nullable().optional(),
  waterBillingMode: billingModeWater.default('METER'),
  waterPricePerPerson: moneySchema.nullable().optional(),
  internetFee: moneySchema.default(0),
  parkingFee: moneySchema.default(0),
  serviceFee: moneySchema.default(0),
  garbageFee: moneySchema.default(0),
  depositMonths: z.number().min(0).max(24).nullable().optional(),
  minLeaseMonths: z.number().int().min(1).max(120).default(6),
  maxOccupants: z.number().int().min(1).max(50).default(2),
  curfewTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Giờ giới nghiêm phải dạng HH:mm')
    .nullable()
    .optional(),
  allowForeigners: z.boolean().default(false),
  allowPets: z.boolean().default(false),
  allowCooking: z.boolean().default(false),
  allowBusinessRegistration: z.boolean().default(false),
  hasPrivateWc: z.boolean().default(false),
  hasBalcony: z.boolean().default(false),
  hasWindow: z.boolean().default(false),
  hasMezzanine: z.boolean().default(false),
  parkingType: z.enum(['MOTORBIKE', 'CAR', 'NONE']).default('MOTORBIKE'),
  roomCondition: z.enum(['NEW', 'GOOD', 'NORMAL', 'NEEDS_RENOVATION']).default('NORMAL'),
  amenities: z.record(z.boolean()).default({}),
  furniture: z.record(z.boolean()).default({}),
  note: z.string().max(2000).nullable().optional(),
});
export type RentalDetailsInput = z.infer<typeof rentalDetailsSchema>;

export const saleDetailsSchema = z.object({
  landAreaM2: areaSchema.nullable().optional(),
  floorAreaM2: areaSchema.nullable().optional(),
  frontageM: z.number().positive().max(1000).nullable().optional(),
  alleyWidthM: z.number().positive().max(1000).nullable().optional(),
  direction: z.enum(['N', 'S', 'E', 'W', 'NE', 'NW', 'SE', 'SW', 'UNKNOWN']).default('UNKNOWN'),
  legalStatus: z.enum([
    'SO_HONG',
    'SO_DO',
    'GIAY_TAY',
    'DANG_CHO_SO',
    'HOP_DONG_MUA_BAN',
    'VI_BANG',
    'UNKNOWN',
  ]),
  planningStatus: z.enum(['CLEAR', 'PLANNED', 'CHECKING', 'UNKNOWN']).default('UNKNOWN'),
  floors: z.number().int().min(0).max(200).nullable().optional(),
  bedrooms: z.number().int().min(0).max(100).nullable().optional(),
  bathrooms: z.number().int().min(0).max(100).nullable().optional(),
  handoverStatus: z.enum(['READY', 'RENOVATING', 'BUILT_TO_ORDER']).default('READY'),
  commission: commissionRuleSchema.nullable().optional(),
  coBrokerage: z.boolean().default(false),
  transferFeeBearer: z.enum(['BUYER', 'SELLER', 'SPLIT']).default('BUYER'),
  remainingLeaseMonths: z.number().int().min(0).max(600).nullable().optional(),
  includesEquipment: z.boolean().default(false),
  includesInventory: z.boolean().default(false),
  pricePerM2: moneySchema.nullable().optional(),
  note: z.string().max(2000).nullable().optional(),
});
export type SaleDetailsInput = z.infer<typeof saleDetailsSchema>;

const createListingBase = z.object({
  propertyId: uuidSchema,
  unitId: uuidSchema.nullable().optional(),
  listingType: listingTypeSchema,
  propertyCategory: propertyCategorySchema,
  title: z.string().min(10, 'Tiêu đề tối thiểu 10 ký tự').max(200, 'Tiêu đề tối đa 200 ký tự'),
  slug: slugSchema,
  description: z.string().min(50, 'Mô tả tối thiểu 50 ký tự').max(5000, 'Mô tả tối đa 5.000 ký tự'),
  priceAmount: moneySchema.nullable().optional(),
  priceUnit: z.enum(['PER_MONTH', 'PER_MONTH_PER_PERSON', 'TOTAL', 'PER_M2']).default('PER_MONTH'),
  depositAmount: moneySchema.nullable().optional(),
  priceNote: z.string().max(200).nullable().optional(),
  areaM2: areaSchema,
  bedrooms: z.number().int().min(0).max(100).nullable().optional(),
  bathrooms: z.number().int().min(0).max(100).nullable().optional(),
  rentalDetails: rentalDetailsSchema.nullable().optional(),
  saleDetails: saleDetailsSchema.nullable().optional(),
  seoTitle: z.string().max(70).nullable().optional(),
  seoDescription: z.string().max(160).nullable().optional(),
});

/**
 * BR-02: loại hình quyết định loại giao dịch.
 * BR-11: giá minh bạch, chỉ cho phép "Thương lượng" với mặt bằng.
 * BR-22: trường bắt buộc theo từng dòng sản phẩm.
 */
export const createListingSchema = createListingBase.superRefine((listing, ctx) => {
  const expectedType = listing.propertyCategory === 'SALE_TRANSFER' ? 'SALE' : 'RENT';

  if (listing.listingType !== expectedType) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['listingType'],
      message: `Loại hình ${listing.propertyCategory} chỉ đi với giao dịch ${expectedType} (BR-02)`,
    });
  }

  if (listing.priceAmount == null) {
    const negotiable =
      listing.propertyCategory === 'COMMERCIAL_SPACE' && listing.priceNote === 'Thương lượng';
    if (!negotiable) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['priceAmount'],
        message: 'Giá là bắt buộc, trừ mặt bằng kinh doanh ghi "Thương lượng" (BR-11)',
      });
    }
  }

  if (listing.priceUnit === 'PER_M2' && listing.areaM2 <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['areaM2'],
      message: 'Giá theo m² cần diện tích hợp lệ',
    });
  }

  if (listing.listingType === 'RENT') {
    if (!listing.unitId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['unitId'],
        message: 'Tin cho thuê phải trỏ tới một hạng phòng (BR-01)',
      });
    }
    if (!listing.rentalDetails) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rentalDetails'],
        message: 'Tin cho thuê phải có thông tin điện, nước, cọc (BR-22)',
      });
    }
  }

  if (listing.listingType === 'SALE') {
    if (!listing.saleDetails) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['saleDetails'],
        message: 'Tin mua bán phải có thông tin pháp lý, hướng, quy hoạch (BR-22)',
      });
    }
    if (listing.priceUnit !== 'TOTAL') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['priceUnit'],
        message: 'Tin mua bán phải dùng đơn vị giá TOTAL',
      });
    }
  }
});
export type CreateListingInput = z.infer<typeof createListingSchema>;

export const updateListingStatusSchema = z.object({
  status: listingStatusSchema,
  reasonCode: z.string().max(100).nullable().optional(),
  note: z.string().max(2000).nullable().optional(),
  version: z.number().int().min(1),
});
export type UpdateListingStatusInput = z.infer<typeof updateListingStatusSchema>;

export const listingFilterSchema = z.object({
  provinceSlug: slugSchema.optional(),
  districtSlug: slugSchema.optional(),
  wardSlug: slugSchema.optional(),
  listingType: listingTypeSchema.optional(),
  propertyCategory: propertyCategorySchema.optional(),
  minPrice: moneySchema.optional(),
  maxPrice: moneySchema.optional(),
  minArea: z.coerce.number().positive().optional(),
  maxArea: z.coerce.number().positive().optional(),
  bedrooms: z.coerce.number().int().min(0).max(100).optional(),
  landmarkSlug: slugSchema.optional(),
  radiusM: z.coerce.number().int().min(100).max(20_000).optional(),
  q: z.string().max(200).optional(),
  amenities: z.array(z.string().max(40)).max(20).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z
    .enum([
      'relevance',
      'newest',
      'published_desc',
      'price_asc',
      'price_desc',
      'area_asc',
      'area_desc',
      'distance_asc',
    ])
    .default('relevance'),
});
export type ListingFilterInput = z.infer<typeof listingFilterSchema>;
