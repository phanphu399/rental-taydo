import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import type { ApiResponse, PaginationMeta } from '@rental-taydo/shared-types';

import { Public } from '../common/decorators/access.decorators.js';
import { listingFilterSchema, parseBody } from './listings.schemas.js';
import { ListingsService } from './listings.service.js';
import type { PublicListingDto } from './listings.types.js';

@Controller('public/listings')
export class PublicListingsController {
  constructor(@Inject(ListingsService) private readonly listingsService: ListingsService) {}

  @Get()
  @Public()
  async list(
    @Query() query: unknown,
  ): Promise<ApiResponse<PublicListingDto[], PaginationMeta>> {
    const filters = parseBody(listingFilterSchema, query);
    const { rows, total } = await this.listingsService.listPublic(filters);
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

  @Get(':slug')
  @Public()
  async getBySlug(@Param('slug') slug: string): Promise<ApiResponse<PublicListingDto, null>> {
    const data = await this.listingsService.getPublicBySlug(slug);
    return { data, meta: null };
  }
}
