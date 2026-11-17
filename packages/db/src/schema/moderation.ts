import { relations } from 'drizzle-orm';
import { boolean, index, inet, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from './auth.js';
import { listingsStatusEnum, moderationActionEnum } from './enums.js';
import { listings } from './listings.js';

/**
 * Nhật ký kiểm duyệt tin đăng. Append-only (trigger chặn UPDATE/DELETE).
 * Trigger `prevent_self_approval` chặn cứng Luật 4:
 * actor_id không được trùng listings.created_by khi action = APPROVE.
 */
export const moderationLogs = pgTable(
  'moderation_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => listings.id),
    action: moderationActionEnum('action').notNull(),
    fromStatus: listingsStatusEnum('from_status'),
    toStatus: listingsStatusEnum('to_status').notNull(),
    reasonCode: text('reason_code'),
    note: text('note'),
    actorId: uuid('actor_id').references(() => users.id),
    actorRole: text('actor_role'),
    isSystem: boolean('is_system').notNull().default(false),
    ip: inet('ip'),
    requestId: text('request_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_moderation_logs_listing').on(table.listingId, table.createdAt),
    index('idx_moderation_logs_action').on(table.action, table.createdAt),
    index('idx_moderation_logs_actor').on(table.actorId, table.createdAt),
  ],
);

export const moderationLogsRelations = relations(moderationLogs, ({ one }) => ({
  listing: one(listings, { fields: [moderationLogs.listingId], references: [listings.id] }),
  actor: one(users, { fields: [moderationLogs.actorId], references: [users.id] }),
}));

export type ModerationLogRow = typeof moderationLogs.$inferSelect;
export type NewModerationLogRow = typeof moderationLogs.$inferInsert;
