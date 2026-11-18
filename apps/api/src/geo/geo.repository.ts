import { Inject, Injectable } from '@nestjs/common';
import type { Database } from '@rental-taydo/db';
import { sql, type SQL } from 'drizzle-orm';

import { DB, type DbExecutor } from '../common/database.module.js';

import type {
  AdminDistrictDto,
  AdminProvinceDto,
  AdminWardDto,
  DistrictCreateInput,
  DistrictDto,
  DistrictUpdateInput,
  LandmarkCreateInput,
  LandmarkDto,
  LandmarkListFilters,
  LandmarkUpdateInput,
  ProvinceCreateInput,
  ProvinceDto,
  ProvinceUpdateInput,
  WardCreateInput,
  WardDto,
  WardUpdateInput,
} from './geo.types.js';

type ProvinceRow = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly slug: string;
  readonly type: string;
  readonly region: string;
};

type DistrictRow = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly slug: string;
};

type WardRow = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly slug: string;
};

type LandmarkSqlRow = {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly category: string;
  readonly aliases: string[];
  readonly address: string | null;
  readonly description: string | null;
  readonly is_featured: boolean;
  readonly is_active: boolean;
  readonly lat: number;
  readonly lng: number;
  readonly province_id: string;
  readonly province_code: string;
  readonly province_name: string;
  readonly province_slug: string;
  readonly district_id: string;
  readonly district_code: string;
  readonly district_name: string;
  readonly district_slug: string;
  readonly ward_id: string | null;
  readonly ward_code: string | null;
  readonly ward_name: string | null;
  readonly ward_slug: string | null;
  readonly distance_m: number | null;
  readonly listing_count: number;
};

/** Không bao giờ SELECT `exact_*`; landmark chỉ có tọa độ công khai ở `location`. */
const LANDMARK_SELECT = sql`
  lm.id,
  lm.name,
  lm.slug,
  lm.category,
  lm.aliases,
  lm.address,
  lm.description,
  lm.is_featured,
  lm.is_active,
  ST_Y(lm.location::geometry) AS lat,
  ST_X(lm.location::geometry) AS lng,
  p.id AS province_id,
  p.code AS province_code,
  p.name AS province_name,
  p.slug AS province_slug,
  d.id AS district_id,
  d.code AS district_code,
  d.name AS district_name,
  d.slug AS district_slug,
  w.id AS ward_id,
  w.code AS ward_code,
  w.name AS ward_name,
  w.slug AS ward_slug,
  (
    SELECT count(*)::int
    FROM listings l
    WHERE l.status = 'PUBLISHED'
      AND l.deleted_at IS NULL
      AND (l.expires_at IS NULL OR l.expires_at > now())
      AND ST_DWithin(l.public_location, lm.location, 5000)
  ) AS listing_count
`;

