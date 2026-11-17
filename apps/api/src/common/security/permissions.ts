import type { RoleCode } from '@rental-taydo/shared-types';

/**
 * Danh mục permission theo docs/02 mục 4.4.1.
 * RBAC chỉ trả lời "role có quyền loại hành động này"; policy trả lời "trên bản ghi cụ thể".
 */
export const PERMISSIONS = [
  'listing:create',
  'listing:read:internal',
  'listing:update:own',
  'listing:update:any',
  'listing:submit',
  'listing:approve',
  'listing:reject',
  'listing:reverify',
  'listing:archive',
  'property:create',
  'property:read:internal',
  'property:update:own',
  'property:update:any',
  'property:merge',
  'partner:create',
  'partner:read:masked',
  'partner:read:full',
  'partner:update',
  'partner:delete',
  'lead:read:queue',
  'lead:claim',
  'lead:update:own',
  'lead:contact:reveal',
  'lead:read:all',
  'moderation:queue',
  'moderation:review',
  'moderation:audit:read',
  'media:upload',
  'media:delete:own',
  'media:delete:any',
  'media:private:read',
  'user:read',
  'user:create',
  'user:update',
  'user:deactivate',
  'role:assign',
  'audit:read',
  'audit:export',
  'system:config',
  'system:province:manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const COLLECTOR: readonly Permission[] = [
  'listing:create',
  'listing:read:internal',
  'listing:update:own',
  'listing:submit',
  'property:create',
  'property:read:internal',
  'property:update:own',
  'partner:create',
  'partner:read:masked',
  'partner:update',
  'media:upload',
  'media:delete:own',
];

const MODERATOR: readonly Permission[] = [
  'listing:read:internal',
  'listing:update:any',
  'listing:approve',
  'listing:reject',
  'listing:reverify',
  'listing:archive',
  'property:read:internal',
  'partner:read:masked',
  'moderation:queue',
  'moderation:review',
  'moderation:audit:read',
  'media:delete:any',
  'media:private:read',
];

const OPERATOR: readonly Permission[] = [
  'listing:read:internal',
  'property:read:internal',
  'partner:read:masked',
  'partner:read:full',
  'lead:read:queue',
  'lead:claim',
  'lead:update:own',
  'lead:contact:reveal',
];

/** Admin không có `role:assign` và không quản lý được Super Admin (docs/02 mục 4.4.2). */
const ADMIN: readonly Permission[] = [
  ...MODERATOR,
  ...OPERATOR,
  ...COLLECTOR,
  'listing:update:any',
  'property:update:any',
  'property:merge',
  'partner:update',
  'partner:delete',
  'lead:read:all',
  'user:read',
  'user:create',
  'user:update',
  'user:deactivate',
  'audit:read',
  'system:config',
  'system:province:manage',
];

export const ROLE_PERMISSIONS: Readonly<Record<RoleCode, readonly Permission[]>> = {
  SUPER_ADMIN: PERMISSIONS,
  ADMIN,
  MODERATOR,
  SUPPLY_COLLECTOR: COLLECTOR,
  CONTACT_OPERATOR: OPERATOR,
};

/** Vai trò bắt buộc TOTP 2FA (docs/02 mục 4.3.3). */
export const MFA_MANDATORY_ROLES: readonly RoleCode[] = ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'];

const MFA_GRACE_DAYS = 7;

export function permissionsForRoles(roles: readonly RoleCode[]): Permission[] {
  const result = new Set<Permission>();
  for (const role of roles) {
    for (const permission of ROLE_PERMISSIONS[role]) {
      result.add(permission);
    }
  }
  return [...result];
}

export function hasPermission(
  roles: readonly RoleCode[],
  permissions: readonly Permission[],
  required: readonly Permission[],
): boolean {
  if (roles.includes('SUPER_ADMIN')) return true;
  return required.every((permission) => permissions.includes(permission));
}

export function requiresMfa(roles: readonly RoleCode[]): boolean {
  return roles.some((role) => MFA_MANDATORY_ROLES.includes(role));
}

/** Grace 7 ngày kể từ lần tạo tài khoản (docs/02 mục 4.3.3). */
export function isMfaGraceExpired(roles: readonly RoleCode[], createdAt: Date): boolean {
  if (!requiresMfa(roles)) return false;
  return createdAt.getTime() + MFA_GRACE_DAYS * 86_400_000 < Date.now();
}
