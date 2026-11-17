import type { RoleCode, UserStatus } from '@rental-taydo/shared-types';

import type { Permission } from '../security/permissions.js';

/** Người dùng đã xác thực được gắn vào request nội bộ (không bao giờ trả thẳng ra client). */
export interface RequestUser {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly status: UserStatus;
  readonly roles: RoleCode[];
  readonly permissions: Permission[];
  readonly provinceScopes: string[];
  readonly tokenVersion: number;
  readonly sessionId: string;
  readonly twoFactorEnabled: boolean;
  readonly mfaGraceExpired: boolean;
  readonly mustChangePassword: boolean;
  readonly createdAt: Date;
}

/** Ngữ cảnh request dùng cho audit (không chứa token hay header nhạy cảm). */
export interface RequestContext {
  readonly ip: string | null;
  readonly userAgent: string | null;
  readonly requestId: string;
}
