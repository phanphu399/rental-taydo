import { relations } from 'drizzle-orm';
import {
  boolean,
  char,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { users } from './auth.js';
import {
  mediaBucketEnum,
  mediaKindEnum,
  mediaOwnerTypeEnum,
  mediaRoleEnum,
  mediaStatusEnum,
} from './enums.js';

/**
 * Bảng đa hình cho mọi tệp: ảnh, video, giấy tờ.
 * `owner_id` cố ý KHÔNG có FK vì đa hình; service kiểm tra tồn tại.
 *
 * Bất biến bảo mật:
 *  - bucket PRIVATE ⇔ is_private = true.
 *  - PUBLIC + READY ⇒ watermark_applied = true và cdn_url != null.
 *  - storage_key không bao giờ trả ra API.
 */
export const mediaAssets = pgTable(
  'media_assets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerType: mediaOwnerTypeEnum('owner_type').notNull(),
    ownerId: uuid('owner_id').notNull(),
    bucket: mediaBucketEnum('bucket').notNull(),
    isPrivate: boolean('is_private').notNull().default(false),
    /** Unique; không bao giờ trả ra ngoài. */
    storageKey: text('storage_key').notNull(),
    cdnUrl: text('cdn_url'),
    kind: mediaKindEnum('kind').notNull(),
    role: mediaRoleEnum('role').notNull(),
    mimeType: varchar('mime_type', { length: 100 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    width: integer('width'),
    height: integer('height'),
    durationSec: numeric('duration_sec', { precision: 6, scale: 2 }),
    checksumSha256: char('checksum_sha256', { length: 64 }),
    variants: jsonb('variants').notNull().default({}),
    watermarkApplied: boolean('watermark_applied').notNull().default(false),
    status: mediaStatusEnum('status').notNull().default('UPLOADING'),
    processingError: text('processing_error'),
    sortOrder: integer('sort_order').notNull().default(0),
    altText: text('alt_text'),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_media_assets_owner').on(table.ownerType, table.ownerId, table.sortOrder),
    index('idx_media_assets_status').on(table.status),
  ],
);

export const mediaAssetsRelations = relations(mediaAssets, ({ one }) => ({
  createdByUser: one(users, { fields: [mediaAssets.createdBy], references: [users.id] }),
}));

export type MediaAssetRow = typeof mediaAssets.$inferSelect;
export type NewMediaAssetRow = typeof mediaAssets.$inferInsert;
