import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq, isNull, sql, type SQL } from 'drizzle-orm';
import {
  properties,
  propertyUnits,
  type Database,
  type PropertyRow,
  type PropertyUnitRow,
} from '@rental-taydo/db';
import type { CommissionType, PropertyCategory, PropertyStatus } from '@rental-taydo/shared-types';
import { DB } from '../common/database.module.js';
import type { DuplicatePropertyMatch, PropertyFilter } from './properties.types.js';

export interface PropertyWithCoords extends PropertyRow {
  exactLat: number;
  exactLng: number;
  publicLat: number;
  publicLng: number;
  partnerName?: string;
}

@Injectable()
export class PropertiesRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(data: {
    code: string;
    partnerId: string;
    provinceId: string;
    districtId: string;
    wardId: string;
    propertyCategory: PropertyCategory;
    name: string;
    exactAddress: string;
    publicAddress: string;
    exactLng: number;
    exactLat: number;
    publicLng: number;
    publicLat: number;
    publicRadiusM: number;
    landmarkId?: string | null;
    totalUnits: number;
    totalFloors?: number | null;
    yearBuilt?: number | null;
    frontageM?: string | null;
    alleyWidthM?: string | null;
    commissionType?: string | null;
    commissionValue?: string | null;
    commissionMinAmount?: number | null;
    descriptionInternal?: string | null;
    createdBy: string;
  }): Promise<PropertyWithCoords> {
    const result = await this.db.execute<{
      id: string;
      code: string;
      partner_id: string;
      province_id: string;
      district_id: string;
      ward_id: string;
      property_category: PropertyCategory;
      name: string;
      exact_address: string;
      public_address: string;
      public_radius_m: number;
      landmark_id: string | null;
      total_units: number;
      total_floors: number | null;
      year_built: number | null;
      frontage_m: string | null;
      alley_width_m: string | null;
      commission_type: CommissionType | null;
      commission_value: string | null;
      commission_min_amount: number | null;
      description_internal: string | null;
      status: PropertyStatus;
      merged_into_id: string | null;
      created_by: string;
      updated_by: string | null;
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
      exact_lat: number;
      exact_lng: number;
      public_lat: number;
      public_lng: number;
    }>(sql`
      INSERT INTO properties (
        code, partner_id, province_id, district_id, ward_id, property_category,
        name, exact_address, public_address, exact_location, public_location,
        public_radius_m, landmark_id, total_units, total_floors, year_built,
        frontage_m, alley_width_m, commission_type, commission_value,
        commission_min_amount, description_internal, created_by
      ) VALUES (
        ${data.code}, ${data.partnerId}, ${data.provinceId}, ${data.districtId}, ${data.wardId},
        ${data.propertyCategory}, ${data.name}, ${data.exactAddress}, ${data.publicAddress},
        ST_SetSRID(ST_MakePoint(${data.exactLng}, ${data.exactLat}), 4326)::geography,
        ST_SetSRID(ST_MakePoint(${data.publicLng}, ${data.publicLat}), 4326)::geography,
        ${data.publicRadiusM}, ${data.landmarkId ?? null}, ${data.totalUnits}, ${data.totalFloors ?? null},
        ${data.yearBuilt ?? null}, ${data.frontageM ?? null}, ${data.alleyWidthM ?? null},
        ${data.commissionType ?? null}, ${data.commissionValue ?? null},
        ${data.commissionMinAmount ?? null}, ${data.descriptionInternal ?? null}, ${data.createdBy}
      )
      RETURNING
        id, code, partner_id, province_id, district_id, ward_id, property_category,
        name, exact_address, public_address, public_radius_m, landmark_id,
        total_units, total_floors, year_built, frontage_m, alley_width_m,
        commission_type, commission_value, commission_min_amount, description_internal,
        status, merged_into_id, created_by, updated_by, created_at, updated_at, deleted_at,
        ST_Y(exact_location::geometry) as exact_lat,
        ST_X(exact_location::geometry) as exact_lng,
        ST_Y(public_location::geometry) as public_lat,
        ST_X(public_location::geometry) as public_lng
    `);

    const row = result[0];
    if (!row) throw new Error('Không tạo được property');

    return {
      id: row.id,
      code: row.code,
      partnerId: row.partner_id,
      provinceId: row.province_id,
      districtId: row.district_id,
      wardId: row.ward_id,
      propertyCategory: row.property_category,
      name: row.name,
      exactAddress: row.exact_address,
      publicAddress: row.public_address,
      exactLocation: '',
      publicLocation: '',
      publicRadiusM: row.public_radius_m,
      landmarkId: row.landmark_id,
      totalUnits: row.total_units,
      totalFloors: row.total_floors,
      yearBuilt: row.year_built,
      frontageM: row.frontage_m,
      alleyWidthM: row.alley_width_m,
      commissionType: row.commission_type,
      commissionValue: row.commission_value,
      commissionMinAmount: row.commission_min_amount,
      descriptionInternal: row.description_internal,
      status: row.status,
      mergedIntoId: row.merged_into_id,
      createdBy: row.created_by,
      updatedBy: row.updated_by,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
      exactLat: Number(row.exact_lat),
      exactLng: Number(row.exact_lng),
      publicLat: Number(row.public_lat),
      publicLng: Number(row.public_lng),
    };
  }

  async findById(id: string): Promise<PropertyWithCoords | null> {
    const result = await this.db.execute<{
      id: string;
      code: string;
      partner_id: string;
      partner_name: string;
      province_id: string;
      district_id: string;
      ward_id: string;
      property_category: PropertyCategory;
      name: string;
      exact_address: string;
      public_address: string;
      public_radius_m: number;
      landmark_id: string | null;
      total_units: number;
      total_floors: number | null;
      year_built: number | null;
      frontage_m: string | null;
      alley_width_m: string | null;
      commission_type: CommissionType | null;
      commission_value: string | null;
      commission_min_amount: number | null;
      description_internal: string | null;
      status: PropertyStatus;
      merged_into_id: string | null;
      created_by: string;
      updated_by: string | null;
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
      exact_lat: number;
      exact_lng: number;
      public_lat: number;
      public_lng: number;
    }>(sql`
      SELECT
        p.id, p.code, p.partner_id, pt.display_name as partner_name, p.province_id, p.district_id, p.ward_id,
        p.property_category, p.name, p.exact_address, p.public_address, p.public_radius_m,
        p.landmark_id, p.total_units, p.total_floors, p.year_built, p.frontage_m, p.alley_width_m,
        p.commission_type, p.commission_value, p.commission_min_amount, p.description_internal,
        p.status, p.merged_into_id, p.created_by, p.updated_by, p.created_at, p.updated_at, p.deleted_at,
        ST_Y(p.exact_location::geometry) as exact_lat,
        ST_X(p.exact_location::geometry) as exact_lng,
        ST_Y(p.public_location::geometry) as public_lat,
        ST_X(p.public_location::geometry) as public_lng
      FROM properties p
      JOIN partners pt ON pt.id = p.partner_id
      WHERE p.id = ${id} AND p.deleted_at IS NULL
    `);

    const row = result[0];
    if (!row) return null;

    return {
      id: row.id,
      code: row.code,
      partnerId: row.partner_id,
      partnerName: row.partner_name,
      provinceId: row.province_id,
      districtId: row.district_id,
      wardId: row.ward_id,
      propertyCategory: row.property_category,
      name: row.name,
      exactAddress: row.exact_address,
      publicAddress: row.public_address,
      exactLocation: '',
      publicLocation: '',
      publicRadiusM: row.public_radius_m,
      landmarkId: row.landmark_id,
      totalUnits: row.total_units,
      totalFloors: row.total_floors,
      yearBuilt: row.year_built,
      frontageM: row.frontage_m,
      alleyWidthM: row.alley_width_m,
      commissionType: row.commission_type,
      commissionValue: row.commission_value,
      commissionMinAmount: row.commission_min_amount,
      descriptionInternal: row.description_internal,
      status: row.status,
      mergedIntoId: row.merged_into_id,
      createdBy: row.created_by,
      updatedBy: row.updated_by,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
      exactLat: Number(row.exact_lat),
      exactLng: Number(row.exact_lng),
      publicLat: Number(row.public_lat),
      publicLng: Number(row.public_lng),
    };
  }

  async list(filter: PropertyFilter): Promise<{ rows: PropertyWithCoords[]; total: number }> {
    const conditions: SQL[] = [sql`p.deleted_at IS NULL`];

    if (filter.provinceId) conditions.push(sql`p.province_id = ${filter.provinceId}`);
    if (filter.districtId) conditions.push(sql`p.district_id = ${filter.districtId}`);
    if (filter.partnerId) conditions.push(sql`p.partner_id = ${filter.partnerId}`);
    if (filter.propertyCategory) conditions.push(sql`p.property_category = ${filter.propertyCategory}`);
    if (filter.status) conditions.push(sql`p.status = ${filter.status}`);
    if (filter.search) {
      conditions.push(
        sql`(p.name ILIKE ${`%${filter.search}%`} OR p.code ILIKE ${`%${filter.search}%`} OR p.exact_address ILIKE ${`%${filter.search}%`})`,
      );
    }

    const where = sql.join(conditions, sql` AND `);
    const offset = (filter.page - 1) * filter.pageSize;

    const [rows, countResult] = await Promise.all([
      this.db.execute<{
        id: string;
        code: string;
        partner_id: string;
        partner_name: string;
        province_id: string;
        district_id: string;
        ward_id: string;
        property_category: PropertyCategory;
        name: string;
        exact_address: string;
        public_address: string;
        public_radius_m: number;
        landmark_id: string | null;
        total_units: number;
        total_floors: number | null;
        year_built: number | null;
        frontage_m: string | null;
        alley_width_m: string | null;
        commission_type: CommissionType | null;
        commission_value: string | null;
        commission_min_amount: number | null;
        description_internal: string | null;
        status: PropertyStatus;
        merged_into_id: string | null;
        created_by: string;
        updated_by: string | null;
        created_at: string;
        updated_at: string;
        deleted_at: string | null;
        exact_lat: number;
        exact_lng: number;
        public_lat: number;
        public_lng: number;
      }>(sql`
        SELECT
          p.id, p.code, p.partner_id, pt.display_name as partner_name, p.province_id, p.district_id, p.ward_id,
          p.property_category, p.name, p.exact_address, p.public_address, p.public_radius_m,
          p.landmark_id, p.total_units, p.total_floors, p.year_built, p.frontage_m, p.alley_width_m,
          p.commission_type, p.commission_value, p.commission_min_amount, p.description_internal,
          p.status, p.merged_into_id, p.created_by, p.updated_by, p.created_at, p.updated_at, p.deleted_at,
          ST_Y(p.exact_location::geometry) as exact_lat,
          ST_X(p.exact_location::geometry) as exact_lng,
          ST_Y(p.public_location::geometry) as public_lat,
          ST_X(p.public_location::geometry) as public_lng
        FROM properties p
        JOIN partners pt ON pt.id = p.partner_id
        WHERE ${where}
        ORDER BY p.created_at DESC
        LIMIT ${filter.pageSize} OFFSET ${offset}
      `),
      this.db.execute<{ count: string }>(sql`
        SELECT count(*)::text as count
        FROM properties p
        WHERE ${where}
      `),
    ]);

    const mapped: PropertyWithCoords[] = rows.map((row) => ({
      id: row.id,
      code: row.code,
      partnerId: row.partner_id,
      partnerName: row.partner_name,
      provinceId: row.province_id,
      districtId: row.district_id,
      wardId: row.ward_id,
      propertyCategory: row.property_category,
      name: row.name,
      exactAddress: row.exact_address,
      publicAddress: row.public_address,
      exactLocation: '',
      publicLocation: '',
      publicRadiusM: row.public_radius_m,
      landmarkId: row.landmark_id,
      totalUnits: row.total_units,
      totalFloors: row.total_floors,
      yearBuilt: row.year_built,
      frontageM: row.frontage_m,
      alleyWidthM: row.alley_width_m,
      commissionType: row.commission_type,
      commissionValue: row.commission_value,
      commissionMinAmount: row.commission_min_amount,
      descriptionInternal: row.description_internal,
      status: row.status,
      mergedIntoId: row.merged_into_id,
      createdBy: row.created_by,
      updatedBy: row.updated_by,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
      exactLat: Number(row.exact_lat),
      exactLng: Number(row.exact_lng),
      publicLat: Number(row.public_lat),
      publicLng: Number(row.public_lng),
    }));

    return {
      rows: mapped,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async checkDuplicates(
    exactLng: number,
    exactLat: number,
    radiusMeters: number,
    category: PropertyCategory,
    partnerId: string,
  ): Promise<DuplicatePropertyMatch[]> {
    const result = await this.db.execute<{
      id: string;
      code: string;
      name: string;
      exact_address: string;
      partner_id: string;
      property_category: PropertyCategory;
      distance_meters: number;
    }>(sql`
      SELECT
        p.id, p.code, p.name, p.exact_address, p.partner_id, p.property_category,
        ROUND(ST_Distance(
          p.exact_location,
          ST_SetSRID(ST_MakePoint(${exactLng}, ${exactLat}), 4326)::geography
        )::numeric, 1)::double precision as distance_meters
      FROM properties p
      WHERE
        p.deleted_at IS NULL
        AND ST_DWithin(
          p.exact_location,
          ST_SetSRID(ST_MakePoint(${exactLng}, ${exactLat}), 4326)::geography,
          ${radiusMeters}
        )
      ORDER BY distance_meters ASC
    `);

    return result.map((r) => {
      const isStrong = r.partner_id === partnerId || r.property_category === category;
      return {
        id: r.id,
        code: r.code,
        name: r.name,
        exactAddress: r.exact_address,
        distanceMeters: Number(r.distance_meters),
        partnerId: r.partner_id,
        propertyCategory: r.property_category,
        confidence: isStrong ? 'STRONG' : 'SUSPECTED',
      };
    });
  }

  async update(id: string, data: Record<string, unknown>): Promise<PropertyWithCoords | null> {
    const sets: SQL[] = [sql`updated_at = NOW()`];
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        sets.push(sql`${sql.identifier(key)} = ${value}`);
      }
    }

    await this.db.execute(sql`
      UPDATE properties
      SET ${sql.join(sets, sql`, `)}
      WHERE id = ${id} AND deleted_at IS NULL
    `);

    return this.findById(id);
  }

  async softDelete(id: string): Promise<boolean> {
    const [deleted] = await this.db
      .update(properties)
      .set({ deletedAt: new Date(), updatedAt: new Date(), status: 'ARCHIVED' })
      .where(and(eq(properties.id, id), isNull(properties.deletedAt)))
      .returning();
    return deleted != null;
  }

  // --- Property Units ---
  async createUnit(data: typeof propertyUnits.$inferInsert): Promise<PropertyUnitRow> {
    const [inserted] = await this.db.insert(propertyUnits).values(data).returning();
    if (!inserted) throw new Error('Không tạo được property unit');
    return inserted;
  }

  async findUnitsByPropertyId(propertyId: string): Promise<PropertyUnitRow[]> {
    return this.db
      .select()
      .from(propertyUnits)
      .where(and(eq(propertyUnits.propertyId, propertyId), isNull(propertyUnits.deletedAt)))
      .orderBy(propertyUnits.sortOrder, propertyUnits.code);
  }

  async findUnitById(id: string): Promise<PropertyUnitRow | null> {
    const [row] = await this.db
      .select()
      .from(propertyUnits)
      .where(and(eq(propertyUnits.id, id), isNull(propertyUnits.deletedAt)));
    return row ?? null;
  }

  async updateUnit(
    id: string,
    data: Partial<typeof propertyUnits.$inferInsert>,
  ): Promise<PropertyUnitRow | null> {
    const [updated] = await this.db
      .update(propertyUnits)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(propertyUnits.id, id), isNull(propertyUnits.deletedAt)))
      .returning();
    return updated ?? null;
  }

  async softDeleteUnit(id: string): Promise<boolean> {
    const [deleted] = await this.db
      .update(propertyUnits)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(propertyUnits.id, id), isNull(propertyUnits.deletedAt)))
      .returning();
    return deleted != null;
  }

  async nextPropertySequence(): Promise<number> {
    const [result] = await this.db.select({ value: count() }).from(properties);
    return Number(result?.value ?? 0) + 1;
  }

  async nextUnitSequence(propertyId: string): Promise<number> {
    const [result] = await this.db
      .select({ value: count() })
      .from(propertyUnits)
      .where(eq(propertyUnits.propertyId, propertyId));
    return Number(result?.value ?? 0) + 1;
  }
}
