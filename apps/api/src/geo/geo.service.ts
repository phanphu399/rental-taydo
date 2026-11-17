import { Inject, Injectable } from '@nestjs/common';
import type { Database } from '@rental-taydo/db';

import { AuditService } from '../audit/audit.service.js';
import { DB } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { assertProvinceScope } from '../common/security/province-scope.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';

import { GeoRepository } from './geo.repository.js';
import type {
  DistrictDto,
  LandmarkCreateInput,
  LandmarkDto,
  LandmarkListFilters,
  LandmarkUpdateInput,
  ProvinceDto,
  WardDto,
} from './geo.types.js';
import { slugify } from './geo.utils.js';

@Injectable()
export class GeoService {
  constructor(
    @Inject(GeoRepository) private readonly repository: GeoRepository,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(DB) private readonly db: Database,
  ) {}

  async listProvinces(): Promise<ProvinceDto[]> {
    return this.repository.listProvinces();
  }

  async listDistricts(province: string): Promise<DistrictDto[]> {
    return this.repository.listDistricts(province);
  }

  async listWards(district: string): Promise<WardDto[]> {
    return this.repository.listWards(district);
  }

  async listLandmarks(filters: LandmarkListFilters): Promise<LandmarkDto[]> {
    return this.repository.listLandmarks(filters);
  }

  async getLandmarkBySlug(slug: string, province?: string): Promise<LandmarkDto> {
    const landmark = await this.repository.findLandmarkBySlug(slug, province);
    if (landmark === null) throw DomainErrors.notFound('landmark');
    return landmark;
  }

  async getLandmarkById(id: string): Promise<LandmarkDto> {
    const landmark = await this.repository.findLandmarkById(id, true);
    if (landmark === null) throw DomainErrors.notFound('landmark');
    return landmark;
  }

  async createLandmark(
    actor: RequestUser,
    input: LandmarkCreateInput,
    meta: RequestContext,
  ): Promise<LandmarkDto> {
    assertProvinceScope(actor, input.provinceId);

    const belongs = await this.repository.districtBelongsToProvince(
      input.districtId,
      input.provinceId,
    );
    if (!belongs) {
      throw DomainErrors.validation(
        'DISTRICT_PROVINCE_MISMATCH',
        'Quận/huyện không thuộc tỉnh/thành đã chọn.',
      );
    }

    const slug = input.slug ?? slugify(input.name);
    if (slug.length === 0) {
      throw DomainErrors.validation('SLUG_REQUIRED', 'Không tạo được slug từ tên điểm mốc.');
    }
    if (await this.repository.landmarkSlugExists(input.provinceId, slug)) {
      throw DomainErrors.conflict('LANDMARK_SLUG_EXISTS', 'Slug đã tồn tại trong tỉnh/thành này.');
    }

    const created = await this.db.transaction(async (tx) => {
      const row = await this.repository.createLandmark(tx, { ...input, slug });
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'CONFIG_CHANGED',
        resourceType: 'CONFIG',
        resourceId: row.id,
        reason: 'Thêm điểm mốc mới',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: null,
        after: { name: input.name, slug, category: input.category },
      });
      return row;
    });

    return this.getLandmarkById(created.id);
  }

  async updateLandmark(
    actor: RequestUser,
    id: string,
    input: LandmarkUpdateInput,
    meta: RequestContext,
  ): Promise<LandmarkDto> {
    const current = await this.getLandmarkById(id);
    assertProvinceScope(actor, current.province.id);

    if (input.slug !== undefined && input.slug !== current.slug) {
      if (await this.repository.landmarkSlugExists(current.province.id, input.slug, id)) {
        throw DomainErrors.conflict('LANDMARK_SLUG_EXISTS', 'Slug đã tồn tại trong tỉnh/thành này.');
      }
    }

    await this.db.transaction(async (tx) => {
      await this.repository.updateLandmark(tx, id, input);
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'CONFIG_CHANGED',
        resourceType: 'CONFIG',
        resourceId: id,
        reason: 'Cập nhật điểm mốc',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { name: current.name, slug: current.slug, category: current.category },
        after: { ...input },
      });
    });

    return this.getLandmarkById(id);
  }

  async setLandmarkActive(
    actor: RequestUser,
    id: string,
    isActive: boolean,
    meta: RequestContext,
  ): Promise<LandmarkDto> {
    const current = await this.getLandmarkById(id);
    assertProvinceScope(actor, current.province.id);
    await this.db.transaction(async (tx) => {
      await this.repository.setLandmarkActive(tx, id, isActive);
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles.join(',') || null,
        action: 'CONFIG_CHANGED',
        resourceType: 'CONFIG',
        resourceId: id,
        reason: isActive ? 'Hiển lại điểm mốc' : 'Ẩn điểm mốc khỏi API công khai',
        ip: meta.ip,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        before: { name: current.name, isActive: current.isActive },
        after: { isActive },
      });
    });
    return this.getLandmarkById(id);
  }
}
