import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { geographyMultiPolygon, geographyPoint } from './custom-types.js';
import { landmarksCategoryEnum, provincesRegionEnum, provincesTypeEnum } from './enums.js';

export const provinces = pgTable(
  'provinces',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: varchar('code', { length: 20 }).notNull().unique(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    type: provincesTypeEnum('type').notNull(),
    region: provincesRegionEnum('region').notNull(),
    boundary: geographyMultiPolygon('boundary'),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_provinces_active').on(table.isActive, table.sortOrder)],
);

export const districts = pgTable(
  'districts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provinceId: uuid('province_id')
      .notNull()
      .references(() => provinces.id),
    code: varchar('code', { length: 20 }).notNull().unique(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    boundary: geographyMultiPolygon('boundary'),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_districts_province').on(table.provinceId, table.sortOrder)],
);

export const wards = pgTable(
  'wards',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    districtId: uuid('district_id')
      .notNull()
      .references(() => districts.id),
    provinceId: uuid('province_id')
      .notNull()
      .references(() => provinces.id),
    code: varchar('code', { length: 20 }).notNull().unique(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    boundary: geographyMultiPolygon('boundary'),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_wards_area').on(table.provinceId, table.districtId, table.sortOrder)],
);

export const landmarks = pgTable(
  'landmarks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provinceId: uuid('province_id')
      .notNull()
      .references(() => provinces.id),
    districtId: uuid('district_id')
      .notNull()
      .references(() => districts.id),
    wardId: uuid('ward_id').references(() => wards.id),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    category: landmarksCategoryEnum('category').notNull(),
    aliases: text('aliases').array().notNull().default([]),
    location: geographyPoint('location').notNull(),
    address: text('address'),
    description: text('description'),
    isFeatured: boolean('is_featured').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_landmarks_province_category').on(table.provinceId, table.category)],
);

export const provincesRelations = relations(provinces, ({ many }) => ({
  districts: many(districts),
  wards: many(wards),
  landmarks: many(landmarks),
}));

export const districtsRelations = relations(districts, ({ one, many }) => ({
  province: one(provinces, { fields: [districts.provinceId], references: [provinces.id] }),
  wards: many(wards),
}));

export const wardsRelations = relations(wards, ({ one }) => ({
  district: one(districts, { fields: [wards.districtId], references: [districts.id] }),
  province: one(provinces, { fields: [wards.provinceId], references: [provinces.id] }),
}));

export const landmarksRelations = relations(landmarks, ({ one }) => ({
  province: one(provinces, { fields: [landmarks.provinceId], references: [provinces.id] }),
  district: one(districts, { fields: [landmarks.districtId], references: [districts.id] }),
  ward: one(wards, { fields: [landmarks.wardId], references: [wards.id] }),
}));

export type ProvinceRow = typeof provinces.$inferSelect;
export type DistrictRow = typeof districts.$inferSelect;
export type WardRow = typeof wards.$inferSelect;
export type LandmarkRow = typeof landmarks.$inferSelect;
