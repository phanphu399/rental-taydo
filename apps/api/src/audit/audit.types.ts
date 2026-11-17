import type { AuditAction } from '@rental-taydo/shared-types';

/** CHECK constraint của `audit_logs.resource_type` (migration 0010). */
export const AUDIT_RESOURCE_TYPES = [
  'LISTING',
  'PROPERTY',
  'PARTNER',
  'LEAD',
  'USER',
  'MEDIA',
  'ROLE',
  'CONFIG',
] as const;

export type AuditResourceType = (typeof AUDIT_RESOURCE_TYPES)[number];

export interface AuditEntry {
  readonly actorId: string | null;
  readonly actorRole: string | null;
  readonly action: AuditAction;
  readonly resourceType: AuditResourceType;
  readonly resourceId: string | null;
  readonly targetUserId?: string | null;
  readonly reason?: string | null;
  readonly ip?: string | null;
  readonly userAgent?: string | null;
  readonly requestId?: string | null;
  readonly before?: Record<string, unknown> | null;
  readonly after?: Record<string, unknown> | null;
}

export interface AuditListFilters {
  readonly action?: AuditAction;
  readonly actorId?: string;
  readonly resourceType?: AuditResourceType;
  readonly resourceId?: string;
  readonly from?: Date;
  readonly to?: Date;
  readonly page: number;
  readonly pageSize: number;
}

export interface AuditChainReport {
  readonly total: number;
  readonly valid: boolean;
  readonly brokenLinks: number;
  readonly brokenHashes: number;
  readonly checkedAt: string;
}
