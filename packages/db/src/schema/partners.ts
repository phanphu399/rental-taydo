import { relations } from 'drizzle-orm';
import {
  bigint,
  index,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { users } from './auth.js';
import { commissionTypeEnum, partnersSourceEnum, partnersTypeEnum } from './enums.js';
import { districts, provinces, wards } from './geo.js';

/**
 * Danh bạ CRM chủ nhà / môi giới — KHÔNG phải tài khoản đăng nhập.
 * Mọi trường liên hệ đều băm (HMAC) hoặc mã hóa (AES-256-GCM).
 */
export const partners = pgTable(
  'partners',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: varchar('code', { length: 24 }).notNull(),
    type: partnersTypeEnum('type').notNull(),
    fullName: text('full_name').notNull(),
    displayName: text('display_name').notNull(),
    phoneHash: text('phone_hash').notNull(),
    phoneEncrypted: text('phone_encrypted').notNull(),
    phoneLast4: varchar('phone_last4', { length: 4 }).notNull(),
    emailHash: text('email_hash'),
    emailEncrypted: text('email_encrypted'),
    idCardHash: text('id_card_hash'),
    idCardEncrypted: text('id_card_encrypted'),
    idCardLast4: varchar('id_card_last4', { length: 4 }),
    address: text('address'),
    provinceId: uuid('province_id')
      .notNull()
      .references(() => provinces.id),
    districtId: uuid('district_id').references(() => districts.id),
    wardId: uuid('ward_id').references(() => wards.id),
    commissionType: commissionTypeEnum('commission_type'),
    /** numeric(14,2): % (0–100) hoặc VND (0–5×10^9) theo commission_type. */
    commissionValue: numeric('commission_value', { precision: 14, scale: 2 }),
    commissionMinAmount: bigint('commission_min_amount', { mode: 'number' }),
    commissionNote: text('commission_note'),
    bankName: text('bank_name'),
    bankAccountEncrypted: text('bank_account_encrypted'),
    taxCode: varchar('tax_code', { length: 20 }),
    source: partnersSourceEnum('source').notNull().default('FIELD_VISIT'),
    trustScore: smallint('trust_score').notNull().default(50),
    notes: text('notes'),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    updatedBy: uuid('updated_by').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_partners_province').on(table.provinceId, table.type),
    index('idx_partners_created_by').on(table.createdBy),
    index('idx_partners_id_card_hash').on(table.idCardHash),
  ],
);

export const partnersRelations = relations(partners, ({ one }) => ({
  province: one(provinces, { fields: [partners.provinceId], references: [provinces.id] }),
  district: one(districts, { fields: [partners.districtId], references: [districts.id] }),
  ward: one(wards, { fields: [partners.wardId], references: [wards.id] }),
  createdByUser: one(users, { fields: [partners.createdBy], references: [users.id] }),
}));

export type PartnerRow = typeof partners.$inferSelect;
export type NewPartnerRow = typeof partners.$inferInsert;
