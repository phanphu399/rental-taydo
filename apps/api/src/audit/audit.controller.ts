import { Controller, Get, Inject, Post, Query } from '@nestjs/common';
import type { PaginationMeta } from '@rental-taydo/shared-types';

import { Permissions, Roles } from '../common/decorators/access.decorators.js';
import type { AuditChainReport } from './audit.types.js';
import { AuditService } from './audit.service.js';
import type { AuditLogDto } from './audit.repository.js';
import { parseAuditListQuery } from './dto/audit-list.dto.js';

interface AuditListResponse {
  readonly data: AuditLogDto[];
  readonly meta: PaginationMeta;
}

interface AuditVerifyResponse {
  readonly data: AuditChainReport;
  readonly meta: null;
}

async function listAuditLogs(service: AuditService, query: unknown): Promise<AuditListResponse> {
  const filters = parseAuditListQuery(query);
  const { rows, total } = await service.list(filters);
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

/** Đường dẫn theo yêu cầu vận hành: `/api/v1/admin/audit-logs`. */
@Controller('admin/audit-logs')
@Roles('ADMIN', 'SUPER_ADMIN')
@Permissions('audit:read')
export class AuditController {
  constructor(@Inject(AuditService) private readonly auditService: AuditService) {}

  @Get()
  async list(@Query() query: unknown): Promise<AuditListResponse> {
    return listAuditLogs(this.auditService, query);
  }

  @Post('verify-chain')
  async verifyChain(): Promise<AuditVerifyResponse> {
    return { data: await this.auditService.verifyChain(), meta: null };
  }
}

/** Alias tương thích hợp đồng đã ghi trong docs/03 mục 17.5 (`/internal/audit/logs`). */
@Controller('internal/audit/logs')
@Roles('ADMIN', 'SUPER_ADMIN')
@Permissions('audit:read')
export class AuditAliasController {
  constructor(@Inject(AuditService) private readonly auditService: AuditService) {}

  @Get()
  async list(@Query() query: unknown): Promise<AuditListResponse> {
    return listAuditLogs(this.auditService, query);
  }

  @Post('verify-chain')
  async verifyChain(): Promise<AuditVerifyResponse> {
    return { data: await this.auditService.verifyChain(), meta: null };
  }
}
