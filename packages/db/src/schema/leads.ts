import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  index,
  inet,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { users } from './auth.js';
import {
  leadActivityTypeEnum,
  leadChannelEnum,
  leadLostReasonEnum,
  leadsSourceEnum,
  leadsStatusEnum,
} from './enums.js';
import { districts, provinces } from './geo.js';
import { listings } from './listings.js';
import { partners } from './partners.js';
import { properties, propertyUnits } from './properties.js';

/**
 * Lead của khách quan tâm tin đăng. Không lưu SĐT thô: chỉ
 * `customer_phone_hash` (HMAC) + `customer_phone_encrypted` (AES-256-GCM)
 * + `customer_phone_last4`.
 */
export const leads = pgTable(
  'leads',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** LD-YYMMDD-XXXX base32, không dễ đoán. */
    code: varchar('code', { length: 20 }).notNull(),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => listings.id),
    propertyId: uuid('property_id')
      .notNull()
      .references(() => properties.id),
    unitId: uuid('unit_id').references(() => propertyUnits.id),
    customerName: text('customer_name').notNull(),
    customerPhoneHash: text('customer_phone_hash').notNull(),
    customerPhoneEncrypted: text('customer_phone_encrypted').notNull(),
    customerPhoneLast4: varchar('customer_phone_last4', { length: 4 }).notNull(),
    customerEmailEncrypted: text('customer_email_encrypted'),
    preferredContactChannel: leadChannelEnum('preferred_contact_channel')
      .notNull()
      .default('PHONE'),
    message: text('message'),
    desiredViewingAt: timestamp('desired_viewing_at', { withTimezone: true }),
    status: leadsStatusEnum('status').notNull().default('NEW'),
    source: leadsSourceEnum('source').notNull().default('WEBSITE'),
    provinceId: uuid('province_id')
      .notNull()
      .references(() => provinces.id),
    districtId: uuid('district_id').references(() => districts.id),
    claimedBy: uuid('claimed_by').references(() => users.id),
    claimedAt: timestamp('claimed_at', { withTimezone: true }),
    claimExpiresAt: timestamp('claim_expires_at', { withTimezone: true }),
    firstContactedAt: timestamp('first_contacted_at', { withTimezone: true }),
    viewingScheduledAt: timestamp('viewing_scheduled_at', { withTimezone: true }),
    viewingCompletedAt: timestamp('viewing_completed_at', { withTimezone: true }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    closedReason: text('closed_reason'),
    lostReason: leadLostReasonEnum('lost_reason'),
    dealValue: bigint('deal_value', { mode: 'number' }),
    expectedCommission: bigint('expected_commission', { mode: 'number' }),
    actualCommission: bigint('actual_commission', { mode: 'number' }),
    commissionBasis: jsonb('commission_basis').notNull().default({}),
    duplicateOfLeadId: uuid('duplicate_of_lead_id'),
    utm: jsonb('utm').notNull().default({}),
    /** HMAC(IP, pepper) — không lưu IP thô. */
    ipHash: text('ip_hash'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_leads_listing').on(table.listingId, table.createdAt),
    index('idx_leads_phone_listing').on(table.customerPhoneHash, table.listingId, table.createdAt),
    index('idx_leads_status_closed').on(table.status, table.closedAt),
  ],
);

/** Append-only; trigger chặn UPDATE/DELETE. Không chứa SĐT thật. */
export const leadActivities = pgTable(
  'lead_activities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id),
    actorId: uuid('actor_id').references(() => users.id),
    actorRole: text('actor_role'),
    type: leadActivityTypeEnum('type').notNull(),
    content: text('content'),
    metadata: jsonb('metadata').notNull().default({}),
    isSystem: boolean('is_system').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_lead_activities_lead').on(table.leadId, table.createdAt),
    index('idx_lead_activities_actor').on(table.actorId, table.createdAt),
  ],
);

/**
 * Bảng phi chuẩn hóa để kiểm soát hạn mức reveal + báo cáo nhanh.
 * Canonical audit vẫn nằm ở `audit_logs` (Luật 5).
 */
export const contactReveals = pgTable(
  'contact_reveals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id),
    actorId: uuid('actor_id')
      .notNull()
      .references(() => users.id),
    partnerId: uuid('partner_id')
      .notNull()
      .references(() => partners.id),
    fields: text('fields').array().notNull(),
    reason: text('reason').notNull(),
    ip: inet('ip'),
    userAgent: text('user_agent'),
    requestId: text('request_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_contact_reveals_actor_time').on(table.actorId, table.createdAt),
    index('idx_contact_reveals_lead').on(table.leadId, table.createdAt),
    index('idx_contact_reveals_partner').on(table.partnerId, table.createdAt),
  ],
);

export const leadsRelations = relations(leads, ({ one, many }) => ({
  listing: one(listings, { fields: [leads.listingId], references: [listings.id] }),
  property: one(properties, { fields: [leads.propertyId], references: [properties.id] }),
  claimedByUser: one(users, { fields: [leads.claimedBy], references: [users.id] }),
  activities: many(leadActivities),
  reveals: many(contactReveals),
}));

export const leadActivitiesRelations = relations(leadActivities, ({ one }) => ({
  lead: one(leads, { fields: [leadActivities.leadId], references: [leads.id] }),
  actor: one(users, { fields: [leadActivities.actorId], references: [users.id] }),
}));

export const contactRevealsRelations = relations(contactReveals, ({ one }) => ({
  lead: one(leads, { fields: [contactReveals.leadId], references: [leads.id] }),
  actor: one(users, { fields: [contactReveals.actorId], references: [users.id] }),
  partner: one(partners, { fields: [contactReveals.partnerId], references: [partners.id] }),
}));

export type LeadRow = typeof leads.$inferSelect;
export type NewLeadRow = typeof leads.$inferInsert;
export type LeadActivityRow = typeof leadActivities.$inferSelect;
export type ContactRevealRow = typeof contactReveals.$inferSelect;
