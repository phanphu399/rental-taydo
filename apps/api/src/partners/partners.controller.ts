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
  checkDuplicatePartnerSchema,
  createPartnerSchema,
  parseBody,
  partnerListQuerySchema,
  updatePartnerSchema,
} from './partners.schemas.js';
import { PartnersService } from './partners.service.js';
import type { PartnerDto } from './partners.types.js';

function assertUuid(value: string): string {
  if (!/^[0-9a-fA-F-]{36}$/.test(value)) throw DomainErrors.notFound('partner');
  return value;
}

@Controller('internal/partners')
export class PartnersController {
  constructor(@Inject(PartnersService) private readonly partnersService: PartnersService) {}

  @Get()
  @Permissions('partner:read:masked')
  async list(
    @CurrentUser() actor: RequestUser,
    @Query() query: unknown,
  ): Promise<ApiResponse<PartnerDto[], PaginationMeta>> {
    const filters = parseBody(partnerListQuerySchema, query);
    const { rows, total } = await this.partnersService.list(actor, {
      page: filters.page,
      pageSize: filters.pageSize,
      provinceId: filters.provinceId,
      type: filters.type,
      search: filters.search,
    });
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
  @Permissions('partner:read:masked')
  async getById(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
  ): Promise<ApiResponse<PartnerDto, null>> {
    const data = await this.partnersService.getById(actor, assertUuid(id));
    return { data, meta: null };
  }

  @Post()
  @Permissions('partner:create')
  async create(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<PartnerDto, null>> {
    const input = parseBody(createPartnerSchema, body);
    const data = await this.partnersService.create(actor, input, requestContext(request));
    return { data, meta: null };
  }

  @Patch(':id')
  @Permissions('partner:update')
  async update(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<PartnerDto, null>> {
    const input = parseBody(updatePartnerSchema, body);
    const data = await this.partnersService.update(
      actor,
      assertUuid(id),
      input,
      requestContext(request),
    );
    return { data, meta: null };
  }

  @Delete(':id')
  @Permissions('partner:delete')
  async delete(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<{ success: true }, null>> {
    await this.partnersService.delete(actor, assertUuid(id), requestContext(request));
    return { data: { success: true }, meta: null };
  }

  @Post('check-duplicate')
  @Permissions('partner:read:masked')
  async checkDuplicate(
    @Body() body: unknown,
  ): Promise<ApiResponse<{ isDuplicate: boolean; partner: { id: string; code: string; displayName: string } | null }, null>> {
    const input = parseBody(checkDuplicatePartnerSchema, body);
    const data = await this.partnersService.checkDuplicate(input.phone);
    return { data, meta: null };
  }
}
