import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { users } from './auth.js';
import { geographyPoint, tsvector } from './custom-types.js';
import {
  commissionTypeEnum,
  listingsCategoryEnum,
  listingsPriceUnitEnum,
  listingsStatusEnum,
  listingsTypeEnum,
  rentalConditionEnum,
  rentalElectricityModeEnum,
  rentalParkingEnum,
  rentalWaterModeEnum,
  saleDirectionEnum,
  saleFeeBearerEnum,
  saleHandoverEnum,
  saleLegalStatusEnum,
  salePlanningEnum,
} from './enums.js';
import { districts, provinces, wards } from './geo.js';
import { properties, propertyUnits } from './properties.js';

export const listings = pgTable(
  'listings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: varchar('code', { length: 24 }).notNull(),
    propertyId: uuid('property_id')
      .notNull()
      .references(() => properties.id),
    unitId: uuid('unit_id').references(() => propertyUnits.id),
    listingType: listingsTypeEnum('listing_type').notNull(),
    propertyCategory: listingsCategoryEnum('property_category').notNull(),
    title: text('title').notNull(),
    /** Slug unique theo tỉnh — service kiểm tra + ghi `listing_slug_history`. */
    slug: text('slug').notNull(),
    description: text('description').notNull(),
    priceAmount: bigint('price_amount', { mode: 'number' }),
    priceUnit: listingsPriceUnitEnum('price_unit').notNull().default('PER_MONTH'),
    depositAmount: bigint('deposit_amount', { mode: 'number' }),
    priceNote: text('price_note'),
    areaM2: numeric('area_m2', { precision: 8, scale: 2 }).notNull(),
    bedrooms: smallint('bedrooms'),
    bathrooms: smallint('bathrooms'),
    provinceId: uuid('province_id')
      .notNull()
      .references(() => provinces.id),
    districtId: uuid('district_id')
      .notNull()
      .references(() => districts.id),
    wardId: uuid('ward_id')
      .notNull()
      .references(() => wards.id),
    publicAddress: text('public_address').notNull(),
    publicLocation: geographyPoint('public_location').notNull(),
    publicRadiusM: integer('public_radius_m').notNull().default(150),
    status: listingsStatusEnum('status').notNull().default('DRAFT'),
    isFeatured: boolean('is_featured').notNull().default(false),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    verifiedBy: uuid('verified_by').references(() => users.id),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    needsVerificationSince: timestamp('needs_verification_since', { withTimezone: true }),
    rejectionReasonCode: text('rejection_reason_code'),
    rejectionNote: text('rejection_note'),
    archivedReason: text('archived_reason'),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    ogImageUrl: text('og_image_url'),
    viewCount: bigint('view_count', { mode: 'number' }).notNull().default(0),
    leadCount: integer('lead_count').notNull().default(0),
    version: integer('version').notNull().default(1),
    previousListingId: uuid('previous_listing_id'),
    /** Generated column STORED — khai báo để query FTS, không ghi từ ứng dụng. */
    searchVector: tsvector('search_vector'),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    updatedBy: uuid('updated_by').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_listings_public_feed').on(table.provinceId, table.status, table.publishedAt),
    index('idx_listings_status_expires').on(table.status, table.expiresAt),
    index('idx_listings_area_status').on(
      table.provinceId,
      table.districtId,
      table.wardId,
      table.status,
    ),
    index('idx_listings_type_category').on(table.listingType, table.propertyCategory, table.status),
    index('idx_listings_price').on(table.priceAmount),
    index('idx_listings_area_m2').on(table.areaM2),
    index('idx_listings_featured').on(table.isFeatured, table.publishedAt),
  ],
);

