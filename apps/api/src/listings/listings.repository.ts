import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq, inArray, isNull, lte, sql, type SQL } from 'drizzle-orm';
import {
  listings,
  listingSlugHistory,
  rentalListingDetails,
  saleListingDetails,
  type Database,
  type ListingRow,
  type RentalListingDetailsRow,
  type SaleListingDetailsRow,
} from '@rental-taydo/db';
import type {
  ListingCategory,
  ListingPriceUnit,
  ListingStatus,
  ListingType,
} from '@rental-taydo/shared-types';
import type { ListingFilterInput } from '@rental-taydo/validation';
import { DB, type DbExecutor } from '../common/database.module.js';
import type { InternalListingListQuery } from './listings.schemas.js';

export interface ListingCompleteRow {
  listing: ListingRow;
  publicLat: number;
  publicLng: number;
  provinceCode: string;
  provinceName: string;
  provinceSlug: string;
  districtCode: string;
  districtName: string;
  districtSlug: string;
  wardCode?: string | null;
  wardName?: string | null;
  wardSlug?: string | null;
  landmarkId?: string | null;
  landmarkName?: string | null;
  landmarkSlug?: string | null;
  landmarkDistanceM?: number | null;
  coverImageUrl?: string | null;
  mediaAssets?: Array<{
    id: string;
    cdnUrl: string;
    thumbUrl: string | null;
    role: string;
    mimeType: string;
    sortOrder: number;
  }>;
  units?: Array<{
    id: string;
    code: string;
    name: string;
    areaM2: number;
    standardRentPrice: number | null;
    availableRoomCount: number;
    furnishedLevel: string;
    amenities: Record<string, boolean>;
  }>;
  rentalDetails?: RentalListingDetailsRow | null;
  saleDetails?: SaleListingDetailsRow | null;
}

