import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { ApiResponse, PaginationMeta, RoleCode } from '@rental-taydo/shared-types';
import type { FastifyRequest } from 'fastify';

import { CurrentUser, Permissions, RequireStepUp } from '../common/decorators/access.decorators.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { requestContext } from '../common/security/access-token-resolver.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';

import {
  ASSIGNABLE_ROLE_CODES,
  assignRoleSchema,
  createUserSchema,
  parseBody,
  parseListQuery,
  provinceScopesSchema,
  updateUserSchema,
} from './users.schemas.js';
import { UsersService } from './users.service.js';
import type { UserDto } from './users.types.js';

function context(request: FastifyRequest): RequestContext {
  return requestContext(request);
}

function assertUuid(value: string): string {
  if (!/^[0-9a-fA-F-]{36}$/.test(value)) throw DomainErrors.notFound('user');
  return value;
}

@Controller('internal/users')
export class UsersController {
  constructor(@Inject(UsersService) private readonly usersService: UsersService) {}

  @Get()
  @Permissions('user:read')
  async list(
    @Query() query: unknown,
  ): Promise<ApiResponse<UserDto[], PaginationMeta>> {
    const filters = parseListQuery(query);
    const { rows, total } = await this.usersService.list(filters);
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
  @Permissions('user:read')
  async getById(@Param('id') id: string): Promise<ApiResponse<UserDto, null>> {
    return { data: await this.usersService.getById(assertUuid(id)), meta: null };
  }

  @Post()
  @Permissions('user:create')
  async create(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<UserDto, null>> {
    const parsed = parseBody(createUserSchema, body);
    return {
      data: await this.usersService.createUser(
        actor,
        {
          email: parsed.email,
          fullName: parsed.fullName,
          password: parsed.password,
          roleCode: parsed.roleCode ?? 'SUPPLY_COLLECTOR',
          provinceIds: parsed.provinceIds ?? [],
        },
        context(request),
      ),
      meta: null,
    };
  }

  @Patch(':id')
  @Permissions('user:update')
  async update(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<UserDto, null>> {
    const parsed = parseBody(updateUserSchema, body);
    const patch: { fullName?: string; avatarUrl?: string | null } = {
      ...(parsed.fullName !== undefined ? { fullName: parsed.fullName } : {}),
      ...(parsed.avatarUrl !== undefined ? { avatarUrl: parsed.avatarUrl } : {}),
    };
    return {
      data: await this.usersService.updateUser(actor, assertUuid(id), patch, context(request)),
      meta: null,
    };
  }

  @Post(':id/roles')
  @HttpCode(200)
  @Permissions('role:assign')
  @RequireStepUp()
  async assignRole(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<UserDto, null>> {
    const input = parseBody(assignRoleSchema, body);
    return {
      data: await this.usersService.assignRole(
        actor,
        assertUuid(id),
        input.roleCode,
        context(request),
      ),
      meta: null,
    };
  }

  @Delete(':id/roles/:roleCode')
  @Permissions('role:assign')
  @RequireStepUp()
  async revokeRole(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Param('roleCode') roleCode: string,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<UserDto, null>> {
    if (!(ASSIGNABLE_ROLE_CODES as readonly string[]).includes(roleCode)) {
      throw DomainErrors.invalidRole();
    }
    return {
      data: await this.usersService.revokeRole(
        actor,
        assertUuid(id),
        roleCode as RoleCode,
        context(request),
      ),
      meta: null,
    };
  }

  @Put(':id/province-scopes')
  @Permissions('role:assign')
  @RequireStepUp()
  async replaceScopes(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<UserDto, null>> {
    const input = parseBody(provinceScopesSchema, body);
    return {
      data: await this.usersService.replaceScopes(
        actor,
        assertUuid(id),
        input.provinceIds,
        context(request),
      ),
      meta: null,
    };
  }

  @Post(':id/deactivate')
  @HttpCode(200)
  @Permissions('user:deactivate')
  @RequireStepUp()
  async deactivate(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<UserDto, null>> {
    const justification =
      typeof body === 'object' && body !== null && 'reason' in body
        ? (body as { reason?: unknown }).reason
        : undefined;
    const reason =
      typeof justification === 'string' && justification.trim().length >= 10
        ? justification.trim()
        : null;
    return {
      data: await this.usersService.deactivate(
        actor,
        assertUuid(id),
        reason,
        context(request),
      ),
      meta: null,
    };
  }

  @Post(':id/reactivate')
  @HttpCode(200)
  @Permissions('user:update')
  async reactivate(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<UserDto, null>> {
    return {
      data: await this.usersService.reactivate(actor, assertUuid(id), context(request)),
      meta: null,
    };
  }

  @Post(':id/sessions/revoke')
  @HttpCode(200)
  @Permissions('user:update')
  async revokeSessions(
    @CurrentUser() actor: RequestUser,
    @Param('id') id: string,
    @Req() request: FastifyRequest,
  ): Promise<ApiResponse<{ revoked: number }, null>> {
    return {
      data: await this.usersService.revokeSessions(actor, assertUuid(id), context(request)),
      meta: null,
    };
  }
}