export const rentalListingDetails = pgTable('rental_listing_details', {
  listingId: uuid('listing_id')
    .primaryKey()
    .references(() => listings.id, { onDelete: 'cascade' }),
  electricityPrice: integer('electricity_price'),
  electricityBillingMode: rentalElectricityModeEnum('electricity_billing_mode')
    .notNull()
    .default('METER'),
  waterPrice: integer('water_price'),
  waterBillingMode: rentalWaterModeEnum('water_billing_mode').notNull().default('METER'),
  waterPricePerPerson: integer('water_price_per_person'),
  internetFee: integer('internet_fee').notNull().default(0),
  parkingFee: integer('parking_fee').notNull().default(0),
  serviceFee: integer('service_fee').notNull().default(0),
  garbageFee: integer('garbage_fee').notNull().default(0),
  depositMonths: numeric('deposit_months', { precision: 4, scale: 2 }),
  minLeaseMonths: smallint('min_lease_months').notNull().default(6),
  maxOccupants: smallint('max_occupants').notNull().default(2),
  /** `time` — ví dụ 23:00; null = không giới nghiêm. */
  curfewTime: text('curfew_time'),
  allowForeigners: boolean('allow_foreigners').notNull().default(false),
  allowPets: boolean('allow_pets').notNull().default(false),
  allowCooking: boolean('allow_cooking').notNull().default(false),
  allowBusinessRegistration: boolean('allow_business_registration').notNull().default(false),
  hasPrivateWc: boolean('has_private_wc').notNull().default(false),
  hasBalcony: boolean('has_balcony').notNull().default(false),
  hasWindow: boolean('has_window').notNull().default(false),
  hasMezzanine: boolean('has_mezzanine').notNull().default(false),
  parkingType: rentalParkingEnum('parking_type').notNull().default('MOTORBIKE'),
  roomCondition: rentalConditionEnum('room_condition').notNull().default('NORMAL'),
  handoverDate: date('handover_date'),
  amenities: jsonb('amenities').notNull().default({}),
  furniture: jsonb('furniture').notNull().default({}),
  note: text('note'),
});

export const saleListingDetails = pgTable('sale_listing_details', {
  listingId: uuid('listing_id')
    .primaryKey()
    .references(() => listings.id, { onDelete: 'cascade' }),
  landAreaM2: numeric('land_area_m2', { precision: 10, scale: 2 }),
  floorAreaM2: numeric('floor_area_m2', { precision: 10, scale: 2 }),
  frontageM: numeric('frontage_m', { precision: 5, scale: 2 }),
  alleyWidthM: numeric('alley_width_m', { precision: 4, scale: 2 }),
  direction: saleDirectionEnum('direction').notNull().default('UNKNOWN'),
  legalStatus: saleLegalStatusEnum('legal_status').notNull(),
  planningStatus: salePlanningEnum('planning_status').notNull().default('UNKNOWN'),
  floors: smallint('floors'),
  bedrooms: smallint('bedrooms'),
  bathrooms: smallint('bathrooms'),
  handoverStatus: saleHandoverEnum('handover_status').notNull().default('READY'),
  commissionType: commissionTypeEnum('commission_type'),
  commissionValue: numeric('commission_value', { precision: 14, scale: 2 }),
  commissionMonths: numeric('commission_months', { precision: 4, scale: 2 }),
  coBrokerage: boolean('co_brokerage').notNull().default(false),
  transferFeeBearer: saleFeeBearerEnum('transfer_fee_bearer').notNull().default('BUYER'),
  remainingLeaseMonths: integer('remaining_lease_months'),
  includesEquipment: boolean('includes_equipment').notNull().default(false),
  includesInventory: boolean('includes_inventory').notNull().default(false),
  pricePerM2: bigint('price_per_m2', { mode: 'number' }),
  note: text('note'),
});

export const listingSlugHistory = pgTable(
  'listing_slug_history',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => listings.id),
    provinceId: uuid('province_id')
      .notNull()
      .references(() => provinces.id),
    slug: text('slug').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_listing_slug_history_listing').on(table.listingId)],
);

export const listingsRelations = relations(listings, ({ one }) => ({
  property: one(properties, { fields: [listings.propertyId], references: [properties.id] }),
  unit: one(propertyUnits, { fields: [listings.unitId], references: [propertyUnits.id] }),
  province: one(provinces, { fields: [listings.provinceId], references: [provinces.id] }),
  district: one(districts, { fields: [listings.districtId], references: [districts.id] }),
  ward: one(wards, { fields: [listings.wardId], references: [wards.id] }),
  rentalDetails: one(rentalListingDetails, {
    fields: [listings.id],
    references: [rentalListingDetails.listingId],
  }),
  saleDetails: one(saleListingDetails, {
    fields: [listings.id],
    references: [saleListingDetails.listingId],
  }),
}));

export const listingSlugHistoryRelations = relations(listingSlugHistory, ({ one }) => ({
  listing: one(listings, { fields: [listingSlugHistory.listingId], references: [listings.id] }),
}));

export type ListingRow = typeof listings.$inferSelect;
export type NewListingRow = typeof listings.$inferInsert;
export type RentalListingDetailsRow = typeof rentalListingDetails.$inferSelect;
export type SaleListingDetailsRow = typeof saleListingDetails.$inferSelect;
export type ListingSlugHistoryRow = typeof listingSlugHistory.$inferSelect;

/** Trạng thái tin RENT còn hiệu lực — BR-03: tối đa một tin RENT/unit. */
export const ACTIVE_LISTING_STATUSES = ['PUBLISHED', 'NEEDS_VERIFICATION'] as const;
