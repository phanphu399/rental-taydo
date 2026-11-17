import { relations } from 'drizzle-orm';
import { char, index, inet, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from './auth.js';
import { auditActionEnum } from './enums.js';

/**
 * Nhật ký kiểm toán append-only, có chuỗi hash `prev_hash` → `entry_hash`.
 * Trigger chặn UPDATE/DELETE và tính hash khi INSERT.
 *
 * Bất biến:
 *  - `before`/`after` chỉ chứa ID và trường không nhạy cảm.
 *  - Không chứa SĐT thật, địa chỉ thật, token.
 */
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    actorId: uuid('actor_id').references(() => users.id),
    actorRole: text('actor_role'),
    action: auditActionEnum('action').notNull(),
    resourceType: text('resource_type').notNull(),
    resourceId: uuid('resource_id'),
    targetUserId: uuid('target_user_id'),
    reason: text('reason'),
    ip: inet('ip'),
    userAgent: text('user_agent'),
    requestId: text('request_id'),
    before: jsonb('before'),
    after: jsonb('after'),
    prevHash: char('prev_hash', { length: 64 }),
    /** SHA-256(prev_hash + payload) — trigger tính. */
    entryHash: char('entry_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_audit_logs_actor').on(table.actorId, table.createdAt),
    index('idx_audit_logs_action').on(table.action, table.createdAt),
    index('idx_audit_logs_resource').on(table.resourceType, table.resourceId, table.createdAt),
    index('idx_audit_logs_created').on(table.createdAt),
    index('idx_audit_logs_request').on(table.requestId),
  ],
);

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  actor: one(users, { fields: [auditLogs.actorId], references: [users.id] }),
}));

export type AuditLogRow = typeof auditLogs.$inferSelect;
export type NewAuditLogRow = typeof auditLogs.$inferInsert;
