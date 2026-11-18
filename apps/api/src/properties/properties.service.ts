import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  obfuscateLocation,
  type Database,
  type PropertyUnitRow,
} from '@rental-taydo/db';
import type { CreatePropertyInput, CreateUnitInput } from '@rental-taydo/validation';
import { AuditService } from '../audit/audit.service.js';
import { DB } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { assertProvinceScope } from '../common/security/province-scope.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { getApiEnv } from '../config/env.js';
import { PropertiesRepository, type PropertyWithCoords } from './properties.repository.js';
import type {
  PropertyDuplicateCheckInput,
  UpdatePropertyInput,
  UpdateUnitInput,
} from './properties.schemas.js';
import type {
  DuplicatePropertyMatch,
  PropertyDto,
  PropertyFilter,
  PropertyUnitDto,
} from './properties.types.js';

export function maskAddress(exactAddress: string): string {
  // 1. Bỏ tiền tố số nhà/số hẻm ở đầu cho cả địa chỉ có dấu và không dấu.
  //    Ví dụ: "123/4B Đường 3/2" -> "Đường 3/2"; "So 100/22 Duong Mau Than" -> "Duong Mau Than".
  const withoutHouseNumber = exactAddress.replace(
    /^\s*(?:s[ốo]|nh[àa]\s+s[ốo]|h[ẻe]m|ng[õo]|ki[ệe]t)\s*[\dA-Za-z/.,\-\s]*?(?=(?:đường|duong|phố|pho|đ\.|ấp|ap|khu|kdc|quốc lộ|quoc lo|tỉnh lộ|tinh lo|hẻm|hem|ngõ|ngo)\b)/iu,
    '',
  );

  // 2. Bỏ cụm số nhà đứng ngay trước tên đường khi không có tiền tố.
  //    Ví dụ: "100/22 Duong Mau Than" -> "Duong Mau Than".
  const withoutLeadingNumbers = withoutHouseNumber.replace(
    /^\s*\d+[0-9A-Za-z/.,\-\s]*?(?=(?:đường|duong|phố|pho|đ\.|ấp|ap|khu|kdc|quốc lộ|quoc lo|tỉnh lộ|tinh lo|hẻm|hem|ngõ|ngo)\b)/iu,
    '',
  );

  const cleaned = withoutLeadingNumbers.trim();

  if (cleaned.length >= 5) {
    return cleaned;
  }
  // Fallback: thay số cụ thể bằng "***"
  return exactAddress.replace(/\d+/g, '***');
}

@Injectable()
export class PropertiesService {
  constructor(
    @Inject(PropertiesRepository) private readonly repository: PropertiesRepository,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(DB) private readonly db: Database,
  ) {}

  private mapUnitToDto(unit: PropertyUnitRow): PropertyUnitDto {
    return {
      id: unit.id,
      propertyId: unit.propertyId,
      code: unit.code,
      name: unit.name,
      unitCategory: unit.unitCategory,
      floor: unit.floor,
      areaM2: Number(unit.areaM2),
      ceilingHeightM: unit.ceilingHeightM ? Number(unit.ceilingHeightM) : null,
      maxOccupants: unit.maxOccupants,
      standardRentPrice: unit.standardRentPrice,
      depositAmount: unit.depositAmount,
      depositMonths: unit.depositMonths ? Number(unit.depositMonths) : null,
      electricityBillingMode: unit.electricityBillingMode,
      electricityPricePerKwh: unit.electricityPricePerKwh,
      waterBillingMode: unit.waterBillingMode,
      waterPricePerM3: unit.waterPricePerM3,
      waterPricePerPerson: unit.waterPricePerPerson,
      internetFee: unit.internetFee,
      parkingFee: unit.parkingFee,
      serviceFee: unit.serviceFee,
      garbageFee: unit.garbageFee,
      furnishedLevel: unit.furnishedLevel,
      amenities: (unit.amenities as Record<string, boolean>) ?? {},
      totalRoomCount: unit.totalRoomCount,
      availableRoomCount: unit.availableRoomCount,
      status: unit.status,
      sortOrder: unit.sortOrder,
      createdAt: unit.createdAt.toISOString(),
      updatedAt: unit.updatedAt.toISOString(),
    };
  }

