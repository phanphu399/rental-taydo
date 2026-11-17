import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { ApiResponse, PaginationMeta } from '@rental-taydo/shared-types';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { CurrentUser, Permissions, Roles } from '../common/decorators/access.decorators.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { requestContext } from '../common/security/access-token-resolver.js';
import type { RequestUser } from '../common/security/request-user.js';
import {
  contactRevealSchema,
  leadQuerySchema,
  parseBody,
  updateLeadStatusSchema,
} from './leads.schemas.js';
import { LeadsService } from './leads.service.js';
import type {
  ContactRevealResponseDto,
  InternalLeadDto,
  LeadDetailDto,
} from './leads.types.js';

function assertUuid(value: string): string {
  if (!/^[0-9a-fA-F-]{36}$/.test(value)) {
    throw DomainErrors.notFound('lead');
  }
  return value;
}

@Controller('internal/leads')
@Roles('CONTACT_OPERATOR', 'ADMIN', 'SUPER_ADMIN')
export class LeadsController {
  constructor(@Inject(LeadsService) private readonly leadsService: LeadsService) {}

  @Get()
  @Permissions('lead:read:queue')
  async list(
    @CurrentUser() actor: RequestUser,
    @Query() query: unknown,
  ): Promise<ApiResponse<InternalLeadDto[], PaginationMeta>> {
    const filters = parseBody(leadQuerySchema, query);
    const page = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 20;

    const { rows, total } = await this.leadsService.listInternalLeads(actor, {
      ...filters,
      page,
      pageSize,
    });

    return {
      data: rows,
      meta: {
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
        page,
        pageSize,
      },
    };
  }

  @Get(':id')
  @Permissions('lead:read:queue')
  async getDetail(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
  ): Promise<ApiResponse<LeadDetailDto, null>> {
    const leadId = assertUuid(id);
    const data = await this.leadsService.getLeadDetail(actor, leadId);
    return { data, meta: null };
  }

  @Post(':id/claim')
  @Permissions('lead:claim')
  @HttpCode(HttpStatus.OK)
  async claim(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Req() req: FastifyRequest,
  ): Promise<ApiResponse<InternalLeadDto, null>> {
    const leadId = assertUuid(id);
    const ctx = requestContext(req);
    const data = await this.leadsService.claimLead(actor, leadId, ctx);
    return { data, meta: null };
  }

  @Post(':id/release')
  @Permissions('lead:claim')
  @HttpCode(HttpStatus.OK)
  async release(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Req() req: FastifyRequest,
  ): Promise<ApiResponse<InternalLeadDto, null>> {
    const leadId = assertUuid(id);
    const ctx = requestContext(req);
    const data = await this.leadsService.releaseLead(actor, leadId, ctx);
    return { data, meta: null };
  }

  @Patch(':id/status')
  @Permissions('lead:update:own')
  async updateStatus(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: FastifyRequest,
  ): Promise<ApiResponse<InternalLeadDto, null>> {
    const leadId = assertUuid(id);
    const input = parseBody(updateLeadStatusSchema, body);
    const ctx = requestContext(req);
    const data = await this.leadsService.updateLeadStatus(actor, leadId, input, ctx);
    return { data, meta: null };
  }

  /**
   * Endpoint duy nhất mở khóa số điện thoại (LUẬT 5).
   * Yêu cầu Cache-Control: no-store và audit_logs bắt buộc.
   */
  @Post(':id/contact-reveal')
  @Permissions('lead:contact:reveal')
  @HttpCode(HttpStatus.OK)
  async contactReveal(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) res: FastifyReply,
  ): Promise<ApiResponse<ContactRevealResponseDto, null>> {
    const leadId = assertUuid(id);
    const input = parseBody(contactRevealSchema, body);
    const ctx = requestContext(req);

    // Header bắt buộc theo Luật 5 & BR-18
    res.header('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.header('Pragma', 'no-cache');
    res.header('Expires', '0');

    const data = await this.leadsService.revealContact(actor, leadId, input, ctx);
    return { data, meta: null };
  }
}
