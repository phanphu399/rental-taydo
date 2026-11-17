import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { ApiResponse } from '@rental-taydo/shared-types';
import {
  completeMediaSchema,
  presignMediaSchema,
  privateUrlSchema,
} from '@rental-taydo/validation';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';

import { CurrentUser, Permissions } from '../common/decorators/access.decorators.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { requestContext } from '../common/security/access-token-resolver.js';
import type { RequestUser } from '../common/security/request-user.js';
import { MediaService } from './media.service.js';
import type {
  CompleteResult,
  PresignResult,
  PrivateUrlResult,
} from './media.types.js';

function assertUuid(value: string): string {
  if (!/^[0-9a-fA-F-]{36}$/.test(value)) {
    throw DomainErrors.notFound('media');
  }
  return value;
}

function parsePayload<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  payload: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues;
    const first = issues[0];
    const path = first ? first.path.join('.') : 'payload';
    const message = first ? first.message : 'Dữ liệu không hợp lệ';
    throw DomainErrors.validation('VALIDATION_ERROR', `${path}: ${message}`, { issues });
  }
  return result.data;
}

@Controller('internal/media')
export class MediaController {
  constructor(@Inject(MediaService) private readonly mediaService: MediaService) {}

  @Post('presign')
  @Permissions('media:upload')
  async presign(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
  ): Promise<ApiResponse<PresignResult, null>> {
    const input = parsePayload(presignMediaSchema, body);
    const data = await this.mediaService.presign(actor, input);
    return { data, meta: null };
  }

  @Post(':id/complete')
  async complete(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<ApiResponse<CompleteResult, null>> {
    const validId = assertUuid(id);
    const input = parsePayload(completeMediaSchema, body);
    const data = await this.mediaService.complete(actor, validId, input);
    return { data, meta: null };
  }

  @Get(':id/private-url')
  @Permissions('media:private:read')
  async getPrivateUrl(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Query() query: unknown,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<ApiResponse<PrivateUrlResult, null>> {
    const validId = assertUuid(id);
    const input = parsePayload(privateUrlSchema, query);
    reply.header('Cache-Control', 'no-store');
    const data = await this.mediaService.getPrivateUrl(
      actor,
      validId,
      input.reason,
      requestContext(request),
    );
    return { data, meta: null };
  }
}
