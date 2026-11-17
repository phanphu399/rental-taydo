import type { RoleCode, UserStatus } from '@rental-taydo/shared-types';
import type { UserRow } from '@rental-taydo/db';

export interface AuthUserRecord {
  readonly user: UserRow;
  readonly roles: RoleCode[];
  readonly scopes: string[];
}

export interface IssuedTokens {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly csrfToken: string;
  readonly expiresInSeconds: number;
}

export interface SessionMeta {
  readonly ip: string | null;
  readonly userAgent: string | null;
}

export interface MeDto {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly status: UserStatus;
  readonly roles: RoleCode[];
  readonly permissions: string[];
  readonly provinceScopes: string[];
  readonly twoFactorEnabled: boolean;
  readonly mfaSetupRequired: boolean;
  readonly mustChangePassword: boolean;
  readonly lastLoginAt: string | null;
  readonly createdAt: string;
}
