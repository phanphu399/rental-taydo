import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { ApiResponse, PaginationMeta } from '@rental-taydo/shared-types';
import type { FastifyRequest } from 'fastify';

import { CurrentUser, Permissions } from '../common/decorators/access.decorators.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { requestContext } from '../common/security/access-token-resolver.js';
import type { RequestUser } from '../common/security/request-user.js';
import {
  createPropertySchema,
  createUnitSchema,
  parseBody,
  propertyDuplicateCheckSchema,
  propertyListQuerySchema,
  updatePropertySchema,
  updateUnitSchema,
} from './properties.schemas.js';
import { PropertiesService } from './properties.service.js';
import type {
  DuplicatePropertyMatch,
  PropertyDto,
  PropertyUnitDto,
} from './properties.types.js';

function assertUuid(value: string, name = 'property'): string {
  if (!/^[0-9a-fA-F-]{36}$/.test(value)) throw DomainErrors.notFound(name);
  return value;
}

@Controller('internal/properties')
export class PropertiesController {
  constructor(@Inject(PropertiesService) private readonly propertiesService: PropertiesService) {}

  @Get()
  @Permissions('property:read:internal')
  async list(
    @CurrentUser() actor: RequestUser,
    @Query() query: unknown,
  ): Promise<ApiResponse<PropertyDto[], PaginationMeta>> {
    const filters = parseBody(propertyListQuerySchema, query);
    const { rows, total } = await this.propertiesService.list(actor, filters);
    return {
      data: rows,
      meta: {
        total,
        totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
        page: filters.page,
        pageSize: filters.pageSize,
      },
    };
  }

  @Get(':id')
  @Permissions('property:read:internal')
  async getById(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
  ): Promise<ApiResponse<PropertyDto, null>> {
    const data = await this.propertiesService.getById(actor, assertUuid(id));
    return { data, meta: null };
  }

  @Post()
  @Permissions('property:create')
  async create(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<PropertyDto, null>> {
    const input = parseBody(createPropertySchema, body);
    const data = await this.propertiesService.create(actor, input, requestContext(request));
    return { data, meta: null };
  }

  @Patch(':id')
  @Permissions('property:update:own')
  async update(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<PropertyDto, null>> {
    const input = parseBody(updatePropertySchema, body);
    const data = await this.propertiesService.update(
      actor,
      assertUuid(id),
      input,
      requestContext(request),
    );
    return { data, meta: null };
  }

  @Delete(':id')
  @Permissions('property:update:any')
  async delete(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<{ success: true }, null>> {
    await this.propertiesService.delete(actor, assertUuid(id), requestContext(request));
    return { data: { success: true }, meta: null };
  }

  @Post('check-duplicate')
  @Permissions('property:create')
  async checkDuplicate(
    @Body() body: unknown,
  ): Promise<ApiResponse<DuplicatePropertyMatch[], null>> {
    const input = parseBody(propertyDuplicateCheckSchema, body);
    const data = await this.propertiesService.checkDuplicates(input);
    return { data, meta: null };
  }

  // --- Units endpoints ---
  @Post(':id/units')
  @Permissions('property:create')
  async createUnit(
    @CurrentUser() actor: RequestUser,
    @Param('id') propertyId: string,
    @Body() body: unknown,
  ): Promise<ApiResponse<PropertyUnitDto, null>> {
    const bodyObj = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
    const input = parseBody(createUnitSchema, { ...bodyObj, propertyId: assertUuid(propertyId) });
    const data = await this.propertiesService.createUnit(actor, input);
    return { data, meta: null };
  }

  @Patch(':propertyId/units/:unitId')
  @Permissions('property:update:own')
  async updateUnit(
    @CurrentUser() actor: RequestUser,
    @Param('propertyId') _propertyId: string,
    @Param('unitId') unitId: string,
    @Body() body: unknown,
  ): Promise<ApiResponse<PropertyUnitDto, null>> {
    const input = parseBody(updateUnitSchema, body);
    const data = await this.propertiesService.updateUnit(actor, assertUuid(unitId, 'unit'), input);
    return { data, meta: null };
  }

  @Delete(':propertyId/units/:unitId')
  @Permissions('property:update:own')
  async deleteUnit(
    @CurrentUser() actor: RequestUser,
    @Param('propertyId') _propertyId: string,
    @Param('unitId') unitId: string,
  ): Promise<ApiResponse<{ success: true }, null>> {
    await this.propertiesService.deleteUnit(actor, assertUuid(unitId, 'unit'));
    return { data: { success: true }, meta: null };
  }
}