  private mapPropertyToDto(prop: PropertyWithCoords, units?: PropertyUnitRow[]): PropertyDto {
    return {
      id: prop.id,
      code: prop.code,
      partnerId: prop.partnerId,
      partnerName: prop.partnerName ?? undefined,
      provinceId: prop.provinceId,
      districtId: prop.districtId,
      wardId: prop.wardId,
      propertyCategory: prop.propertyCategory,
      name: prop.name,
      exactAddress: prop.exactAddress,
      publicAddress: prop.publicAddress,
      exactLocation: { lat: prop.exactLat, lng: prop.exactLng },
      publicLocation: { lat: prop.publicLat, lng: prop.publicLng },
      publicRadiusM: prop.publicRadiusM,
      landmarkId: prop.landmarkId,
      totalUnits: prop.totalUnits,
      totalFloors: prop.totalFloors,
      yearBuilt: prop.yearBuilt,
      frontageM: prop.frontageM ? Number(prop.frontageM) : null,
      alleyWidthM: prop.alleyWidthM ? Number(prop.alleyWidthM) : null,
      commissionType: prop.commissionType,
      commissionValue: prop.commissionValue ? Number(prop.commissionValue) : null,
      commissionMinAmount: prop.commissionMinAmount,
      descriptionInternal: prop.descriptionInternal,
      status: prop.status,
      units: units ? units.map((u) => this.mapUnitToDto(u)) : undefined,
      createdBy: prop.createdBy,
      createdAt: prop.createdAt.toISOString(),
      updatedAt: prop.updatedAt.toISOString(),
    };
  }