@Injectable()
export class ListingsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(data: {
    code: string;
    propertyId: string;
    unitId?: string | null;
    listingType: ListingType;
    propertyCategory: ListingCategory;
    title: string;
    slug: string;
    description: string;
    priceAmount?: number | null;
    priceUnit: string;
    depositAmount?: number | null;
    priceNote?: string | null;
    areaM2: string;
    bedrooms?: number | null;
    bathrooms?: number | null;
    provinceId: string;
    districtId: string;
    wardId: string;
    publicAddress: string;
    publicLng: number;
    publicLat: number;
    publicRadiusM: number;
    createdBy: string;
    rentalDetails?: Omit<typeof rentalListingDetails.$inferInsert, 'listingId'> | undefined;
    saleDetails?: Omit<typeof saleListingDetails.$inferInsert, 'listingId'> | undefined;
  }): Promise<ListingRow> {
    const result = await this.db.execute<{ id: string }>(sql`
      INSERT INTO listings (
        code, property_id, unit_id, listing_type, property_category, title, slug,
        description, price_amount, price_unit, deposit_amount, price_note, area_m2,
        bedrooms, bathrooms, province_id, district_id, ward_id, public_address,
        public_location, public_radius_m, status, created_by
      ) VALUES (
        ${data.code}, ${data.propertyId}, ${data.unitId ?? null}, ${data.listingType},
        ${data.propertyCategory}, ${data.title}, ${data.slug}, ${data.description},
        ${data.priceAmount ?? null}, ${data.priceUnit}, ${data.depositAmount ?? null},
        ${data.priceNote ?? null}, ${data.areaM2}, ${data.bedrooms ?? null},
        ${data.bathrooms ?? null}, ${data.provinceId}, ${data.districtId}, ${data.wardId},
        ${data.publicAddress},
        ST_SetSRID(ST_MakePoint(${data.publicLng}, ${data.publicLat}), 4326)::geography,
        ${data.publicRadiusM}, 'DRAFT', ${data.createdBy}
      )
      RETURNING id
    `);

    const listingId = result[0]?.id;
    if (!listingId) throw new Error('Không tạo được listing');

    // Lưu rentalDetails nếu có
    if (data.rentalDetails) {
      await this.db.insert(rentalListingDetails).values({
        ...data.rentalDetails,
        listingId,
      });
    }

    // Lưu saleDetails nếu có
    if (data.saleDetails) {
      await this.db.insert(saleListingDetails).values({
        ...data.saleDetails,
        listingId,
      });
    }

    // Ghi slug history
    await this.db.insert(listingSlugHistory).values({
      listingId,
      provinceId: data.provinceId,
      slug: data.slug,
    });

    const [created] = await this.db.select().from(listings).where(eq(listings.id, listingId));
    if (!created) throw new Error('Không lấy được listing vừa tạo');
    return created;
  }

  async findById(id: string): Promise<ListingCompleteRow | null> {
    const result = await this.db.execute<{
      id: string;
      code: string;
      property_id: string;
      unit_id: string | null;
      listing_type: ListingType;
      property_category: ListingCategory;
      title: string;
      slug: string;
      description: string;
      price_amount: string | null;
      price_unit: ListingPriceUnit;
      deposit_amount: string | null;
      price_note: string | null;
      area_m2: string;
      bedrooms: number | null;
      bathrooms: number | null;
      province_id: string;
      district_id: string;
      ward_id: string;
      public_address: string;
      public_radius_m: number;
      status: ListingStatus;
      is_featured: boolean;
      published_at: string | null;
      verified_at: string | null;
      verified_by: string | null;
      expires_at: string | null;
      needs_verification_since: string | null;
      rejection_reason_code: string | null;
      rejection_note: string | null;
      archived_reason: string | null;
      view_count: string;
      lead_count: number;
      version: number;
      created_by: string;
      updated_by: string | null;
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
      public_lat: number;
      public_lng: number;
      province_code: string;
      province_name: string;
      province_slug: string;
      district_code: string;
      district_name: string;
      district_slug: string;
      ward_code: string | null;
      ward_name: string | null;
      ward_slug: string | null;
    }>(sql`
      SELECT
        l.*,
        ST_Y(l.public_location::geometry) as public_lat,
        ST_X(l.public_location::geometry) as public_lng,
        p.code as province_code, p.name as province_name, p.slug as province_slug,
        d.code as district_code, d.name as district_name, d.slug as district_slug,
        w.code as ward_code, w.name as ward_name, w.slug as ward_slug
      FROM listings l
      JOIN provinces p ON p.id = l.province_id
      JOIN districts d ON d.id = l.district_id
      LEFT JOIN wards w ON w.id = l.ward_id
      WHERE l.id = ${id} AND l.deleted_at IS NULL
    `);

    const row = result[0];
    if (!row) return null;

    const [rental, sale] = await Promise.all([
      this.db
        .select()
        .from(rentalListingDetails)
        .where(eq(rentalListingDetails.listingId, id))
        .then((res) => res[0] ?? null),
      this.db
        .select()
        .from(saleListingDetails)
        .where(eq(saleListingDetails.listingId, id))
        .then((res) => res[0] ?? null),
    ]);

    return {
      listing: {
        id: row.id,
        code: row.code,
        propertyId: row.property_id,
        unitId: row.unit_id,
        listingType: row.listing_type,
        propertyCategory: row.property_category,
        title: row.title,
        slug: row.slug,
        description: row.description,
        priceAmount: row.price_amount ? Number(row.price_amount) : null,
        priceUnit: row.price_unit,
        depositAmount: row.deposit_amount ? Number(row.deposit_amount) : null,
        priceNote: row.price_note,
        areaM2: row.area_m2,
        bedrooms: row.bedrooms,
        bathrooms: row.bathrooms,
        provinceId: row.province_id,
        districtId: row.district_id,
        wardId: row.ward_id,
        publicAddress: row.public_address,
        publicLocation: '',
        publicRadiusM: row.public_radius_m,
        status: row.status,
        isFeatured: row.is_featured,
        publishedAt: row.published_at ? new Date(row.published_at) : null,
        verifiedAt: row.verified_at ? new Date(row.verified_at) : null,
        verifiedBy: row.verified_by,
        expiresAt: row.expires_at ? new Date(row.expires_at) : null,
        needsVerificationSince: row.needs_verification_since
          ? new Date(row.needs_verification_since)
          : null,
        rejectionReasonCode: row.rejection_reason_code,
        rejectionNote: row.rejection_note,
        archivedReason: row.archived_reason,
        seoTitle: null,
        seoDescription: null,
        ogImageUrl: null,
        viewCount: Number(row.view_count),
        leadCount: row.lead_count,
        version: row.version,
        previousListingId: null,
        searchVector: null,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
      },
      publicLat: Number(row.public_lat),
      publicLng: Number(row.public_lng),
      provinceCode: row.province_code,
      provinceName: row.province_name,
      provinceSlug: row.province_slug,
      districtCode: row.district_code,
      districtName: row.district_name,
      districtSlug: row.district_slug,
      wardCode: row.ward_code,
      wardName: row.ward_name,
      wardSlug: row.ward_slug,
      rentalDetails: rental,
      saleDetails: sale,
    };
  }

  async findBySlug(slug: string): Promise<ListingCompleteRow | null> {
    const result = await this.db.execute<{
      id: string;
      code: string;
      property_id: string;
      unit_id: string | null;
      listing_type: ListingType;
      property_category: ListingCategory;
      title: string;
      slug: string;
      description: string;
      price_amount: string | null;
      price_unit: ListingPriceUnit;
      deposit_amount: string | null;
      price_note: string | null;
      area_m2: string;
      bedrooms: number | null;
      bathrooms: number | null;
      province_id: string;
      district_id: string;
      ward_id: string;
      public_address: string;
      public_radius_m: number;
      status: ListingStatus;
      is_featured: boolean;
      published_at: string | null;
      verified_at: string | null;
      verified_by: string | null;
      expires_at: string | null;
      needs_verification_since: string | null;
      rejection_reason_code: string | null;
      rejection_note: string | null;
      archived_reason: string | null;
      view_count: string;
      lead_count: number;
      version: number;
      created_by: string;
      updated_by: string | null;
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
      public_lat: number;
      public_lng: number;
      province_code: string;
      province_name: string;
      province_slug: string;
      district_code: string;
      district_name: string;
      district_slug: string;
      ward_code: string | null;
      ward_name: string | null;
      ward_slug: string | null;
    }>(sql`
      SELECT
        l.*,
        ST_Y(l.public_location::geometry) as public_lat,
        ST_X(l.public_location::geometry) as public_lng,
        p.code as province_code, p.name as province_name, p.slug as province_slug,
        d.code as district_code, d.name as district_name, d.slug as district_slug,
        w.code as ward_code, w.name as ward_name, w.slug as ward_slug
      FROM listings l
      JOIN provinces p ON p.id = l.province_id
      JOIN districts d ON d.id = l.district_id
      LEFT JOIN wards w ON w.id = l.ward_id
      WHERE l.slug = ${slug}
        AND l.status = 'PUBLISHED'
        AND l.deleted_at IS NULL
        AND (l.expires_at IS NULL OR l.expires_at > now())
    `);

    const row = result[0];
    if (!row) return null;

    const [rental, sale] = await Promise.all([
      this.db
        .select()
        .from(rentalListingDetails)
        .where(eq(rentalListingDetails.listingId, row.id))
        .then((res) => res[0] ?? null),
      this.db
        .select()
        .from(saleListingDetails)
        .where(eq(saleListingDetails.listingId, row.id))
        .then((res) => res[0] ?? null),
    ]);

    const listingId = row.id;
    const publicLat = Number(row.public_lat);
    const publicLng = Number(row.public_lng);

    const [mediaRows, unitRows, landmarkRows] = await Promise.all([
      this.db.execute<{
        id: string;
        cdn_url: string;
        thumb_url: string | null;
        role: string;
        mime_type: string;
        sort_order: number;
      }>(sql`
        SELECT id, cdn_url, COALESCE(variants->'thumb'->>'cdnUrl', cdn_url) as thumb_url, role, mime_type, sort_order
        FROM media_assets
        WHERE owner_id = ${listingId}
          AND owner_type = 'LISTING'
          AND is_private = false
          AND status = 'READY'
          AND deleted_at IS NULL
        ORDER BY
          CASE role WHEN 'COVER' THEN 0 WHEN 'GALLERY' THEN 1 ELSE 2 END,
          sort_order ASC
      `),
      this.db.execute<{
        id: string;
        code: string;
        name: string;
        area_m2: string;
        standard_rent_price: string | null;
        available_room_count: string;
        furnished_level: string;
        amenities: Record<string, boolean>;
      }>(sql`
        SELECT
          pu.id,
          pu.code,
          pu.name,
          pu.area_m2,
          pu.standard_rent_price,
          pu.amenities,
          pu.furnished_level,
          (CASE WHEN pu.status = 'AVAILABLE' THEN pu.available_room_count ELSE 0 END)::text as available_room_count
        FROM property_units pu
        WHERE pu.property_id = (
          SELECT property_id FROM listings WHERE id = ${listingId} AND deleted_at IS NULL
        )
        AND pu.deleted_at IS NULL
        ORDER BY pu.sort_order ASC, pu.created_at ASC
      `),
      this.db.execute<{
        id: string;
        name: string;
        slug: string;
        distance_m: number;
      }>(sql`
        SELECT
          lm.id,
          lm.name,
          lm.slug,
          ROUND(ST_Distance(
            ST_SetSRID(ST_MakePoint(${publicLng}, ${publicLat}), 4326)::geography,
            lm.location
          )::numeric, 0)::double precision as distance_m
        FROM landmarks lm
        WHERE lm.is_active = true
        ORDER BY ST_Distance(
          ST_SetSRID(ST_MakePoint(${publicLng}, ${publicLat}), 4326)::geography,
          lm.location
        ) ASC
        LIMIT 1
      `),
    ]);

    const nearestLandmark = landmarkRows[0];

    return {
      listing: {
        id: row.id,
        code: row.code,
        propertyId: row.property_id,
        unitId: row.unit_id,
        listingType: row.listing_type,
        propertyCategory: row.property_category,
        title: row.title,
        slug: row.slug,
        description: row.description,
        priceAmount: row.price_amount ? Number(row.price_amount) : null,
        priceUnit: row.price_unit,
        depositAmount: row.deposit_amount ? Number(row.deposit_amount) : null,
        priceNote: row.price_note,
        areaM2: row.area_m2,
        bedrooms: row.bedrooms,
        bathrooms: row.bathrooms,
        provinceId: row.province_id,
        districtId: row.district_id,
        wardId: row.ward_id,
        publicAddress: row.public_address,
        publicLocation: '',
        publicRadiusM: row.public_radius_m,
        status: row.status,
        isFeatured: row.is_featured,
        publishedAt: row.published_at ? new Date(row.published_at) : null,
        verifiedAt: row.verified_at ? new Date(row.verified_at) : null,
        verifiedBy: row.verified_by,
        expiresAt: row.expires_at ? new Date(row.expires_at) : null,
        needsVerificationSince: row.needs_verification_since
          ? new Date(row.needs_verification_since)
          : null,
        rejectionReasonCode: row.rejection_reason_code,
        rejectionNote: row.rejection_note,
        archivedReason: row.archived_reason,
        seoTitle: null,
        seoDescription: null,
        ogImageUrl: null,
        viewCount: Number(row.view_count),
        leadCount: row.lead_count,
        version: row.version,
        previousListingId: null,
        searchVector: null,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
      },
      publicLat: Number(row.public_lat),
      publicLng: Number(row.public_lng),
      provinceCode: row.province_code,
      provinceName: row.province_name,
      provinceSlug: row.province_slug,
      districtCode: row.district_code,
      districtName: row.district_name,
      districtSlug: row.district_slug,
      wardCode: row.ward_code,
      wardName: row.ward_name,
      wardSlug: row.ward_slug,
      rentalDetails: rental,
      saleDetails: sale,
      mediaAssets: mediaRows.map((m) => ({
        id: m.id,
        cdnUrl: m.cdn_url,
        thumbUrl: m.thumb_url,
        role: m.role,
        mimeType: m.mime_type,
        sortOrder: m.sort_order,
      })),
      units: unitRows.map((u) => ({
        id: u.id,
        code: u.code,
        name: u.name,
        areaM2: Number(u.area_m2),
        standardRentPrice: u.standard_rent_price ? Number(u.standard_rent_price) : null,
        availableRoomCount: Number(u.available_room_count),
        furnishedLevel: u.furnished_level,
        amenities: u.amenities as Record<string, boolean>,
      })),
      landmarkId: nearestLandmark?.id ?? null,
      landmarkName: nearestLandmark?.name ?? null,
      landmarkSlug: nearestLandmark?.slug ?? null,
      landmarkDistanceM: nearestLandmark?.distance_m ? Number(nearestLandmark.distance_m) : null,
      coverImageUrl:
        mediaRows.find((m) => m.role === 'COVER')?.cdn_url ?? mediaRows[0]?.cdn_url ?? null,
    };
  }

  async listInternal(query: InternalListingListQuery): Promise<{ rows: ListingCompleteRow[]; total: number }> {
    const conditions: SQL[] = [sql`l.deleted_at IS NULL`];

    if (query.provinceId) conditions.push(sql`l.province_id = ${query.provinceId}`);
    if (query.propertyId) conditions.push(sql`l.property_id = ${query.propertyId}`);
    if (query.status) conditions.push(sql`l.status = ${query.status}`);
    if (query.listingType) conditions.push(sql`l.listing_type = ${query.listingType}`);
    if (query.propertyCategory) conditions.push(sql`l.property_category = ${query.propertyCategory}`);
    if (query.search) {
      conditions.push(
        sql`(l.title ILIKE ${`%${query.search}%`} OR l.code ILIKE ${`%${query.search}%`})`,
      );
    }

    const where = sql.join(conditions, sql` AND `);
    const offset = (query.page - 1) * query.pageSize;

    const [rows, countResult] = await Promise.all([
      this.db.execute<{
        id: string;
        code: string;
        property_id: string;
        unit_id: string | null;
        listing_type: ListingType;
        property_category: ListingCategory;
        title: string;
        slug: string;
        description: string;
        price_amount: string | null;
        price_unit: ListingPriceUnit;
        deposit_amount: string | null;
        price_note: string | null;
        area_m2: string;
        bedrooms: number | null;
        bathrooms: number | null;
        province_id: string;
        district_id: string;
        ward_id: string;
        public_address: string;
        public_radius_m: number;
        status: ListingStatus;
        is_featured: boolean;
        published_at: string | null;
        verified_at: string | null;
        verified_by: string | null;
        expires_at: string | null;
        needs_verification_since: string | null;
        rejection_reason_code: string | null;
        rejection_note: string | null;
        archived_reason: string | null;
        view_count: string;
        lead_count: number;
        version: number;
        created_by: string;
        updated_by: string | null;
        created_at: string;
        updated_at: string;
        deleted_at: string | null;
        public_lat: number;
        public_lng: number;
        province_code: string;
        province_name: string;
        province_slug: string;
        district_code: string;
        district_name: string;
        district_slug: string;
        ward_code: string | null;
        ward_name: string | null;
        ward_slug: string | null;
      }>(sql`
        SELECT
          l.*,
          ST_Y(l.public_location::geometry) as public_lat,
          ST_X(l.public_location::geometry) as public_lng,
          p.code as province_code, p.name as province_name, p.slug as province_slug,
          d.code as district_code, d.name as district_name, d.slug as district_slug,
          w.code as ward_code, w.name as ward_name, w.slug as ward_slug
        FROM listings l
        JOIN provinces p ON p.id = l.province_id
        JOIN districts d ON d.id = l.district_id
        LEFT JOIN wards w ON w.id = l.ward_id
        WHERE ${where}
        ORDER BY l.created_at DESC
        LIMIT ${query.pageSize} OFFSET ${offset}
      `),
      this.db.execute<{ count: string }>(sql`
        SELECT count(*)::text as count
        FROM listings l
        WHERE ${where}
      `),
    ]);

    const mapped: ListingCompleteRow[] = rows.map((row) => ({
      listing: {
        id: row.id,
        code: row.code,
        propertyId: row.property_id,
        unitId: row.unit_id,
        listingType: row.listing_type,
        propertyCategory: row.property_category,
        title: row.title,
        slug: row.slug,
        description: row.description,
        priceAmount: row.price_amount ? Number(row.price_amount) : null,
        priceUnit: row.price_unit,
        depositAmount: row.deposit_amount ? Number(row.deposit_amount) : null,
        priceNote: row.price_note,
        areaM2: row.area_m2,
        bedrooms: row.bedrooms,
        bathrooms: row.bathrooms,
        provinceId: row.province_id,
        districtId: row.district_id,
        wardId: row.ward_id,
        publicAddress: row.public_address,
        publicLocation: '',
        publicRadiusM: row.public_radius_m,
        status: row.status,
        isFeatured: row.is_featured,
        publishedAt: row.published_at ? new Date(row.published_at) : null,
        verifiedAt: row.verified_at ? new Date(row.verified_at) : null,
        verifiedBy: row.verified_by,
        expiresAt: row.expires_at ? new Date(row.expires_at) : null,
        needsVerificationSince: row.needs_verification_since
          ? new Date(row.needs_verification_since)
          : null,
        rejectionReasonCode: row.rejection_reason_code,
        rejectionNote: row.rejection_note,
        archivedReason: row.archived_reason,
        seoTitle: null,
        seoDescription: null,
        ogImageUrl: null,
        viewCount: Number(row.view_count),
        leadCount: row.lead_count,
        version: row.version,
        previousListingId: null,
        searchVector: null,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
      },
      publicLat: Number(row.public_lat),
      publicLng: Number(row.public_lng),
      provinceCode: row.province_code,
      provinceName: row.province_name,
      provinceSlug: row.province_slug,
      districtCode: row.district_code,
      districtName: row.district_name,
      districtSlug: row.district_slug,
      wardCode: row.ward_code,
      wardName: row.ward_name,
      wardSlug: row.ward_slug,
    }));

    return {
      rows: mapped,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async listPublic(filter: ListingFilterInput): Promise<{ rows: ListingCompleteRow[]; total: number }> {
    // Tin hết hạn TTL không được xuất hiện ở bất kỳ truy vấn công khai nào (BR-07).
    const conditions: SQL[] = [
      sql`l.status = 'PUBLISHED' AND l.deleted_at IS NULL AND (l.expires_at IS NULL OR l.expires_at > now())`,
    ];

    if (filter.provinceSlug) conditions.push(sql`p.slug = ${filter.provinceSlug}`);
    if (filter.districtSlug) conditions.push(sql`d.slug = ${filter.districtSlug}`);
    if (filter.wardSlug) conditions.push(sql`w.slug = ${filter.wardSlug}`);
    if (filter.listingType) conditions.push(sql`l.listing_type = ${filter.listingType}`);
    if (filter.propertyCategory) conditions.push(sql`l.property_category = ${filter.propertyCategory}`);
    if (filter.minPrice !== undefined) conditions.push(sql`l.price_amount >= ${filter.minPrice}`);
    if (filter.maxPrice !== undefined) conditions.push(sql`l.price_amount <= ${filter.maxPrice}`);
    if (filter.minArea !== undefined) conditions.push(sql`l.area_m2 >= ${filter.minArea}`);
    if (filter.maxArea !== undefined) conditions.push(sql`l.area_m2 <= ${filter.maxArea}`);
    if (filter.bedrooms !== undefined) conditions.push(sql`l.bedrooms >= ${filter.bedrooms}`);

    // Bán kính quanh Landmark (PostGIS tối ưu qua LATERAL JOIN)
    let landmarkJoin = sql`
      LEFT JOIN LATERAL (
        SELECT
          lm.id::text as landmark_id,
          lm.name as landmark_name,
          lm.slug as landmark_slug,
          ROUND(ST_Distance(l.public_location, lm.location)::numeric, 0)::double precision as landmark_distance_m
        FROM landmarks lm
        WHERE lm.is_active = true
        ORDER BY ST_Distance(l.public_location, lm.location) ASC
        LIMIT 1
      ) nearest_lm ON true
    `;
    let distanceSelect = sql`nearest_lm.landmark_distance_m`;
    let landmarkSelect = sql`
      nearest_lm.landmark_id,
      nearest_lm.landmark_name,
      nearest_lm.landmark_slug
    `;
    let countLandmarkJoin = sql``;

    if (filter.landmarkSlug) {
      landmarkJoin = sql`
        CROSS JOIN landmarks lm
      `;
      countLandmarkJoin = sql`
        CROSS JOIN landmarks lm
      `;
      conditions.push(sql`lm.slug = ${filter.landmarkSlug} AND lm.is_active = true`);
      const radius = filter.radiusM ?? 5000;
      conditions.push(sql`ST_DWithin(l.public_location, lm.location, ${radius})`);
      distanceSelect = sql`ROUND(ST_Distance(l.public_location, lm.location)::numeric, 0)::double precision as landmark_distance_m`;
      landmarkSelect = sql`
        lm.id::text as landmark_id,
        lm.name as landmark_name,
        lm.slug as landmark_slug
      `;
    }

    // FTS tiếng Việt (dùng to_tsquery_vi để unaccent chuẩn hóa tương thích search_vector)
    if (filter.q) {
      const searchTerm = `%${filter.q.trim()}%`;
      conditions.push(
        sql`(l.search_vector @@ to_tsquery_vi(${filter.q.trim()}) OR l.title ILIKE ${searchTerm} OR l.public_address ILIKE ${searchTerm} OR d.name ILIKE ${searchTerm} OR w.name ILIKE ${searchTerm})`,
      );
    }

    const where = sql.join(conditions, sql` AND `);
    const offset = (filter.page - 1) * filter.pageSize;

    // Sắp xếp
    let orderClause = sql`l.is_featured DESC, l.published_at DESC NULLS LAST, l.created_at DESC`;
    if (filter.sort === 'newest' || filter.sort === 'published_desc') {
      orderClause = sql`l.published_at DESC NULLS LAST, l.created_at DESC`;
    }
    if (filter.sort === 'price_asc') orderClause = sql`l.price_amount ASC NULLS LAST`;
    if (filter.sort === 'price_desc') orderClause = sql`l.price_amount DESC NULLS LAST`;
    if (filter.sort === 'area_asc') orderClause = sql`l.area_m2 ASC`;
    if (filter.sort === 'area_desc') orderClause = sql`l.area_m2 DESC`;
    if (filter.sort === 'distance_asc') {
      orderClause = filter.landmarkSlug
        ? sql`ST_Distance(l.public_location, lm.location) ASC`
        : sql`nearest_lm.landmark_distance_m ASC NULLS LAST, l.published_at DESC NULLS LAST`;
    }

    const [rows, countResult] = await Promise.all([
      this.db.execute<{
        id: string;
        code: string;
        property_id: string;
        unit_id: string | null;
        listing_type: ListingType;
        property_category: ListingCategory;
        title: string;
        slug: string;
        description: string;
        price_amount: string | null;
        price_unit: ListingPriceUnit;
        deposit_amount: string | null;
        price_note: string | null;
        area_m2: string;
        bedrooms: number | null;
        bathrooms: number | null;
        province_id: string;
        district_id: string;
        ward_id: string;
        public_address: string;
        public_radius_m: number;
        status: ListingStatus;
        is_featured: boolean;
        published_at: string | null;
        verified_at: string | null;
        verified_by: string | null;
        expires_at: string | null;
        needs_verification_since: string | null;
        rejection_reason_code: string | null;
        rejection_note: string | null;
        archived_reason: string | null;
        view_count: string;
        lead_count: number;
        version: number;
        created_by: string;
        updated_by: string | null;
        created_at: string;
        updated_at: string;
        deleted_at: string | null;
        public_lat: number;
        public_lng: number;
        province_code: string;
        province_name: string;
        province_slug: string;
        district_code: string;
        district_name: string;
        district_slug: string;
        ward_code: string | null;
        ward_name: string | null;
        ward_slug: string | null;
        cover_image_url: string | null;
        landmark_id: string | null;
        landmark_name: string | null;
        landmark_slug: string | null;
        landmark_distance_m: number | null;
      }>(sql`
        SELECT
          l.*,
          ST_Y(l.public_location::geometry) as public_lat,
          ST_X(l.public_location::geometry) as public_lng,
          p.code as province_code, p.name as province_name, p.slug as province_slug,
          d.code as district_code, d.name as district_name, d.slug as district_slug,
          w.code as ward_code, w.name as ward_name, w.slug as ward_slug,
          (
            SELECT ma.cdn_url
            FROM media_assets ma
            WHERE ma.owner_id = l.id
              AND ma.owner_type = 'LISTING'
              AND ma.is_private = false
              AND ma.status = 'READY'
              AND ma.deleted_at IS NULL
            ORDER BY
              CASE ma.role WHEN 'COVER' THEN 0 WHEN 'GALLERY' THEN 1 ELSE 2 END,
              ma.sort_order ASC
            LIMIT 1
          ) as cover_image_url,
          ${landmarkSelect},
          ${distanceSelect}
        FROM listings l
        JOIN provinces p ON p.id = l.province_id
        JOIN districts d ON d.id = l.district_id
        LEFT JOIN wards w ON w.id = l.ward_id
        ${landmarkJoin}
        WHERE ${where}
        ORDER BY ${orderClause}
        LIMIT ${filter.pageSize} OFFSET ${offset}
      `),
      this.db.execute<{ count: string }>(sql`
        SELECT count(*)::text as count
        FROM listings l
        JOIN provinces p ON p.id = l.province_id
        JOIN districts d ON d.id = l.district_id
        LEFT JOIN wards w ON w.id = l.ward_id
        ${countLandmarkJoin}
        WHERE ${where}
      `),
    ]);

    const mapped: ListingCompleteRow[] = rows.map((row) => ({
      listing: {
        id: row.id,
        code: row.code,
        propertyId: row.property_id,
        unitId: row.unit_id,
        listingType: row.listing_type,
        propertyCategory: row.property_category,
        title: row.title,
        slug: row.slug,
        description: row.description,
        priceAmount: row.price_amount ? Number(row.price_amount) : null,
        priceUnit: row.price_unit,
        depositAmount: row.deposit_amount ? Number(row.deposit_amount) : null,
        priceNote: row.price_note,
        areaM2: row.area_m2,
        bedrooms: row.bedrooms,
        bathrooms: row.bathrooms,
        provinceId: row.province_id,
        districtId: row.district_id,
        wardId: row.ward_id,
        publicAddress: row.public_address,
        publicLocation: '',
        publicRadiusM: row.public_radius_m,
        status: row.status,
        isFeatured: row.is_featured,
        publishedAt: row.published_at ? new Date(row.published_at) : null,
        verifiedAt: row.verified_at ? new Date(row.verified_at) : null,
        verifiedBy: row.verified_by,
        expiresAt: row.expires_at ? new Date(row.expires_at) : null,
        needsVerificationSince: row.needs_verification_since
          ? new Date(row.needs_verification_since)
          : null,
        rejectionReasonCode: row.rejection_reason_code,
        rejectionNote: row.rejection_note,
        archivedReason: row.archived_reason,
        seoTitle: null,
        seoDescription: null,
        ogImageUrl: null,
        viewCount: Number(row.view_count),
        leadCount: row.lead_count,
        version: row.version,
        previousListingId: null,
        searchVector: null,
        createdBy: row.created_by,
        updatedBy: row.updated_by,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
      },
      publicLat: Number(row.public_lat),
      publicLng: Number(row.public_lng),
      provinceCode: row.province_code,
      provinceName: row.province_name,
      provinceSlug: row.province_slug,
      districtCode: row.district_code,
      districtName: row.district_name,
      districtSlug: row.district_slug,
      wardCode: row.ward_code,
      wardName: row.ward_name,
      wardSlug: row.ward_slug,
      coverImageUrl: row.cover_image_url ?? null,
      landmarkId: row.landmark_id ?? null,
      landmarkName: row.landmark_name ?? null,
      landmarkSlug: row.landmark_slug ?? null,
      landmarkDistanceM: row.landmark_distance_m ? Number(row.landmark_distance_m) : null,
    }));

    return {
      rows: mapped,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async hasActiveRentListingForUnit(unitId: string, excludeListingId?: string): Promise<boolean> {
    const conditions = [
      eq(listings.unitId, unitId),
      inArray(listings.status, ['PUBLISHED', 'NEEDS_VERIFICATION', 'PENDING_REVIEW']),
      isNull(listings.deletedAt),
    ];
    if (excludeListingId) {
      conditions.push(sql`${listings.id} != ${excludeListingId}`);
    }
    const [row] = await this.db.select({ value: count() }).from(listings).where(and(...conditions));
    return Number(row?.value ?? 0) > 0;
  }

  async updateStatus(
    id: string,
    status: ListingStatus,
    extra: Partial<typeof listings.$inferInsert> = {},
    executor?: DbExecutor,
  ): Promise<ListingRow | null> {
    const exec = executor ?? this.db;
    const [updated] = await exec
      .update(listings)
      .set({
        status,
        ...extra,
        updatedAt: new Date(),
      })
      .where(and(eq(listings.id, id), isNull(listings.deletedAt)))
      .returning();
    return updated ?? null;
  }

  async update(id: string, data: Partial<typeof listings.$inferInsert>): Promise<ListingRow | null> {
    const [updated] = await this.db
      .update(listings)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(listings.id, id), isNull(listings.deletedAt)))
      .returning();
    return updated ?? null;
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.db
      .update(listings)
      .set({ viewCount: sql`${listings.viewCount} + 1` })
      .where(eq(listings.id, id));
  }

  async nextSequence(): Promise<number> {
    const [result] = await this.db.select({ value: count() }).from(listings);
    return Number(result?.value ?? 0) + 1;
  }

  async findExpiredPublished(now: Date, limit = 100, executor?: DbExecutor) {
    const exec = executor ?? this.db;
    return exec
      .select()
      .from(listings)
      .where(
        and(
          eq(listings.status, 'PUBLISHED'),
          lte(listings.expiresAt, now),
          isNull(listings.deletedAt),
        ),
      )
      .limit(limit);
  }

  async findStaleNeedsVerification(threshold: Date, limit = 100, executor?: DbExecutor) {
    const exec = executor ?? this.db;
    return exec
      .select()
      .from(listings)
      .where(
        and(
          eq(listings.status, 'NEEDS_VERIFICATION'),
          lte(listings.needsVerificationSince, threshold),
          isNull(listings.deletedAt),
        ),
      )
      .limit(limit);
  }

  async reverifyListing(
    id: string,
    newExpiresAt: Date,
    verifiedBy: string,
    executor?: DbExecutor,
  ) {
    const exec = executor ?? this.db;
    const [row] = await exec
      .update(listings)
      .set({
        status: 'PUBLISHED',
        verifiedAt: new Date(),
        verifiedBy,
        expiresAt: newExpiresAt,
        needsVerificationSince: null,
        updatedAt: new Date(),
        version: sql`${listings.version} + 1`,
      })
      .where(and(eq(listings.id, id), isNull(listings.deletedAt)))
      .returning();

    return row ?? null;
  }
}
