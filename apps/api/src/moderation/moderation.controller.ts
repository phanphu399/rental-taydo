import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import type { ApiResponse } from '@rental-taydo/shared-types';
import type { FastifyRequest } from 'fastify';

import { CurrentUser, Permissions } from '../common/decorators/access.decorators.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { requestContext } from '../common/security/access-token-resolver.js';
import type { RequestUser } from '../common/security/request-user.js';
import {
  moderationDecisionSchema,
  parseBody,
} from './moderation.schemas.js';
import { ModerationService } from './moderation.service.js';
import type { ModerationLogDto } from './moderation.types.js';

function assertUuid(value: string): string {
  if (!/^[0-9a-fA-F-]{36}$/.test(value)) throw DomainErrors.notFound('listing');
  return value;
}

@Controller('internal/moderation')
export class ModerationController {
  constructor(@Inject(ModerationService) private readonly moderationService: ModerationService) {}

  @Post(':listingId/decision')
  @Permissions('listing:approve')
  async decide(
    @CurrentUser() actor: RequestUser,
    @Param('listingId') listingId: string,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<{ success: true }, null>> {
    const decision = parseBody(moderationDecisionSchema, body);
    const validId = assertUuid(listingId);
    const ctx = requestContext(request);

    switch (decision.action) {
      case 'APPROVE':
        await this.moderationService.approve(
          actor,
          validId,
          decision.secondApproverId,
          decision.note,
          ctx,
        );
        break;
      case 'REJECT':
        await this.moderationService.reject(
          actor,
          validId,
          decision.reasonCode,
          decision.note,
          ctx,
        );
        break;
      case 'REQUEST_CHANGES':
        await this.moderationService.requestChanges(actor, validId, decision.note, ctx);
        break;
      case 'UNPUBLISH':
        await this.moderationService.unpublish(
          actor,
          validId,
          decision.reasonCode,
          decision.note,
          ctx,
        );
        break;
    }

    return { data: { success: true }, meta: null };
  }

  @Get(':listingId/logs')
  @Permissions('moderation:audit:read')
  async getLogs(
    @Param('listingId') listingId: string,
  ): Promise<ApiResponse<ModerationLogDto[], null>> {
    const data = await this.moderationService.getLogs(assertUuid(listingId));
    return { data, meta: null };
  }
}
