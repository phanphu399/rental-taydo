import { Inject, Injectable } from '@nestjs/common';
import type { Database } from '@rental-taydo/db';
import type { CreateListingInput, ListingFilterInput } from '@rental-taydo/validation';
import { AuditService } from '../audit/audit.service.js';
import { DB } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { assertProvinceScope } from '../common/security/province-scope.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { PropertiesRepository } from '../properties/properties.repository.js';
import {
  ListingsRepository,
  type ListingCompleteRow,
} from './listings.repository.js';
import type {
  InternalListingListQuery,
} from './listings.schemas.js';
import type {
  InternalListingDto,
  PublicListingDto,
  PublicRentalDetailsDto,
  PublicSaleDetailsDto,
} from './listings.types.js';

/** Chuẩn hóa jsonb tiện ích: chỉ giữ cặp khóa → boolean, chống rò rỉ cấu trúc lạ. */
function toBooleanRecord(value: unknown): Record<string, boolean> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return {};
  const record: Record<string, boolean> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (typeof raw === 'boolean') record[key] = raw;
  }
  return record;
}

function toNumberOrNull(value: string | number | null): number | null {
  if (value === null) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Allow-list công khai cho chi tiết cho thuê (BR-07, Luật 2). */
function toPublicRentalDetails(
  row: NonNullable<ListingCompleteRow['rentalDetails']>,
): PublicRentalDetailsDto {
  return {
    electricityPrice: row.electricityPrice,
    electricityBillingMode: row.electricityBillingMode,
    waterPrice: row.waterPrice,
    waterBillingMode: row.waterBillingMode,
    waterPricePerPerson: row.waterPricePerPerson,
    internetFee: row.internetFee,
    parkingFee: row.parkingFee,
    serviceFee: row.serviceFee,
    garbageFee: row.garbageFee,
    depositMonths: toNumberOrNull(row.depositMonths),
    minLeaseMonths: row.minLeaseMonths,
    maxOccupants: row.maxOccupants,
    curfewTime: row.curfewTime,
    allowForeigners: row.allowForeigners,
    allowPets: row.allowPets,
    allowCooking: row.allowCooking,
    allowBusinessRegistration: row.allowBusinessRegistration,
    hasPrivateWc: row.hasPrivateWc,
    hasBalcony: row.hasBalcony,
    hasWindow: row.hasWindow,
    hasMezzanine: row.hasMezzanine,
    parkingType: row.parkingType,
    roomCondition: row.roomCondition,
    amenities: toBooleanRecord(row.amenities),
    furniture: toBooleanRecord(row.furniture),
  };
}

/** Allow-list công khai cho chi tiết mua bán — không bao giờ có hoa hồng/ghi chú nội bộ. */
function toPublicSaleDetails(
  row: NonNullable<ListingCompleteRow['saleDetails']>,
): PublicSaleDetailsDto {
  return {
    landAreaM2: toNumberOrNull(row.landAreaM2),
    floorAreaM2: toNumberOrNull(row.floorAreaM2),
    frontageM: toNumberOrNull(row.frontageM),
    alleyWidthM: toNumberOrNull(row.alleyWidthM),
    direction: row.direction,
    legalStatus: row.legalStatus,
    planningStatus: row.planningStatus,
    floors: row.floors,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    handoverStatus: row.handoverStatus,
    coBrokerage: row.coBrokerage,
    transferFeeBearer: row.transferFeeBearer,
    remainingLeaseMonths: row.remainingLeaseMonths,
    includesEquipment: row.includesEquipment,
    includesInventory: row.includesInventory,
    pricePerM2: toNumberOrNull(row.pricePerM2),
  };
}

@Injectable()
export class ListingsService {
  constructor(
    @Inject(ListingsRepository) private readonly repository: ListingsRepository,
    @Inject(PropertiesRepository) private readonly propertiesRepository: PropertiesRepository,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(DB) private readonly db: Database,
  ) {}

  private mapToPublicDto(row: ListingCompleteRow): PublicListingDto {
    const l = row.listing;
    return {
      id: l.id,
      code: l.code,
      title: l.title,
      slug: l.slug,
      description: l.description,
      listingType: l.listingType,
      propertyCategory: l.propertyCategory,
      priceAmount: l.priceAmount,
      priceUnit: l.priceUnit,
      depositAmount: l.depositAmount,
      priceNote: l.priceNote,
      areaM2: Number(l.areaM2),
      bedrooms: l.bedrooms,
      bathrooms: l.bathrooms,
      publicAddress: l.publicAddress,
      publicLocation: { lat: row.publicLat, lng: row.publicLng },
      publicRadiusM: l.publicRadiusM,
      province: {
        id: l.provinceId,
        code: row.provinceCode,
        name: row.provinceName,
        slug: row.provinceSlug,
      },
      district: {
        id: l.districtId,
        code: row.districtCode,
        name: row.districtName,
        slug: row.districtSlug,
      },
      ward: row.wardCode
        ? {
            id: l.wardId,
            code: row.wardCode,
            name: row.wardName ?? '',
            slug: row.wardSlug ?? '',
          }
        : null,
      landmark: row.landmarkSlug
        ? {
            id: row.landmarkId ?? '',
            name: row.landmarkName ?? '',
            slug: row.landmarkSlug,
            distanceM: row.landmarkDistanceM ?? null,
          }
        : null,
      rentalDetails: row.rentalDetails ? toPublicRentalDetails(row.rentalDetails) : null,
      saleDetails: row.saleDetails ? toPublicSaleDetails(row.saleDetails) : null,
      units: row.units ?? [],
      mediaAssets: row.mediaAssets?.map((m) => ({
        id: m.id,
        url: m.cdnUrl,
        thumbUrl: m.thumbUrl,
        role: m.role,
        mimeType: m.mimeType,
        sortOrder: m.sortOrder,
      })) ?? null,
      coverImageUrl: row.coverImageUrl ?? null,
      isFeatured: l.isFeatured,
      publishedAt: l.publishedAt ? l.publishedAt.toISOString() : null,
      verifiedAt: l.verifiedAt ? l.verifiedAt.toISOString() : null,
      expiresAt: l.expiresAt ? l.expiresAt.toISOString() : null,
      viewCount: l.viewCount,
    };
  }

  private mapToInternalDto(row: ListingCompleteRow): InternalListingDto {
    const pub = this.mapToPublicDto(row);
    const l = row.listing;
    return {
      ...pub,
      status: l.status,
      propertyId: l.propertyId,
      unitId: l.unitId,
      rejectionReasonCode: l.rejectionReasonCode,
      rejectionNote: l.rejectionNote,
      archivedReason: l.archivedReason,
      version: l.version,
      createdAt: l.createdAt.toISOString(),
      updatedAt: l.updatedAt.toISOString(),
      createdByUserId: l.createdBy,
    };
  }

  async create(
    actor: RequestUser,
    input: CreateListingInput,
    context: RequestContext,
  ): Promise<InternalListingDto> {
    const prop = await this.propertiesRepository.findById(input.propertyId);
    if (!prop) throw DomainErrors.notFound('property');
    assertProvinceScope(actor, prop.provinceId);

    // BR-03: Tối đa 1 tin RENT/unit đang hoạt động
    if (input.listingType === 'RENT' && input.unitId) {
      const hasActive = await this.repository.hasActiveRentListingForUnit(input.unitId);
      if (hasActive) {
        throw DomainErrors.duplicateListingActive();
      }
    }

    const seq = await this.repository.nextSequence();
    const year = new Date().getFullYear();
    const code = `LS-${year}-${String(seq).padStart(6, '0')}`;

    const created = await this.repository.create({
      code,
      propertyId: input.propertyId,
      unitId: input.unitId ?? null,
      listingType: input.listingType,
      propertyCategory: input.propertyCategory,
      title: input.title,
      slug: input.slug,
      description: input.description,
      priceAmount: input.priceAmount ?? null,
      priceUnit: input.priceUnit,
      depositAmount: input.depositAmount ?? null,
      priceNote: input.priceNote ?? null,
      areaM2: String(input.areaM2),
      bedrooms: input.bedrooms ?? null,
      bathrooms: input.bathrooms ?? null,
      provinceId: prop.provinceId,
      districtId: prop.districtId,
      wardId: prop.wardId,
      publicAddress: prop.publicAddress,
      publicLng: prop.publicLng,
      publicLat: prop.publicLat,
      publicRadiusM: prop.publicRadiusM,
      createdBy: actor.id,
      rentalDetails: input.rentalDetails
        ? {
            electricityPrice: input.rentalDetails.electricityPrice ?? null,
            electricityBillingMode: input.rentalDetails.electricityBillingMode,
            waterPrice: input.rentalDetails.waterPrice ?? null,
            waterBillingMode: input.rentalDetails.waterBillingMode,
            waterPricePerPerson: input.rentalDetails.waterPricePerPerson ?? null,
            internetFee: input.rentalDetails.internetFee,
            parkingFee: input.rentalDetails.parkingFee,
            serviceFee: input.rentalDetails.serviceFee,
            garbageFee: input.rentalDetails.garbageFee,
            depositMonths:
              input.rentalDetails.depositMonths != null
                ? String(input.rentalDetails.depositMonths)
                : null,
            minLeaseMonths: input.rentalDetails.minLeaseMonths,
            maxOccupants: input.rentalDetails.maxOccupants,
            curfewTime: input.rentalDetails.curfewTime ?? null,
            allowForeigners: input.rentalDetails.allowForeigners,
            allowPets: input.rentalDetails.allowPets,
            allowCooking: input.rentalDetails.allowCooking,
            allowBusinessRegistration: input.rentalDetails.allowBusinessRegistration,
            hasPrivateWc: input.rentalDetails.hasPrivateWc,
            hasBalcony: input.rentalDetails.hasBalcony,
            hasWindow: input.rentalDetails.hasWindow,
            hasMezzanine: input.rentalDetails.hasMezzanine,
            parkingType: input.rentalDetails.parkingType,
            roomCondition: input.rentalDetails.roomCondition,
            amenities: input.rentalDetails.amenities,
            furniture: input.rentalDetails.furniture,
            note: input.rentalDetails.note ?? null,
          }
        : undefined,
      saleDetails: input.saleDetails
        ? {
            landAreaM2:
              input.saleDetails.landAreaM2 != null ? String(input.saleDetails.landAreaM2) : null,
            floorAreaM2:
              input.saleDetails.floorAreaM2 != null ? String(input.saleDetails.floorAreaM2) : null,
            frontageM:
              input.saleDetails.frontageM != null ? String(input.saleDetails.frontageM) : null,
            alleyWidthM:
              input.saleDetails.alleyWidthM != null ? String(input.saleDetails.alleyWidthM) : null,
            direction: input.saleDetails.direction,
            legalStatus: input.saleDetails.legalStatus,
            planningStatus: input.saleDetails.planningStatus,
            floors: input.saleDetails.floors ?? null,
            bedrooms: input.saleDetails.bedrooms ?? null,
            bathrooms: input.saleDetails.bathrooms ?? null,
            handoverStatus: input.saleDetails.handoverStatus,
            commissionType: input.saleDetails.commission?.type ?? null,
            commissionValue:
              input.saleDetails.commission?.value != null
                ? String(input.saleDetails.commission.value)
                : null,
            commissionMonths: null,
            coBrokerage: input.saleDetails.coBrokerage,
            transferFeeBearer: input.saleDetails.transferFeeBearer,
            remainingLeaseMonths: input.saleDetails.remainingLeaseMonths ?? null,
            includesEquipment: input.saleDetails.includesEquipment,
            includesInventory: input.saleDetails.includesInventory,
            pricePerM2: input.saleDetails.pricePerM2 ?? null,
            note: input.saleDetails.note ?? null,
          }
        : undefined,
    });

    await this.auditService.record(this.db, {
      actorId: actor.id,
      actorRole: actor.roles[0] ?? 'SUPPLY_COLLECTOR',
      action: 'LISTING_CREATED',
      resourceType: 'LISTING',
      resourceId: created.id,
      ip: context.ip,
      userAgent: context.userAgent,
      requestId: context.requestId,
      after: { code: created.code, title: created.title, status: created.status },
    });

    const full = await this.repository.findById(created.id);
    if (!full) throw DomainErrors.notFound('listing');
    return this.mapToInternalDto(full);
  }

  async getInternalById(actor: RequestUser, id: string): Promise<InternalListingDto> {
    const full = await this.repository.findById(id);
    if (!full) throw DomainErrors.notFound('listing');
    assertProvinceScope(actor, full.listing.provinceId);
    return this.mapToInternalDto(full);
  }

  async listInternal(
    actor: RequestUser,
    query: InternalListingListQuery,
  ): Promise<{ rows: InternalListingDto[]; total: number }> {
    const firstScope = actor.provinceScopes[0];
    if (query.provinceId) {
      assertProvinceScope(actor, query.provinceId);
    } else if (firstScope) {
      query.provinceId = firstScope;
    }

    const { rows, total } = await this.repository.listInternal(query);
    return {
      rows: rows.map((r) => this.mapToInternalDto(r)),
      total,
    };
  }

  async submit(actor: RequestUser, id: string, context: RequestContext): Promise<InternalListingDto> {
    const full = await this.repository.findById(id);
    if (!full) throw DomainErrors.notFound('listing');
    assertProvinceScope(actor, full.listing.provinceId);

    if (full.listing.status !== 'DRAFT') {
      throw DomainErrors.invalidListingStatusTransition(full.listing.status, 'PENDING_REVIEW');
    }

    // Collector chỉ được submit tin của mình trừ khi là admin
    if (
      !actor.roles.includes('ADMIN') &&
      !actor.roles.includes('SUPER_ADMIN') &&
      full.listing.createdBy !== actor.id
    ) {
      throw DomainErrors.forbidden('LISTING_SUBMIT_FORBIDDEN', 'Bạn chỉ được gửi duyệt tin của mình.');
    }

    const updated = await this.repository.updateStatus(id, 'PENDING_REVIEW');
    if (!updated) throw DomainErrors.notFound('listing');

    await this.auditService.record(this.propertiesRepository['db'], {
      actorId: actor.id,
      actorRole: actor.roles[0] ?? 'SUPPLY_COLLECTOR',
      action: 'LISTING_SUBMITTED',
      resourceType: 'LISTING',
      resourceId: id,
      ip: context.ip,
      userAgent: context.userAgent,
      requestId: context.requestId,
      before: { status: 'DRAFT' },
      after: { status: 'PENDING_REVIEW' },
    });

    const refreshed = await this.repository.findById(id);
    return this.mapToInternalDto(refreshed!);
  }

  // --- Public Endpoints ---
  async listPublic(filter: ListingFilterInput): Promise<{ rows: PublicListingDto[]; total: number }> {
    const { rows, total } = await this.repository.listPublic(filter);
    return {
      rows: rows.map((r) => this.mapToPublicDto(r)),
      total,
    };
  }

  async getPublicBySlug(slug: string): Promise<PublicListingDto> {
    const full = await this.repository.findBySlug(slug);
    if (!full) throw DomainErrors.notFound('listing');

    // Tăng lượt xem
    await this.repository.incrementViewCount(full.listing.id);

    // Lấy thêm units đang trống của property
    const units = await this.propertiesRepository.findUnitsByPropertyId(full.listing.propertyId);
    const dto = this.mapToPublicDto(full);
    dto.units = units
      .filter((u) => u.status === 'AVAILABLE')
      .map((u) => ({
        id: u.id,
        code: u.code,
        name: u.name,
        areaM2: Number(u.areaM2),
        standardRentPrice: u.standardRentPrice,
        availableRoomCount: u.availableRoomCount,
        furnishedLevel: u.furnishedLevel,
        amenities: (u.amenities as Record<string, boolean>) ?? {},
      }));

    return dto;
  }
}
