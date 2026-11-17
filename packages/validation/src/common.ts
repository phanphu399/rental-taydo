import { z } from 'zod';

import { VIETNAM_BOUNDS, isValidVietnamesePhone } from '@rental-taydo/shared-types';

export const uuidSchema = z.string().uuid('ID không hợp lệ (cần UUID)');

export const slugSchema = z
  .string()
  .min(3, 'Slug tối thiểu 3 ký tự')
  .max(90, 'Slug tối đa 90 ký tự')
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug chỉ gồm chữ thường, số và dấu gạch ngang');

export const phoneSchema = z
  .string()
  .min(8, 'Số điện thoại quá ngắn')
  .refine(isValidVietnamesePhone, 'Số điện thoại Việt Nam không hợp lệ');

export const emailSchema = z.string().email('Email không hợp lệ').max(254);

export const personNameSchema = z
  .string()
  .min(2, 'Tên tối thiểu 2 ký tự')
  .max(120, 'Tên tối đa 120 ký tự');

export const moneySchema = z
  .number()
  .int('Tiền phải là số nguyên VND')
  .min(0, 'Tiền không được âm')
  .max(9_000_000_000_000_000, 'Tiền vượt giới hạn an toàn');

export const areaSchema = z.number().positive('Diện tích phải lớn hơn 0').max(1_000_000);

export const latitudeSchema = z
  .number()
  .min(VIETNAM_BOUNDS.minLat, `Vĩ độ phải >= ${VIETNAM_BOUNDS.minLat}`)
  .max(VIETNAM_BOUNDS.maxLat, `Vĩ độ phải <= ${VIETNAM_BOUNDS.maxLat}`);

export const longitudeSchema = z
  .number()
  .min(VIETNAM_BOUNDS.minLng, `Kinh độ phải >= ${VIETNAM_BOUNDS.minLng}`)
  .max(VIETNAM_BOUNDS.maxLng, `Kinh độ phải <= ${VIETNAM_BOUNDS.maxLng}`);

/** Cặp tọa độ luôn tách rõ lng/lat để tránh đảo trục. */
export const coordinatesSchema = z.object({
  lng: longitudeSchema,
  lat: latitudeSchema,
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const sortOrderSchema = z.enum(['asc', 'desc']).default('desc');

export const idParamSchema = z.object({ id: uuidSchema });
export const slugParamSchema = z.object({ slug: slugSchema });

export type Coordinates = z.infer<typeof coordinatesSchema>;
export type PaginationQuery = z.infer<typeof paginationSchema>;
