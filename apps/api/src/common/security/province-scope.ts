import { DomainErrors } from '../errors/domain-error.js';

import type { RequestUser } from './request-user.js';

/**
 * Phạm vi tỉnh/thành (docs/02 mục 4.4.4).
 * Mọi vai trò đều bị giới hạn bởi `user_province_scopes`, TRỪ `SUPER_ADMIN`.
 * RBAC trả lời "được làm loại hành động này"; helper này trả lời "trên tỉnh nào".
 */
export function hasProvinceScope(user: RequestUser, provinceId: string): boolean {
  if (user.roles.includes('SUPER_ADMIN')) return true;
  return user.provinceScopes.includes(provinceId);
}

/** Ném 403 `PROVINCE_SCOPE_FORBIDDEN` khi thao tác ngoài tỉnh được phân công. */
export function assertProvinceScope(user: RequestUser, provinceId: string): void {
  if (!hasProvinceScope(user, provinceId)) {
    throw DomainErrors.provinceScopeForbidden();
  }
}

/** Kiểm tra toàn bộ tỉnh trong một danh sách; dùng cho thao tác hàng loạt. */
export function assertProvinceScopes(
  user: RequestUser,
  provinceIds: readonly string[],
): void {
  for (const provinceId of provinceIds) {
    assertProvinceScope(user, provinceId);
  }
}
