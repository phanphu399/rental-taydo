import { Inject, Injectable } from '@nestjs/common';
import { auditLogs, type AuditLogRow } from '@rental-taydo/db';
import { and, desc, eq, gte, lte, sql, type SQL } from 'drizzle-orm';

import { DB, type DbExecutor } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import type { Database } from '@rental-taydo/db';

import type { AuditChainReport, AuditEntry, AuditListFilters } from './audit.types.js';

export interface AuditLogDto {
  readonly id: string;
  readonly actorId: string | null;
  readonly actorRole: string | null;
  readonly action: string;
  readonly resourceType: string;
  readonly resourceId: string | null;
  readonly targetUserId: string | null;
  readonly reason: string | null;
  readonly ip: string | null;
  readonly userAgent: string | null;
  readonly requestId: string | null;
  readonly before: Record<string, unknown> | null;
  readonly after: Record<string, unknown> | null;
  readonly prevHash: string | null;
  readonly entryHash: string;
  readonly createdAt: string;
}

@Injectable()
export class AuditRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  /**
   * Ghi audit trong CÙNG transaction với nghiệp vụ.
   * KHÔNG truyền `prev_hash`/`entry_hash`: trigger `compute_audit_entry_hash` tính và gắn.
   * Lỗi ghi => ném `AUDIT_WRITE_FAILED` để transaction rollback (Luật 5 tinh thần).
   */
  async insert(executor: DbExecutor, entry: AuditEntry): Promise<void> {
    const before = entry.before === undefined || entry.before === null ? null : JSON.stringify(entry.before);
    const after = entry.after === undefined || entry.after === null ? null : JSON.stringify(entry.after);
    try {
      await executor.execute(sql`
        INSERT INTO audit_logs (
          actor_id, actor_role, action, resource_type, resource_id, target_user_id,
          reason, ip, user_agent, request_id, before, after
        ) VALUES (
          ${entry.actorId ?? null}::uuid,
          ${entry.actorRole ?? null},
          ${entry.action},
          ${entry.resourceType},
          ${entry.resourceId ?? null}::uuid,
          ${entry.targetUserId ?? null}::uuid,
          ${entry.reason ?? null},
          ${entry.ip ?? null}::inet,
          ${entry.userAgent ?? null},
          ${entry.requestId ?? null},
          ${before}::jsonb,
          ${after}::jsonb
        )
      `);
    } catch {
      throw DomainErrors.auditWriteFailed();
    }
  }

  async list(filters: AuditListFilters): Promise<{ rows: AuditLogDto[]; total: number }> {
    const conditions: SQL[] = [];
    if (filters.action !== undefined) conditions.push(eq(auditLogs.action, filters.action));
    if (filters.actorId !== undefined) conditions.push(eq(auditLogs.actorId, filters.actorId));
    if (filters.resourceType !== undefined) {
      conditions.push(eq(auditLogs.resourceType, filters.resourceType));
    }
    if (filters.resourceId !== undefined) {
      conditions.push(eq(auditLogs.resourceId, filters.resourceId));
    }
    if (filters.from !== undefined) conditions.push(gte(auditLogs.createdAt, filters.from));
    if (filters.to !== undefined) conditions.push(lte(auditLogs.createdAt, filters.to));

    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (filters.page - 1) * filters.pageSize;

    const [rows, totals] = await Promise.all([
      this.db
        .select()
        .from(auditLogs)
        .where(where)
        .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
        .limit(filters.pageSize)
        .offset(offset),
      this.db
        .select({ total: sql<number>`count(*)::int` })
        .from(auditLogs)
        .where(where),
    ]);

    return { rows: rows.map(toDto), total: totals[0]?.total ?? 0 };
  }

  /** Kiểm tra cả liên kết `prev_hash` và giá trị băm tính lại từ payload của trigger. */
  async verifyChain(): Promise<AuditChainReport> {
    const links = await this.db.execute<{ total: number; broken_links: number }>(sql`
      WITH ordered AS (
        SELECT
          prev_hash,
          entry_hash,
          lag(entry_hash) OVER (ORDER BY created_at, id) AS previous_entry,
          row_number() OVER (ORDER BY created_at, id) AS rn
        FROM audit_logs
      )
      SELECT
        count(*)::int AS total,
        count(*) FILTER (
          WHERE (rn = 1 AND prev_hash IS DISTINCT FROM repeat('0', 64))
             OR (rn > 1 AND prev_hash IS DISTINCT FROM previous_entry)
        )::int AS broken_links
      FROM ordered
    `);
    const hashes = await this.db.execute<{ broken_hashes: number }>(sql`
      SELECT count(*)::int AS broken_hashes
      FROM (
        SELECT
          entry_hash,
          encode(digest(
            prev_hash || '|' || action::text || '|' ||
            COALESCE(actor_id::text, '') || '|' || resource_type || '|' ||
            COALESCE(resource_id::text, '') || '|' || COALESCE(reason, '') || '|' ||
            created_at::text,
            'sha256'
          ), 'hex') AS expected
        FROM audit_logs
      ) AS recomputed
      WHERE entry_hash <> expected
    `);

    const linkRow = links[0];
    const hashRow = hashes[0];
    const total = linkRow?.total ?? 0;
    const brokenLinks = linkRow?.broken_links ?? 0;
    const brokenHashes = hashRow?.broken_hashes ?? 0;

    return {
      total,
      valid: total > 0 && brokenLinks === 0 && brokenHashes === 0,
      brokenLinks,
      brokenHashes,
      checkedAt: new Date().toISOString(),
    };
  }
}

function toDto(row: AuditLogRow): AuditLogDto {
  return {
    id: row.id,
    actorId: row.actorId,
    actorRole: row.actorRole,
    action: row.action,
    resourceType: row.resourceType,
    resourceId: row.resourceId,
    targetUserId: row.targetUserId,
    reason: row.reason,
    ip: row.ip,
    userAgent: row.userAgent,
    requestId: row.requestId,
    before: toRecord(row.before),
    after: toRecord(row.after),
    prevHash: row.prevHash,
    entryHash: row.entryHash,
    createdAt: row.createdAt.toISOString(),
  };
}

function toRecord(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}
