import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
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
  createListingSchema,
  internalListingListQuerySchema,
  parseBody,
  reverifyListingSchema,
} from './listings.schemas.js';
import { ListingsService } from './listings.service.js';
import { ListingsTtlService, type TtlScanResult } from './listings-ttl.service.js';
import type { InternalListingDto } from './listings.types.js';

function assertUuid(value: string): string {
  if (!/^[0-9a-fA-F-]{36}$/.test(value)) throw DomainErrors.notFound('listing');
  return value;
}

@Controller('internal/listings')
export class ListingsController {
  constructor(
    @Inject(ListingsService) private readonly listingsService: ListingsService,
    @Inject(ListingsTtlService) private readonly ttlService: ListingsTtlService,
  ) {}

  @Get()
  @Permissions('listing:read:internal')
  async list(
    @CurrentUser() actor: RequestUser,
    @Query() query: unknown,
  ): Promise<ApiResponse<InternalListingDto[], PaginationMeta>> {
    const filters = parseBody(internalListingListQuerySchema, query);
    const { rows, total } = await this.listingsService.listInternal(actor, filters);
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
  @Permissions('listing:read:internal')
  async getById(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
  ): Promise<ApiResponse<InternalListingDto, null>> {
    const data = await this.listingsService.getInternalById(actor, assertUuid(id));
    return { data, meta: null };
  }

  @Post()
  @Permissions('listing:create')
  async create(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<InternalListingDto, null>> {
    const input = parseBody(createListingSchema, body);
    const data = await this.listingsService.create(actor, input, requestContext(request));
    return { data, meta: null };
  }

  @Post(':id/submit')
  @Permissions('listing:submit')
  async submit(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<InternalListingDto, null>> {
    const data = await this.listingsService.submit(actor, assertUuid(id), requestContext(request));
    return { data, meta: null };
  }

  @Post(':id/reverify')
  @Permissions('listing:approve')
  async reverify(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<InternalListingDto, null>> {
    const input = parseBody(reverifyListingSchema, body);
    const data = await this.ttlService.reverify(
      actor,
      assertUuid(id),
      input,
      requestContext(request),
    );
    return { data, meta: null };
  }

  @Post('scan-ttl')
  @Permissions('listing:approve')
  async scanTtl(
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<TtlScanResult, null>> {
    const data = await this.ttlService.scanTtl(requestContext(request));
    return { data, meta: null };
  }
}
