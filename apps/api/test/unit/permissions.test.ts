import { describe, expect, it } from 'vitest';

import {
  MFA_MANDATORY_ROLES,
  ROLE_PERMISSIONS,
  hasPermission,
  isMfaGraceExpired,
  permissionsForRoles,
  requiresMfa,
} from '../../src/common/security/permissions.js';

describe('RBAC matrix', () => {
  it('SUPER_ADMIN có toàn bộ permission', () => {
    expect(ROLE_PERMISSIONS.SUPER_ADMIN).toContain('role:assign');
    expect(ROLE_PERMISSIONS.SUPER_ADMIN).toContain('audit:read');
    expect(ROLE_PERMISSIONS.SUPER_ADMIN).toContain('user:deactivate');
  });

  it('ADMIN quản lý user nhưng KHÔNG được gán role (tách nhiệm vụ)', () => {
    expect(ROLE_PERMISSIONS.ADMIN).toContain('user:create');
    expect(ROLE_PERMISSIONS.ADMIN).toContain('user:update');
    expect(ROLE_PERMISSIONS.ADMIN).not.toContain('role:assign');
  });

  it('MODERATOR duyệt tin nhưng không đọc contact và không quản lý user', () => {
    expect(ROLE_PERMISSIONS.MODERATOR).toContain('listing:approve');
    expect(ROLE_PERMISSIONS.MODERATOR).not.toContain('lead:contact:reveal');
    expect(ROLE_PERMISSIONS.MODERATOR).not.toContain('user:read');
  });

  it('SUPPLY_COLLECTOR không được duyệt tin của chính mình', () => {
    expect(ROLE_PERMISSIONS.SUPPLY_COLLECTOR).toContain('listing:create');
    expect(ROLE_PERMISSIONS.SUPPLY_COLLECTOR).toContain('listing:submit');
    expect(ROLE_PERMISSIONS.SUPPLY_COLLECTOR).not.toContain('listing:approve');
  });

  it('CONTACT_OPERATOR chỉ mở contact khi có quyền reveal', () => {
    expect(ROLE_PERMISSIONS.CONTACT_OPERATOR).toContain('lead:claim');
    expect(ROLE_PERMISSIONS.CONTACT_OPERATOR).toContain('lead:contact:reveal');
    expect(ROLE_PERMISSIONS.CONTACT_OPERATOR).not.toContain('listing:approve');
  });

  it('hasPermission: SUPER_ADMIN luôn thỏa, role thường phải có đủ', () => {
    const admin = permissionsForRoles(['ADMIN']);
    expect(hasPermission(['ADMIN'], admin, ['user:read'])).toBe(true);
    expect(hasPermission(['ADMIN'], admin, ['role:assign'])).toBe(false);
    expect(hasPermission(['SUPER_ADMIN'], [], ['role:assign'])).toBe(true);
  });

  it('2FA bắt buộc với SUPER_ADMIN/ADMIN/MODERATOR và hết grace sau 7 ngày', () => {
    expect(MFA_MANDATORY_ROLES).toEqual(['SUPER_ADMIN', 'ADMIN', 'MODERATOR']);
    expect(requiresMfa(['ADMIN'])).toBe(true);
    expect(requiresMfa(['CONTACT_OPERATOR'])).toBe(false);

    const justCreated = new Date();
    const old = new Date(Date.now() - 8 * 86_400_000);
    expect(isMfaGraceExpired(['ADMIN'], justCreated)).toBe(false);
    expect(isMfaGraceExpired(['ADMIN'], old)).toBe(true);
    expect(isMfaGraceExpired(['SUPPLY_COLLECTOR'], old)).toBe(false);
  });
});
