import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { ApiResponse } from '@rental-taydo/shared-types';
import type { FastifyRequest } from 'fastify';

import { CurrentUser, Permissions, Public, Roles } from '../common/decorators/access.decorators.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { requestContext } from '../common/security/access-token-resolver.js';
import type { RequestUser } from '../common/security/request-user.js';

import {
  createLandmarkSchema,
  parseAdminLandmarkQuery,
  parseBody,
  parseLandmarkQuery,
  updateLandmarkSchema,
} from './geo.schemas.js';
import { GeoService } from './geo.service.js';
import type {
  DistrictDto,
  LandmarkCreateInput,
  LandmarkDto,
  LandmarkUpdateInput,
  ProvinceDto,
  WardDto,
} from './geo.types.js';

@Public()
@Controller('public/locations')
export class PublicLocationsController {
  constructor(@Inject(GeoService) private readonly geoService: GeoService) {}

  @Get('provinces')
  async listProvinces(): Promise<ApiResponse<ProvinceDto[], null>> {
    return { data: await this.geoService.listProvinces(), meta: null };
  }

  @Get('provinces/:code/districts')
  async listDistricts(
    @Param('code') code: string,
  ): Promise<ApiResponse<DistrictDto[], null>> {
    return { data: await this.geoService.listDistricts(code), meta: null };
  }

  @Get('districts/:code/wards')
  async listWards(@Param('code') code: string): Promise<ApiResponse<WardDto[], null>> {
    return { data: await this.geoService.listWards(code), meta: null };
  }
}

@Public()
@Controller('public/landmarks')
export class PublicLandmarksController {
  constructor(@Inject(GeoService) private readonly geoService: GeoService) {}

  @Get()
  async list(@Query() query: unknown): Promise<ApiResponse<LandmarkDto[], null>> {
    const filters = parseLandmarkQuery(query);
    return { data: await this.geoService.listLandmarks(filters), meta: null };
  }

  @Get(':slug')
  async detail(
    @Param('slug') slug: string,
    @Query() query: unknown,
  ): Promise<ApiResponse<LandmarkDto, null>> {
    const province =
      typeof query === 'object' && query !== null && 'province' in query
        ? (query as { province?: unknown }).province
        : undefined;
    if (province !== undefined && typeof province !== 'string') {
      throw DomainErrors.validation('VALIDATION_ERROR', 'Tham số province không hợp lệ.');
    }
    return { data: await this.geoService.getLandmarkBySlug(slug, province), meta: null };
  }
}

@Controller('internal/landmarks')
@Roles('ADMIN', 'SUPER_ADMIN')
@Permissions('system:config')
export class AdminLandmarksController {
  constructor(@Inject(GeoService) private readonly geoService: GeoService) {}

  @Get()
  async list(@Query() query: unknown): Promise<ApiResponse<LandmarkDto[], null>> {
    return { data: await this.geoService.listLandmarks(parseAdminLandmarkQuery(query)), meta: null };
  }

  @Get(':id')
  async detail(@Param('id') id: string): Promise<ApiResponse<LandmarkDto, null>> {
    return { data: await this.geoService.getLandmarkById(id), meta: null };
  }

  @Post()
  async create(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<LandmarkDto, null>> {
    const parsed = parseBody(createLandmarkSchema, body);
    const input: LandmarkCreateInput = {
      provinceId: parsed.provinceId,
      districtId: parsed.districtId,
      wardId: parsed.wardId ?? null,
      name: parsed.name,
      slug: parsed.slug ?? null,
      category: parsed.category,
      aliases: parsed.aliases ?? [],
      lng: parsed.lng,
      lat: parsed.lat,
      address: parsed.address ?? null,
      description: parsed.description ?? null,
      isFeatured: parsed.isFeatured ?? false,
      sortOrder: parsed.sortOrder ?? 0,
    };
    return {
      data: await this.geoService.createLandmark(actor, input, requestContext(request)),
      meta: null,
    };
  }

  @Patch(':id')
  async update(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<LandmarkDto, null>> {
    const parsed = parseBody(updateLandmarkSchema, body);
    const input: LandmarkUpdateInput = {
      ...(parsed.name !== undefined ? { name: parsed.name } : {}),
      ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
      ...(parsed.category !== undefined ? { category: parsed.category } : {}),
      ...(parsed.aliases !== undefined ? { aliases: parsed.aliases } : {}),
      ...(parsed.lng !== undefined ? { lng: parsed.lng } : {}),
      ...(parsed.lat !== undefined ? { lat: parsed.lat } : {}),
      ...(parsed.address !== undefined ? { address: parsed.address } : {}),
      ...(parsed.description !== undefined ? { description: parsed.description } : {}),
      ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
      ...(parsed.sortOrder !== undefined ? { sortOrder: parsed.sortOrder } : {}),
    };
    return {
      data: await this.geoService.updateLandmark(actor, id, input, requestContext(request)),
      meta: null,
    };
  }

  @Post(':id/hide')
  @HttpCode(200)
  async hide(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<LandmarkDto, null>> {
    return {
      data: await this.geoService.setLandmarkActive(
        actor,
        id,
        false,
        requestContext(request),
      ),
      meta: null,
    };
  }

  @Post(':id/show')
  @HttpCode(200)
  async show(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<LandmarkDto, null>> {
    return {
      data: await this.geoService.setLandmarkActive(actor, id, true, requestContext(request)),
      meta: null,
    };
  }
}
