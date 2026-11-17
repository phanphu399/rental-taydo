import type { RoleCode, UserStatus } from '@rental-taydo/shared-types';

/** DTO nhân sự nội bộ: allow-list tuyệt đối, không bao giờ chứa hash/secret. */
export interface UserDto {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly status: UserStatus;
  readonly roles: RoleCode[];
  readonly provinceScopes: string[];
  readonly twoFactorEnabled: boolean;
  readonly mustChangePassword: boolean;
  readonly failedLoginCount: number;
  readonly lockedUntil: string | null;
  readonly lastLoginAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface UserListFilters {
  readonly search?: string;
  readonly status?: UserStatus;
  readonly role?: RoleCode;
  readonly page: number;
  readonly pageSize: number;
}

export interface UserListResult {
  readonly rows: UserDto[];
  readonly total: number;
}