  async create(
    actor: RequestUser,
    input: CreatePropertyInput,
    context: RequestContext,
  ): Promise<PropertyDto> {
    assertProvinceScope(actor, input.provinceId);

    // Kiểm tra trùng 50m PostGIS
    const duplicates = await this.repository.checkDuplicates(
      input.exactLocation.lng,
      input.exactLocation.lat,
      50,
      input.propertyCategory,
      input.partnerId,
    );

    const strongDuplicate = duplicates.find((d) => d.confidence === 'STRONG');
    if (strongDuplicate) {
      throw DomainErrors.duplicateProperty({
        duplicatePropertyId: strongDuplicate.id,
        duplicateCode: strongDuplicate.code,
        distanceMeters: strongDuplicate.distanceMeters,
      });
    }

    const env = getApiEnv();
    const tempId = randomUUID();
    const publicAddress = maskAddress(input.exactAddress);

    // Tính tọa độ lệch tất định [100m, 200m]
    const obfuscated = obfuscateLocation({
      propertyId: tempId,
      exactLng: input.exactLocation.lng,
      exactLat: input.exactLocation.lat,
      salt: env.OBFUSCATION_SALT,
    });

    const seq = await this.repository.nextPropertySequence();
    const year = new Date().getFullYear();
    const code = `PR-${year}-${String(seq).padStart(6, '0')}`;

    const created = await this.db.transaction(async (tx) => {
      const prop = await this.repository.create({
        code,
        partnerId: input.partnerId,
        provinceId: input.provinceId,
        districtId: input.districtId,
        wardId: input.wardId,
        propertyCategory: input.propertyCategory,
        name: input.name,
        exactAddress: input.exactAddress,
        publicAddress,
        exactLng: input.exactLocation.lng,
        exactLat: input.exactLocation.lat,
        publicLng: obfuscated.publicLng,
        publicLat: obfuscated.publicLat,
        publicRadiusM: obfuscated.radiusM,
        landmarkId: input.landmarkId ?? null,
        totalUnits: input.totalUnits ?? 1,
        totalFloors: input.totalFloors ?? null,
        yearBuilt: input.yearBuilt ?? null,
        frontageM: input.frontageM ? String(input.frontageM) : null,
        alleyWidthM: input.alleyWidthM ? String(input.alleyWidthM) : null,
        commissionType: input.commission?.type ?? null,
        commissionValue: input.commission?.value ? String(input.commission.value) : null,
        commissionMinAmount: input.commission?.minAmount ?? null,
        descriptionInternal: input.descriptionInternal ?? null,
        createdBy: actor.id,
      });

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'SUPPLY_COLLECTOR',
        action: 'PROPERTY_CREATED',
        resourceType: 'PROPERTY',
        resourceId: prop.id,
        ip: context.ip,
        userAgent: context.userAgent,
        requestId: context.requestId,
        after: {
          code: prop.code,
          name: prop.name,
          category: prop.propertyCategory,
        },
      });

      return prop;
    });

    return this.mapPropertyToDto(created);
  }

  async getById(actor: RequestUser, id: string): Promise<PropertyDto> {
    const prop = await this.repository.findById(id);
    if (!prop) throw DomainErrors.notFound('property');
    assertProvinceScope(actor, prop.provinceId);
    const units = await this.repository.findUnitsByPropertyId(id);
    return this.mapPropertyToDto(prop, units);
  }

  async list(
    actor: RequestUser,
    filter: PropertyFilter,
  ): Promise<{ rows: PropertyDto[]; total: number }> {
    if (filter.provinceId) {
      assertProvinceScope(actor, filter.provinceId);
    } else if (actor.provinceScopes.length > 0) {
      filter.provinceId = actor.provinceScopes[0];
    }

    const { rows, total } = await this.repository.list(filter);
    return {
      rows: rows.map((r) => this.mapPropertyToDto(r)),
      total,
    };
  }

  async checkDuplicates(input: PropertyDuplicateCheckInput): Promise<DuplicatePropertyMatch[]> {
    return this.repository.checkDuplicates(
      input.exactLocation.lng,
      input.exactLocation.lat,
      input.radiusM ?? 50,
      input.propertyCategory,
      input.partnerId,
    );
  }

  async update(
    actor: RequestUser,
    id: string,
    input: UpdatePropertyInput,
    context: RequestContext,
  ): Promise<PropertyDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw DomainErrors.notFound('property');
    assertProvinceScope(actor, existing.provinceId);

    if (
      !actor.roles.includes('ADMIN') &&
      !actor.roles.includes('SUPER_ADMIN') &&
      existing.createdBy !== actor.id
    ) {
      throw DomainErrors.forbidden('PROPERTY_UPDATE_FORBIDDEN', 'Bạn chỉ được sửa tài sản do mình tạo.');
    }

    const updateData: Record<string, unknown> = {
      updated_by: actor.id,
    };
    if (input.name !== undefined) updateData['name'] = input.name;
    if (input.exactAddress !== undefined) {
      updateData['exact_address'] = input.exactAddress;
      updateData['public_address'] = maskAddress(input.exactAddress);
    }
    if (input.totalUnits !== undefined) updateData['total_units'] = input.totalUnits;
    if (input.totalFloors !== undefined) updateData['total_floors'] = input.totalFloors;
    if (input.yearBuilt !== undefined) updateData['year_built'] = input.yearBuilt;
    if (input.frontageM !== undefined) updateData['frontage_m'] = input.frontageM != null ? String(input.frontageM) : null;
    if (input.alleyWidthM !== undefined) updateData['alley_width_m'] = input.alleyWidthM != null ? String(input.alleyWidthM) : null;
    if (input.descriptionInternal !== undefined) updateData['description_internal'] = input.descriptionInternal;
    if (input.landmarkId !== undefined) updateData['landmark_id'] = input.landmarkId;

    const updated = await this.db.transaction(async (tx) => {
      const prop = await this.repository.update(id, updateData);
      if (!prop) throw DomainErrors.notFound('property');

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'ADMIN',
        action: 'PROPERTY_UPDATED',
        resourceType: 'PROPERTY',
        resourceId: id,
        ip: context.ip,
        userAgent: context.userAgent,
        requestId: context.requestId,
      });

      return prop;
    });

    const units = await this.repository.findUnitsByPropertyId(id);
    return this.mapPropertyToDto(updated, units);
  }

  async delete(actor: RequestUser, id: string, context: RequestContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) throw DomainErrors.notFound('property');
    assertProvinceScope(actor, existing.provinceId);

    await this.db.transaction(async (tx) => {
      const ok = await this.repository.softDelete(id);
      if (!ok) throw DomainErrors.notFound('property');

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'ADMIN',
        action: 'PROPERTY_UPDATED',
        resourceType: 'PROPERTY',
        resourceId: id,
        reason: 'Xóa mềm tài sản',
        ip: context.ip,
        userAgent: context.userAgent,
        requestId: context.requestId,
      });
    });
  }

  // --- Units ---
  async createUnit(actor: RequestUser, input: CreateUnitInput): Promise<PropertyUnitDto> {
    const prop = await this.repository.findById(input.propertyId);
    if (!prop) throw DomainErrors.notFound('property');
    assertProvinceScope(actor, prop.provinceId);

    const unit = await this.repository.createUnit({
      propertyId: input.propertyId,
      code: input.code,
      name: input.name,
      unitCategory: input.unitCategory,
      floor: input.floor ?? null,
      areaM2: String(input.areaM2),
      maxOccupants: input.maxOccupants,
      standardRentPrice: input.standardRentPrice ?? null,
      depositAmount: input.depositAmount ?? null,
      electricityBillingMode: input.electricityBillingMode,
      electricityPricePerKwh: input.electricityPricePerKwh ?? null,
      waterBillingMode: input.waterBillingMode,
      waterPricePerM3: input.waterPricePerM3 ?? null,
      waterPricePerPerson: input.waterPricePerPerson ?? null,
      internetFee: input.internetFee,
      parkingFee: input.parkingFee,
      serviceFee: input.serviceFee,
      garbageFee: input.garbageFee,
      furnishedLevel: input.furnishedLevel,
      amenities: input.amenities,
      totalRoomCount: input.totalRoomCount,
      availableRoomCount: input.availableRoomCount,
      status: input.status,
    });

    return this.mapUnitToDto(unit);
  }

  async updateUnit(actor: RequestUser, unitId: string, input: UpdateUnitInput): Promise<PropertyUnitDto> {
    const unit = await this.repository.findUnitById(unitId);
    if (!unit) throw DomainErrors.notFound('property unit');
    const prop = await this.repository.findById(unit.propertyId);
    if (prop) assertProvinceScope(actor, prop.provinceId);

    const updateData: Record<string, unknown> = {};
    if (input.name !== undefined) updateData['name'] = input.name;
    if (input.unitCategory !== undefined) updateData['unitCategory'] = input.unitCategory;
    if (input.areaM2 !== undefined) updateData['areaM2'] = String(input.areaM2);
    if (input.standardRentPrice !== undefined) updateData['standardRentPrice'] = input.standardRentPrice;
    if (input.totalRoomCount !== undefined) updateData['totalRoomCount'] = input.totalRoomCount;
    if (input.availableRoomCount !== undefined) updateData['availableRoomCount'] = input.availableRoomCount;
    if (input.status !== undefined) updateData['status'] = input.status;
    if (input.amenities !== undefined) updateData['amenities'] = input.amenities;

    const updated = await this.repository.updateUnit(unitId, updateData);
    if (!updated) throw DomainErrors.notFound('property unit');
    return this.mapUnitToDto(updated);
  }

  async deleteUnit(actor: RequestUser, unitId: string): Promise<void> {
    const unit = await this.repository.findUnitById(unitId);
    if (!unit) throw DomainErrors.notFound('property unit');
    const prop = await this.repository.findById(unit.propertyId);
    if (prop) assertProvinceScope(actor, prop.provinceId);

    await this.repository.softDeleteUnit(unitId);
  }
}
