import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req } from '@nestjs/common';
import type { ApiResponse } from '@rental-taydo/shared-types';
import type { FastifyRequest } from 'fastify';
import { Public } from '../common/decorators/access.decorators.js';
import { parseBody, publicLeadCreateSchema, publicLeadLookupSchema } from './leads.schemas.js';
import { LeadsService } from './leads.service.js';
import type { PublicLeadLookupResponseDto, PublicLeadResponseDto } from './leads.types.js';

@Controller('public/leads')
export class PublicLeadsController {
  constructor(@Inject(LeadsService) private readonly leadsService: LeadsService) {}

  @Post()
  @Public()
  @HttpCode(HttpStatus.OK)
  async create(
    @Body() body: unknown,
    @Req() req: FastifyRequest,
  ): Promise<ApiResponse<PublicLeadResponseDto, null>> {
    const input = parseBody(publicLeadCreateSchema, body);
    const context = {
      ip: req.ip,
      userAgent: (req.headers['user-agent'] as string) ?? undefined,
      requestId: req.id,
    };

    const data = await this.leadsService.createPublicLead(input, context);
    return { data, meta: null };
  }

  @Post('lookup')
  @Public()
  @HttpCode(HttpStatus.OK)
  async lookup(
    @Body() body: unknown,
  ): Promise<ApiResponse<PublicLeadLookupResponseDto, null>> {
    const input = parseBody(publicLeadLookupSchema, body);
    const data = await this.leadsService.lookupPublicLead(input);
    return { data, meta: null };
  }
}
