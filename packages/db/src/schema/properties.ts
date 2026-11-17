import { relations } from 'drizzle-orm';
import {
  bigint,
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
import { geographyPoint } from './custom-types.js';
import {
  commissionTypeEnum,
  propertiesCategoryEnum,
  propertiesStatusEnum,
  propertyUnitsCategoryEnum,
  propertyUnitsElectricityModeEnum,
  propertyUnitsFurnishedEnum,
  propertyUnitsStatusEnum,
  propertyUnitsWaterModeEnum,
} from './enums.js';
import { districts, landmarks, provinces, wards } from './geo.js';
import { partners } from './partners.js';

export const properties = pgTable(
  'properties',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: varchar('code', { length: 24 }).notNull(),
    partnerId: uuid('partner_id')
      .notNull()
      .references(() => partners.id),
    provinceId: uuid('province_id')
      .notNull()
      .references(() => provinces.id),
    districtId: uuid('district_id')
      .notNull()
      .references(() => districts.id),
    wardId: uuid('ward_id')
      .notNull()
      .references(() => wards.id),
    propertyCategory: propertiesCategoryEnum('property_category').notNull(),
    name: text('name').notNull(),
    /** Số nhà/hẻm đầy đủ — NỘI BỘ, không bao giờ public. */
    exactAddress: text('exact_address').notNull(),
    /** Đường + phường + quận, đã che số nhà — an toàn để public. */
    publicAddress: text('public_address').notNull(),
    /** Tọa độ thật — NỘI BỘ, không bao giờ public. */
    exactLocation: geographyPoint('exact_location').notNull(),
    /** Tọa độ đã làm lệch 100–200m — an toàn để public. */
    publicLocation: geographyPoint('public_location').notNull(),
    publicRadiusM: integer('public_radius_m').notNull().default(150),
    landmarkId: uuid('landmark_id').references(() => landmarks.id),
    totalUnits: integer('total_units').notNull().default(1),
    totalFloors: integer('total_floors'),
    yearBuilt: integer('year_built'),
    frontageM: numeric('frontage_m', { precision: 5, scale: 2 }),
    alleyWidthM: numeric('alley_width_m', { precision: 4, scale: 2 }),
    commissionType: commissionTypeEnum('commission_type'),
    commissionValue: numeric('commission_value', { precision: 14, scale: 2 }),
    commissionMinAmount: bigint('commission_min_amount', { mode: 'number' }),
    descriptionInternal: text('description_internal'),
    status: propertiesStatusEnum('status').notNull().default('ACTIVE'),
    mergedIntoId: uuid('merged_into_id'),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    updatedBy: uuid('updated_by').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_properties_partner').on(table.partnerId),
    index('idx_properties_area').on(table.provinceId, table.districtId, table.wardId),
    index('idx_properties_status').on(table.status),
    index('idx_properties_landmark').on(table.landmarkId),
  ],
);

export const propertyUnits = pgTable(
  'property_units',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    propertyId: uuid('property_id')
      .notNull()
      .references(() => properties.id),
    code: varchar('code', { length: 20 }).notNull(),
    name: text('name').notNull(),
    unitCategory: propertyUnitsCategoryEnum('unit_category').notNull(),
    floor: integer('floor'),
    areaM2: numeric('area_m2', { precision: 8, scale: 2 }).notNull(),
    ceilingHeightM: numeric('ceiling_height_m', { precision: 4, scale: 2 }),
    maxOccupants: smallint('max_occupants').notNull().default(2),
    standardRentPrice: bigint('standard_rent_price', { mode: 'number' }),
    depositAmount: bigint('deposit_amount', { mode: 'number' }),
    depositMonths: numeric('deposit_months', { precision: 4, scale: 2 }),
    electricityPricePerKwh: integer('electricity_price_per_kwh'),
    electricityBillingMode: propertyUnitsElectricityModeEnum('electricity_billing_mode')
      .notNull()
      .default('METER'),
    waterPricePerM3: integer('water_price_per_m3'),
    waterBillingMode: propertyUnitsWaterModeEnum('water_billing_mode').notNull().default('METER'),
    waterPricePerPerson: integer('water_price_per_person'),
    internetFee: integer('internet_fee').notNull().default(0),
    parkingFee: integer('parking_fee').notNull().default(0),
    serviceFee: integer('service_fee').notNull().default(0),
    garbageFee: integer('garbage_fee').notNull().default(0),
    furnishedLevel: propertyUnitsFurnishedEnum('furnished_level').notNull().default('UNFURNISHED'),
    amenities: jsonb('amenities').notNull().default({}),
    totalRoomCount: integer('total_room_count').notNull().default(1),
    availableRoomCount: integer('available_room_count').notNull().default(1),
    status: propertyUnitsStatusEnum('status').notNull().default('AVAILABLE'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_property_units_property').on(table.propertyId, table.sortOrder),
    index('idx_property_units_status').on(table.propertyId, table.status),
  ],
);

export const propertiesRelations = relations(properties, ({ one, many }) => ({
  partner: one(partners, { fields: [properties.partnerId], references: [partners.id] }),
  province: one(provinces, { fields: [properties.provinceId], references: [provinces.id] }),
  district: one(districts, { fields: [properties.districtId], references: [districts.id] }),
  ward: one(wards, { fields: [properties.wardId], references: [wards.id] }),
  landmark: one(landmarks, { fields: [properties.landmarkId], references: [landmarks.id] }),
  units: many(propertyUnits),
}));

export const propertyUnitsRelations = relations(propertyUnits, ({ one }) => ({
  property: one(properties, { fields: [propertyUnits.propertyId], references: [properties.id] }),
}));

export type PropertyRow = typeof properties.$inferSelect;
export type NewPropertyRow = typeof properties.$inferInsert;
export type PropertyUnitRow = typeof propertyUnits.$inferSelect;
export type NewPropertyUnitRow = typeof propertyUnits.$inferInsert;

/** Tiện ích hợp lệ cho `amenities` jsonb — dùng cho validation và UI. */
export const UNIT_AMENITY_KEYS = [
  'wifi',
  'aircon',
  'fridge',
  'washingMachine',
  'privateWc',
  'balcony',
  'window',
  'mezzanine',
  'kitchen',
  'parking',
  'elevator',
  'securityCamera',
] as const;

/** Số phòng trống không được vượt tổng — kiểm tra ở tầng service. */
export function isUnitOccupancyValid(total: number, available: number): boolean {
  return (
    Number.isInteger(total) && Number.isInteger(available) && available >= 0 && available <= total
  );
}
