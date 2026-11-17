import { z } from 'zod';

import { DomainErrors } from '../common/errors/domain-error.js';

import type { UserListFilters } from './users.types.js';

export const ASSIGNABLE_ROLE_CODES = [
  'SUPPLY_COLLECTOR',
  'MODERATOR',
  'CONTACT_OPERATOR',
  'ADMIN',
  'SUPER_ADMIN',
] as const;

export type AssignableRoleCode = (typeof ASSIGNABLE_ROLE_CODES)[number];

const roleCodeSchema = z.enum(ASSIGNABLE_ROLE_CODES);
const userStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'DEACTIVATED']);

/** Mật khẩu nhân sự mới: tối thiểu 12 ký tự (docs/02 mục 4.3). */
export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ').max(320),
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  password: z.string().min(12, 'Mật khẩu tối thiểu 12 ký tự').max(200),
  roleCode: roleCodeSchema.default('SUPPLY_COLLECTOR'),
  provinceIds: z.array(z.string().uuid()).max(63).default([]),
});

export const updateUserSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    avatarUrl: z.string().url().max(500).nullable().optional(),
  })
  .refine((value) => value.fullName !== undefined || value.avatarUrl !== undefined, {
    message: 'Cần ít nhất một trường để cập nhật',
  });

export const assignRoleSchema = z.object({ roleCode: roleCodeSchema });

export const provinceScopesSchema = z.object({
  provinceIds: z.array(z.string().uuid()).max(63),
});

export const listUsersQuerySchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  status: userStatusSchema.optional(),
  role: roleCodeSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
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

export function parseListQuery(query: unknown): UserListFilters {
  const result = listUsersQuerySchema.safeParse(query);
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
    ...(data.search !== undefined ? { search: data.search } : {}),
    ...(data.status !== undefined ? { status: data.status } : {}),
    ...(data.role !== undefined ? { role: data.role } : {}),
    page: data.page,
    pageSize: data.pageSize,
  };
}
