import { z } from 'zod';

import { DomainErrors } from '../../common/errors/domain-error.js';
import { AUDIT_RESOURCE_TYPES, type AuditListFilters } from '../audit.types.js';

const auditActionValues = [
  'AUTH_LOGIN',
  'AUTH_LOGIN_FAILED',
  'AUTH_LOGOUT',
  'AUTH_2FA_ENABLED',
  'AUTH_2FA_DISABLED',
  'REFRESH_REUSE_DETECTED',
  'PASSWORD_CHANGED',
  'USER_CREATED',
  'USER_UPDATED',
  'USER_SUSPENDED',
  'USER_REACTIVATED',
  'ROLE_ASSIGNED',
  'ROLE_REVOKED',
  'PROVINCE_SCOPE_CHANGED',
  'CONFIG_CHANGED',
] as const;

export const auditListQuerySchema = z.object({
  action: z.enum(auditActionValues).optional(),
  actorId: z.string().uuid().optional(),
  resourceType: z.enum(AUDIT_RESOURCE_TYPES).optional(),
  resourceId: z.string().uuid().optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export function parseAuditListQuery(query: unknown): AuditListFilters {
  const result = auditListQuerySchema.safeParse(query);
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
    ...(data.action !== undefined ? { action: data.action } : {}),
    ...(data.actorId !== undefined ? { actorId: data.actorId } : {}),
    ...(data.resourceType !== undefined ? { resourceType: data.resourceType } : {}),
    ...(data.resourceId !== undefined ? { resourceId: data.resourceId } : {}),
    ...(data.from !== undefined ? { from: new Date(data.from) } : {}),
    ...(data.to !== undefined ? { to: new Date(data.to) } : {}),
    page: data.page,
    pageSize: data.pageSize,
  };
}
