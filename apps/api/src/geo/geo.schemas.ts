import { z } from 'zod';

import { DomainErrors } from '../common/errors/domain-error.js';

import type { LandmarkListFilters } from './geo.types.js';

export const LANDMARK_CATEGORIES = [
  'UNIVERSITY',
  'COLLEGE',
  'HIGH_SCHOOL',
  'MARKET',
  'HOSPITAL',
  'MALL',
  'SUPERMARKET',
  'INDUSTRIAL_ZONE',
  'OFFICE_PARK',
  'BUS_STATION',
  'AIRPORT',
  'PARK',
  'ADMIN_CENTER',
  'OTHER',
] as const;

const categorySchema = z.enum(LANDMARK_CATEGORIES);

/** Bán kính quanh tọa độ: 100 m – 10 km, mặc định 2 km (docs/03 mục 19.2). */
export const landmarkListQuerySchema = z.object({
  province: z.string().trim().min(1).max(80).optional(),
  district: z.string().trim().min(1).max(80).optional(),
  category: categorySchema.optional(),
  q: z.string().trim().min(1).max(200).optional(),
  nearLat: z.coerce.number().min(8).max(24).optional(),
  nearLng: z.coerce.number().min(102).max(110.5).optional(),
  radiusM: z.coerce.number().int().min(100).max(10_000).default(2_000),
  featuredOnly: z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
    .transform((value) => value === true || value === 'true' || value === '1')
    .default(false),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

const coordinatePair = {
  lng: z.number().min(102).max(110.5),
  lat: z.number().min(8).max(24),
};

export const createLandmarkSchema = z.object({
  provinceId: z.string().uuid(),
  districtId: z.string().uuid(),
  wardId: z.string().uuid().nullable().default(null),
  name: z.string().trim().min(2).max(200),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug chỉ gồm chữ thường, số và dấu gạch ngang')
    .max(200)
    .nullable()
    .default(null),
  category: categorySchema,
  aliases: z.array(z.string().trim().min(1).max(120)).max(30).default([]),
  ...coordinatePair,
  address: z.string().trim().max(500).nullable().default(null),
  description: z.string().trim().max(2_000).nullable().default(null),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
});

export const updateLandmarkSchema = z
  .object({
    name: z.string().trim().min(2).max(200).optional(),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug không hợp lệ')
      .max(200)
      .optional(),
    category: categorySchema.optional(),
    aliases: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
    lng: coordinatePair.lng.optional(),
    lat: coordinatePair.lat.optional(),
    address: z.string().trim().max(500).nullable().optional(),
    description: z.string().trim().max(2_000).nullable().optional(),
    isFeatured: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Không có trường để cập nhật' })
  .refine((value) => (value.lng === undefined) === (value.lat === undefined), {
    message: 'Phải cung cấp đồng thời lng và lat',
  });

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw DomainErrors.validation('VALIDATION_ERROR', 'Dữ liệu không hợp lệ.', {
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
  return result.data;
}

export function parseLandmarkQuery(query: unknown): LandmarkListFilters {
  const result = landmarkListQuerySchema.safeParse(query);
  if (!result.success) {
    throw DomainErrors.validation('VALIDATION_ERROR', 'Tham số truy vấn không hợp lệ.', {
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
  const data = result.data;
  return {
    ...(data.province !== undefined ? { province: data.province } : {}),
    ...(data.district !== undefined ? { district: data.district } : {}),
    ...(data.category !== undefined ? { category: data.category } : {}),
    ...(data.q !== undefined ? { search: data.q } : {}),
    ...(data.nearLat !== undefined ? { nearLat: data.nearLat } : {}),
    ...(data.nearLng !== undefined ? { nearLng: data.nearLng } : {}),
    radiusM: data.radiusM,
    featuredOnly: data.featuredOnly,
    includeInactive: false,
    limit: data.limit,
  };
}

export function parseAdminLandmarkQuery(query: unknown): LandmarkListFilters {
  const base = parseLandmarkQuery(query);
  return { ...base, includeInactive: true };
}

/** ---- CRUD địa giới hành chính cho Admin ---- */

const PROVINCE_TYPES = ['PROVINCE', 'CITY'] as const;
const PROVINCE_REGIONS = [
  'MEKONG_DELTA',
  'SOUTHEAST',
  'RED_RIVER_DELTA',
  'CENTRAL',
  'HIGHLANDS',
  'OTHER',
] as const;

const adminCodeSchema = z.string().trim().min(1).max(20);
const adminNameSchema = z.string().trim().min(2).max(200);
const adminSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug chỉ gồm chữ thường, số và dấu gạch ngang')
  .max(200);
const sortOrderSchema = z.number().int().min(0).max(1_000_000);

export const nearLandmarkQuerySchema = z.object({
  lat: z.coerce.number().min(8).max(24),
  lng: z.coerce.number().min(102).max(110.5),
  radiusM: z.coerce.number().int().min(100).max(10_000).default(2_000),
  limit: z.coerce.number().int().min(1).max(200).default(20),
});

export const createProvinceSchema = z.object({
  code: adminCodeSchema,
  name: adminNameSchema,
  slug: adminSlugSchema,
  type: z.enum(PROVINCE_TYPES),
  region: z.enum(PROVINCE_REGIONS),
  sortOrder: sortOrderSchema.default(0),
});

export const updateProvinceSchema = z
  .object({
    name: adminNameSchema.optional(),
    slug: adminSlugSchema.optional(),
    type: z.enum(PROVINCE_TYPES).optional(),
    region: z.enum(PROVINCE_REGIONS).optional(),
    isActive: z.boolean().optional(),
    sortOrder: sortOrderSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Không có trường để cập nhật' });

export const createDistrictSchema = z.object({
  provinceId: z.string().uuid(),
  code: adminCodeSchema,
  name: adminNameSchema,
  slug: adminSlugSchema,
  sortOrder: sortOrderSchema.default(0),
});

export const updateDistrictSchema = z
  .object({
    name: adminNameSchema.optional(),
    slug: adminSlugSchema.optional(),
    isActive: z.boolean().optional(),
    sortOrder: sortOrderSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Không có trường để cập nhật' });

export const createWardSchema = z.object({
  districtId: z.string().uuid(),
  code: adminCodeSchema,
  name: adminNameSchema,
  slug: adminSlugSchema,
  sortOrder: sortOrderSchema.default(0),
});

export const updateWardSchema = z
  .object({
    name: adminNameSchema.optional(),
    slug: adminSlugSchema.optional(),
    isActive: z.boolean().optional(),
    sortOrder: sortOrderSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Không có trường để cập nhật' });
