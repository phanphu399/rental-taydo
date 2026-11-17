import { Inject, Injectable } from '@nestjs/common';

import type { DbExecutor } from '../common/database.module.js';

import { AuditRepository, type AuditLogDto } from './audit.repository.js';
import type { AuditChainReport, AuditEntry, AuditListFilters } from './audit.types.js';

@Injectable()
export class AuditService {
  constructor(@Inject(AuditRepository) private readonly repository: AuditRepository) {}

  /** Bắt buộc gọi bên trong transaction của nghiệp vụ (docs/02 mục 4.5). */
  async record(executor: DbExecutor, entry: AuditEntry): Promise<void> {
    await this.repository.insert(executor, entry);
  }

  async list(filters: AuditListFilters): Promise<{ rows: AuditLogDto[]; total: number }> {
    return this.repository.list(filters);
  }

  async verifyChain(): Promise<AuditChainReport> {
    return this.repository.verifyChain();
  }
}