@Injectable()
export class GeoRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async listProvinces(): Promise<ProvinceDto[]> {
    return this.db.execute<ProvinceRow>(sql`
      SELECT id, code, name, slug, type, region
      FROM provinces
      WHERE is_active
      ORDER BY sort_order ASC, name ASC
    `);
  }

  async listDistricts(province: string): Promise<DistrictDto[]> {
    return this.db.execute<DistrictRow>(sql`
      SELECT d.id, d.code, d.name, d.slug
      FROM districts d
      JOIN provinces p ON p.id = d.province_id
      WHERE d.is_active
        AND p.is_active
        AND (p.code = ${province} OR p.slug = ${province})
      ORDER BY d.sort_order ASC, d.name ASC
    `);
  }

  async listWards(district: string): Promise<WardDto[]> {
    return this.db.execute<WardRow>(sql`
      SELECT w.id, w.code, w.name, w.slug
      FROM wards w
      JOIN districts d ON d.id = w.district_id
      WHERE w.is_active
        AND d.is_active
        AND (d.code = ${district} OR d.slug = ${district})
      ORDER BY w.sort_order ASC, w.name ASC
    `);
  }

  async listLandmarks(filters: LandmarkListFilters): Promise<LandmarkDto[]> {
    const conditions: SQL[] = [];
    if (!filters.includeInactive) conditions.push(sql`lm.is_active`);
    if (filters.province !== undefined) {
      conditions.push(sql`(p.slug = ${filters.province} OR p.code = ${filters.province})`);
    }
    if (filters.district !== undefined) {
      conditions.push(sql`(d.slug = ${filters.district} OR d.code = ${filters.district})`);
    }
    if (filters.category !== undefined) {
      conditions.push(sql`lm.category = ${filters.category}::landmarks_category_enum`);
    }
    if (filters.search !== undefined) {
      const pattern = `%${filters.search}%`;
      conditions.push(
        sql`(lm.name ILIKE ${pattern} OR EXISTS (SELECT 1 FROM unnest(lm.aliases) AS alias WHERE alias ILIKE ${pattern}))`,
      );
    }
    if (filters.featuredOnly) conditions.push(sql`lm.is_featured`);

    const hasNear = filters.nearLat !== undefined && filters.nearLng !== undefined;
    const distanceExpression = hasNear
      ? sql`ST_Distance(
          lm.location,
          ST_SetSRID(ST_MakePoint(${filters.nearLng ?? 0}, ${filters.nearLat ?? 0}), 4326)::geography
        )`
      : sql`NULL::double precision`;

    if (hasNear) {
      conditions.push(sql`${distanceExpression} <= ${filters.radiusM}`);
    }

    const where =
      conditions.length === 0
        ? sql`TRUE`
        : sql.join(conditions.map((condition) => sql`(${condition})`), sql` AND `);

    const order = hasNear
      ? sql`distance_m ASC NULLS LAST, lm.sort_order ASC, lm.name ASC`
      : sql`lm.is_featured DESC, lm.sort_order ASC, lm.name ASC`;

    const rows = await this.db.execute<LandmarkSqlRow>(sql`
      SELECT ${LANDMARK_SELECT}, ${distanceExpression} AS distance_m
      FROM landmarks lm
      JOIN provinces p ON p.id = lm.province_id
      JOIN districts d ON d.id = lm.district_id
      LEFT JOIN wards w ON w.id = lm.ward_id
      WHERE ${where}
      ORDER BY ${order}
      LIMIT ${filters.limit}
    `);

    return rows.map(toLandmarkDto);
  }

  async findLandmarkBySlug(slug: string, province?: string): Promise<LandmarkDto | null> {
    const provinceFilter =
      province === undefined ? sql`TRUE` : sql`(p.slug = ${province} OR p.code = ${province})`;
    const rows = await this.db.execute<LandmarkSqlRow>(sql`
      SELECT ${LANDMARK_SELECT}, NULL::double precision AS distance_m
      FROM landmarks lm
      JOIN provinces p ON p.id = lm.province_id
      JOIN districts d ON d.id = lm.district_id
      LEFT JOIN wards w ON w.id = lm.ward_id
      WHERE lm.slug = ${slug}
        AND lm.is_active
        AND ${provinceFilter}
      ORDER BY lm.is_featured DESC, lm.sort_order ASC
      LIMIT 1
    `);
    const row = rows[0];
    return row === undefined ? null : toLandmarkDto(row);
  }

  async findLandmarkById(id: string, includeInactive: boolean): Promise<LandmarkDto | null> {
    const activeFilter = includeInactive ? sql`TRUE` : sql`lm.is_active`;
    const rows = await this.db.execute<LandmarkSqlRow>(sql`
      SELECT ${LANDMARK_SELECT}, NULL::double precision AS distance_m
      FROM landmarks lm
      JOIN provinces p ON p.id = lm.province_id
      JOIN districts d ON d.id = lm.district_id
      LEFT JOIN wards w ON w.id = lm.ward_id
      WHERE lm.id = ${id}::uuid
        AND ${activeFilter}
    `);
    const row = rows[0];
    return row === undefined ? null : toLandmarkDto(row);
  }

  async districtBelongsToProvince(districtId: string, provinceId: string): Promise<boolean> {
    const rows = await this.db.execute<{ id: string }>(sql`
      SELECT id FROM districts WHERE id = ${districtId}::uuid AND province_id = ${provinceId}::uuid
    `);
    return rows.length > 0;
  }

  async landmarkSlugExists(
    provinceId: string,
    slug: string,
    excludeId?: string,
  ): Promise<boolean> {
    const exclude = excludeId === undefined ? sql`TRUE` : sql`id <> ${excludeId}::uuid`;
    const rows = await this.db.execute<{ id: string }>(sql`
      SELECT id
      FROM landmarks
      WHERE province_id = ${provinceId}::uuid
        AND slug = ${slug}
        AND ${exclude}
      LIMIT 1
    `);
    return rows.length > 0;
  }

  async createLandmark(
    executor: DbExecutor,
    input: LandmarkCreateInput,
  ): Promise<{ id: string }> {
    const rows = await executor.execute<{ id: string }>(sql`
      INSERT INTO landmarks (
        province_id, district_id, ward_id, name, slug, category, aliases,
        location, address, description, is_featured, sort_order
      ) VALUES (
        ${input.provinceId}::uuid,
        ${input.districtId}::uuid,
        ${input.wardId}::uuid,
        ${input.name},
        ${input.slug},
        ${input.category}::landmarks_category_enum,
        ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(input.aliases)}::jsonb)),
        ST_SetSRID(ST_MakePoint(${input.lng}, ${input.lat}), 4326)::geography,
        ${input.address},
        ${input.description},
        ${input.isFeatured},
        ${input.sortOrder}
      )
      RETURNING id
    `);
    const row = rows[0];
    if (row === undefined) throw new Error('Không tạo được landmark');
    return row;
  }

  async updateLandmark(
    executor: DbExecutor,
    id: string,
    input: LandmarkUpdateInput,
  ): Promise<void> {
    const sets: SQL[] = [];
    if (input.name !== undefined) sets.push(sql`name = ${input.name}`);
    if (input.slug !== undefined) sets.push(sql`slug = ${input.slug}`);
    if (input.category !== undefined) {
      sets.push(sql`category = ${input.category}::landmarks_category_enum`);
    }
    if (input.aliases !== undefined) {
      sets.push(
        sql`aliases = ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(input.aliases)}::jsonb))`,
      );
    }
    if (input.lng !== undefined && input.lat !== undefined) {
      sets.push(
        sql`location = ST_SetSRID(ST_MakePoint(${input.lng}, ${input.lat}), 4326)::geography`,
      );
    }
    if (input.address !== undefined) sets.push(sql`address = ${input.address}`);
    if (input.description !== undefined) sets.push(sql`description = ${input.description}`);
    if (input.isFeatured !== undefined) sets.push(sql`is_featured = ${input.isFeatured}`);
    if (input.sortOrder !== undefined) sets.push(sql`sort_order = ${input.sortOrder}`);
    if (sets.length === 0) return;

    sets.push(sql`updated_at = now()`);
    const assignment = sql.join(sets, sql`, `);
    await executor.execute(sql`UPDATE landmarks SET ${assignment} WHERE id = ${id}::uuid`);
  }

  async setLandmarkActive(executor: DbExecutor, id: string, isActive: boolean): Promise<void> {
    await executor.execute(sql`
      UPDATE landmarks
      SET is_active = ${isActive}, updated_at = now()
      WHERE id = ${id}::uuid
    `);
  }

  // ---------------------------------------------------------------------
  // CRUD địa giới hành chính (Admin) — docs/03 mục 4.
  // Xóa cứng chỉ được phép khi không còn bản ghi nào tham chiếu.
  // ---------------------------------------------------------------------

  async listAdminProvinces(): Promise<AdminProvinceDto[]> {
    const rows = await this.db.execute<{
      id: string;
      code: string;
      name: string;
      slug: string;
      type: string;
      region: string;
      is_active: boolean;
      sort_order: number;
    }>(sql`
      SELECT id, code, name, slug, type, region, is_active, sort_order
      FROM provinces
      ORDER BY sort_order ASC, name ASC
    `);
    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      slug: row.slug,
      type: row.type,
      region: row.region,
      isActive: row.is_active,
      sortOrder: row.sort_order,
    }));
  }

  async listAdminDistricts(province?: string): Promise<AdminDistrictDto[]> {
    const filter =
      province === undefined
        ? sql`TRUE`
        : sql`(p.id::text = ${province} OR p.code = ${province} OR p.slug = ${province})`;
    const rows = await this.db.execute<{
      id: string;
      code: string;
      name: string;
      slug: string;
      province_id: string;
      is_active: boolean;
      sort_order: number;
    }>(sql`
      SELECT d.id, d.code, d.name, d.slug, d.province_id, d.is_active, d.sort_order
      FROM districts d
      JOIN provinces p ON p.id = d.province_id
      WHERE ${filter}
      ORDER BY d.sort_order ASC, d.name ASC
    `);
    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      slug: row.slug,
      provinceId: row.province_id,
      isActive: row.is_active,
      sortOrder: row.sort_order,
    }));
  }

  async listAdminWards(district?: string): Promise<AdminWardDto[]> {
    const filter =
      district === undefined
        ? sql`TRUE`
        : sql`(d.id::text = ${district} OR d.code = ${district} OR d.slug = ${district})`;
    const rows = await this.db.execute<{
      id: string;
      code: string;
      name: string;
      slug: string;
      district_id: string;
      is_active: boolean;
      sort_order: number;
    }>(sql`
      SELECT w.id, w.code, w.name, w.slug, w.district_id, w.is_active, w.sort_order
      FROM wards w
      JOIN districts d ON d.id = w.district_id
      WHERE ${filter}
      ORDER BY w.sort_order ASC, w.name ASC
    `);
    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      slug: row.slug,
      districtId: row.district_id,
      isActive: row.is_active,
      sortOrder: row.sort_order,
    }));
  }

  async provinceExists(id: string): Promise<boolean> {
    const rows = await this.db.execute<{ id: string }>(sql`
      SELECT id FROM provinces WHERE id = ${id}::uuid LIMIT 1
    `);
    return rows.length > 0;
  }

  async districtExists(id: string): Promise<boolean> {
    const rows = await this.db.execute<{ id: string }>(sql`
      SELECT id FROM districts WHERE id = ${id}::uuid LIMIT 1
    `);
    return rows.length > 0;
  }

  async wardExists(id: string): Promise<boolean> {
    const rows = await this.db.execute<{ id: string }>(sql`
      SELECT id FROM wards WHERE id = ${id}::uuid LIMIT 1
    `);
    return rows.length > 0;
  }

  async provinceCodeExists(code: string, excludeId?: string): Promise<boolean> {
    const exclude = excludeId === undefined ? sql`TRUE` : sql`id <> ${excludeId}::uuid`;
    const rows = await this.db.execute<{ id: string }>(sql`
      SELECT id FROM provinces WHERE code = ${code} AND ${exclude} LIMIT 1
    `);
    return rows.length > 0;
  }

  async districtCodeExists(
    provinceId: string,
    code: string,
    excludeId?: string,
  ): Promise<boolean> {
    const exclude = excludeId === undefined ? sql`TRUE` : sql`id <> ${excludeId}::uuid`;
    const rows = await this.db.execute<{ id: string }>(sql`
      SELECT id FROM districts
      WHERE province_id = ${provinceId}::uuid AND code = ${code} AND ${exclude}
      LIMIT 1
    `);
    return rows.length > 0;
  }

  async wardCodeExists(districtId: string, code: string, excludeId?: string): Promise<boolean> {
    const exclude = excludeId === undefined ? sql`TRUE` : sql`id <> ${excludeId}::uuid`;
    const rows = await this.db.execute<{ id: string }>(sql`
      SELECT id FROM wards
      WHERE district_id = ${districtId}::uuid AND code = ${code} AND ${exclude}
      LIMIT 1
    `);
    return rows.length > 0;
  }

  async createProvince(
    executor: DbExecutor,
    input: ProvinceCreateInput,
  ): Promise<{ id: string }> {
    const rows = await executor.execute<{ id: string }>(sql`
      INSERT INTO provinces (code, name, slug, type, region, sort_order)
      VALUES (
        ${input.code},
        ${input.name},
        ${input.slug},
        ${input.type}::provinces_type_enum,
        ${input.region}::provinces_region_enum,
        ${input.sortOrder}
      )
      RETURNING id
    `);
    const row = rows[0];
    if (row === undefined) throw new Error('Không tạo được tỉnh/thành');
    return row;
  }

  async updateProvince(
    executor: DbExecutor,
    id: string,
    input: ProvinceUpdateInput,
  ): Promise<void> {
    const sets: SQL[] = [];
    if (input.name !== undefined) sets.push(sql`name = ${input.name}`);
    if (input.slug !== undefined) sets.push(sql`slug = ${input.slug}`);
    if (input.type !== undefined) sets.push(sql`type = ${input.type}::provinces_type_enum`);
    if (input.region !== undefined) sets.push(sql`region = ${input.region}::provinces_region_enum`);
    if (input.isActive !== undefined) sets.push(sql`is_active = ${input.isActive}`);
    if (input.sortOrder !== undefined) sets.push(sql`sort_order = ${input.sortOrder}`);
    if (sets.length === 0) return;
    sets.push(sql`updated_at = now()`);
    await executor.execute(sql`
      UPDATE provinces SET ${sql.join(sets, sql`, `)} WHERE id = ${id}::uuid
    `);
  }

  async createDistrict(
    executor: DbExecutor,
    input: DistrictCreateInput,
  ): Promise<{ id: string }> {
    const rows = await executor.execute<{ id: string }>(sql`
      INSERT INTO districts (province_id, code, name, slug, sort_order)
      VALUES (
        ${input.provinceId}::uuid,
        ${input.code},
        ${input.name},
        ${input.slug},
        ${input.sortOrder}
      )
      RETURNING id
    `);
    const row = rows[0];
    if (row === undefined) throw new Error('Không tạo được quận/huyện');
    return row;
  }

  async updateDistrict(
    executor: DbExecutor,
    id: string,
    input: DistrictUpdateInput,
  ): Promise<void> {
    const sets: SQL[] = [];
    if (input.name !== undefined) sets.push(sql`name = ${input.name}`);
    if (input.slug !== undefined) sets.push(sql`slug = ${input.slug}`);
    if (input.isActive !== undefined) sets.push(sql`is_active = ${input.isActive}`);
    if (input.sortOrder !== undefined) sets.push(sql`sort_order = ${input.sortOrder}`);
    if (sets.length === 0) return;
    sets.push(sql`updated_at = now()`);
    await executor.execute(sql`
      UPDATE districts SET ${sql.join(sets, sql`, `)} WHERE id = ${id}::uuid
    `);
  }

  async createWard(executor: DbExecutor, input: WardCreateInput): Promise<{ id: string }> {
    const rows = await executor.execute<{ id: string }>(sql`
      INSERT INTO wards (district_id, code, name, slug, sort_order)
      VALUES (
        ${input.districtId}::uuid,
        ${input.code},
        ${input.name},
        ${input.slug},
        ${input.sortOrder}
      )
      RETURNING id
    `);
    const row = rows[0];
    if (row === undefined) throw new Error('Không tạo được phường/xã');
    return row;
  }

  async updateWard(executor: DbExecutor, id: string, input: WardUpdateInput): Promise<void> {
    const sets: SQL[] = [];
    if (input.name !== undefined) sets.push(sql`name = ${input.name}`);
    if (input.slug !== undefined) sets.push(sql`slug = ${input.slug}`);
    if (input.isActive !== undefined) sets.push(sql`is_active = ${input.isActive}`);
    if (input.sortOrder !== undefined) sets.push(sql`sort_order = ${input.sortOrder}`);
    if (sets.length === 0) return;
    sets.push(sql`updated_at = now()`);
    await executor.execute(sql`
      UPDATE wards SET ${sql.join(sets, sql`, `)} WHERE id = ${id}::uuid
    `);
  }

  async provinceReferenceCount(id: string): Promise<number> {
    const rows = await this.db.execute<{ total: number }>(sql`
      SELECT (
        (SELECT count(*) FROM districts WHERE province_id = ${id}::uuid)
        + (SELECT count(*) FROM landmarks WHERE province_id = ${id}::uuid)
        + (SELECT count(*) FROM partners WHERE province_id = ${id}::uuid)
        + (SELECT count(*) FROM properties WHERE province_id = ${id}::uuid)
        + (SELECT count(*) FROM listings WHERE province_id = ${id}::uuid)
        + (SELECT count(*) FROM user_province_scopes WHERE province_id = ${id}::uuid)
      )::int AS total
    `);
    return rows[0]?.total ?? 0;
  }

  async districtReferenceCount(id: string): Promise<number> {
    const rows = await this.db.execute<{ total: number }>(sql`
      SELECT (
        (SELECT count(*) FROM wards WHERE district_id = ${id}::uuid)
        + (SELECT count(*) FROM landmarks WHERE district_id = ${id}::uuid)
        + (SELECT count(*) FROM partners WHERE district_id = ${id}::uuid)
        + (SELECT count(*) FROM properties WHERE district_id = ${id}::uuid)
        + (SELECT count(*) FROM listings WHERE district_id = ${id}::uuid)
      )::int AS total
    `);
    return rows[0]?.total ?? 0;
  }

  async wardReferenceCount(id: string): Promise<number> {
    const rows = await this.db.execute<{ total: number }>(sql`
      SELECT (
        (SELECT count(*) FROM landmarks WHERE ward_id = ${id}::uuid)
        + (SELECT count(*) FROM partners WHERE ward_id = ${id}::uuid)
        + (SELECT count(*) FROM properties WHERE ward_id = ${id}::uuid)
        + (SELECT count(*) FROM listings WHERE ward_id = ${id}::uuid)
      )::int AS total
    `);
    return rows[0]?.total ?? 0;
  }

  async deleteProvince(executor: DbExecutor, id: string): Promise<void> {
    await executor.execute(sql`DELETE FROM provinces WHERE id = ${id}::uuid`);
  }

  async deleteDistrict(executor: DbExecutor, id: string): Promise<void> {
    await executor.execute(sql`DELETE FROM districts WHERE id = ${id}::uuid`);
  }

  async deleteWard(executor: DbExecutor, id: string): Promise<void> {
    await executor.execute(sql`DELETE FROM wards WHERE id = ${id}::uuid`);
  }
}

function toLandmarkDto(row: LandmarkSqlRow): LandmarkDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    aliases: row.aliases,
    address: row.address,
    description: row.description,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    lat: row.lat,
    lng: row.lng,
    province: {
      id: row.province_id,
      code: row.province_code,
      name: row.province_name,
      slug: row.province_slug,
    },
    district: {
      id: row.district_id,
      code: row.district_code,
      name: row.district_name,
      slug: row.district_slug,
    },
    ward:
      row.ward_id === null
        ? null
        : {
            id: row.ward_id,
            code: row.ward_code ?? '',
            name: row.ward_name ?? '',
            slug: row.ward_slug ?? '',
          },
    distanceM: row.distance_m === null ? null : Math.round(row.distance_m),
    listingCount: Number(row.listing_count ?? 0),
  };
}
