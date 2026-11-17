/**
 * Kiểm tra toàn vẹn dữ liệu theo docs/03 mục 14.3.
 *
 * Bảy query dưới đây là "đèn báo" cho cron hằng ngày:
 * mỗi query trả về số bản ghi vi phạm, khác 0 nghĩa là dữ liệu đã trôi khỏi
 * quy tắc nghiệp vụ. Script thoát mã 1 khi có vi phạm để CI/cron bắt được.
 *
 * Cách dùng:
 *   pnpm --filter @rental-taydo/db verify
 *   pnpm --filter @rental-taydo/db verify -- --report-only   # chỉ in, không fail
 */
import type postgres from 'postgres';

import { createScriptClient, databaseUrl, loadEnv } from './shared.js';

interface IntegrityCheck {
  readonly id: string;
  readonly description: string;
  /** Trả về số bản ghi vi phạm (0 = đạt). */
  readonly query: (sql: postgres.Sql<Record<string, never>>) => Promise<number>;
}

const checks: readonly IntegrityCheck[] = [
  {
    id: 'V-01',
    description: 'public_location phải cách exact_location trong khoảng [100 m, 200 m]',
    query: async (sql) => {
      const rows = await sql<{ violations: number }[]>`
        SELECT count(*)::int AS violations
        FROM properties
        WHERE exact_location IS NOT NULL
          AND public_location IS NOT NULL
          AND ST_Distance(exact_location, public_location) NOT BETWEEN 100 AND 200
      `;
      return rows[0]?.violations ?? 0;
    },
  },
  {
    id: 'V-02',
    description: 'Listing PUBLISHED phải có verified_at và expires_at',
    query: async (sql) => {
      const rows = await sql<{ violations: number }[]>`
        SELECT count(*)::int AS violations
        FROM listings
        WHERE status = 'PUBLISHED'
          AND (verified_at IS NULL OR expires_at IS NULL)
      `;
      return rows[0]?.violations ?? 0;
    },
  },
  {
    id: 'V-03',
    description: 'property_units không được vượt sức chứa',
    query: async (sql) => {
      const rows = await sql<{ violations: number }[]>`
        SELECT count(*)::int AS violations
        FROM property_units
        WHERE available_room_count > total_room_count
      `;
      return rows[0]?.violations ?? 0;
    },
  },
  {
    id: 'V-04',
    description: 'Lead đã claim phải có claimed_by và claim_expires_at',
    query: async (sql) => {
      const rows = await sql<{ violations: number }[]>`
        SELECT count(*)::int AS violations
        FROM leads
        WHERE status IN ('CLAIMED', 'CONTACTED', 'VIEWING_SCHEDULED')
          AND (claimed_by IS NULL OR claim_expires_at IS NULL)
      `;
      return rows[0]?.violations ?? 0;
    },
  },
  {
    id: 'V-05',
    description: 'Media công khai ở trạng thái READY phải có watermark',
    query: async (sql) => {
      const rows = await sql<{ violations: number }[]>`
        SELECT count(*)::int AS violations
        FROM media_assets
        WHERE bucket = 'PUBLIC'
          AND status = 'READY'
          AND watermark_applied = false
      `;
      return rows[0]?.violations ?? 0;
    },
  },
  {
    id: 'V-06',
    description: 'Media riêng tư phải nằm trong bucket PRIVATE',
    query: async (sql) => {
      const rows = await sql<{ violations: number }[]>`
        SELECT count(*)::int AS violations
        FROM media_assets
        WHERE is_private = true
          AND bucket <> 'PRIVATE'
      `;
      return rows[0]?.violations ?? 0;
    },
  },
  {
    id: 'V-07',
    description: 'Chuỗi hash audit_logs phải liên tục và khớp nội dung',
    query: async (sql) => {
      // `prev_hash` phải bằng `entry_hash` của bản ghi ngay trước (theo thứ tự
      // created_at, id) và `entry_hash` phải bằng SHA-256 của payload đã dùng
      // trong trigger `compute_audit_entry_hash()`.
      const rows = await sql<{ violations: number }[]>`
        WITH ordered AS (
          SELECT
            id,
            prev_hash,
            entry_hash,
            lag(entry_hash) OVER (ORDER BY created_at ASC, id ASC) AS expected_prev,
            encode(
              digest(
                prev_hash || '|' ||
                action::text || '|' ||
                COALESCE(actor_id::text, '') || '|' ||
                resource_type || '|' ||
                COALESCE(resource_id::text, '') || '|' ||
                COALESCE(reason, '') || '|' ||
                created_at::text,
                'sha256'
              ),
              'hex'
            ) AS expected_hash
          FROM audit_logs
        )
        SELECT count(*)::int AS violations
        FROM ordered
        WHERE prev_hash <> COALESCE(expected_prev, repeat('0', 64))
          OR entry_hash <> expected_hash
      `;
      return rows[0]?.violations ?? 0;
    },
  },
];

async function main(): Promise<void> {
  const reportOnly = process.argv.includes('--report-only');
  loadEnv();

  const sql = createScriptClient(databaseUrl());
  let failed = 0;

  try {
    console.info('Kiểm tra toàn vẹn dữ liệu (docs/03 mục 14.3)');
    for (const check of checks) {
      const violations = await check.query(sql);
      if (violations > 0) failed += 1;
      const mark = violations === 0 ? '✔' : check.id === 'V-07' ? '✘ P1' : '✘ P2';
      console.info(`  ${mark} ${check.id} — ${check.description}: ${violations} vi phạm`);
    }
  } finally {
    await sql.end({ timeout: 5 });
  }

  if (failed > 0) {
    const message = `${failed}/${checks.length} kiểm tra toàn vẹn thất bại.`;
    if (reportOnly) {
      console.warn(`${message} (chế độ --report-only: không đổi mã thoát)`);
      return;
    }
    throw new Error(message);
  }

  console.info(`Đạt ${checks.length}/${checks.length} kiểm tra toàn vẹn.`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Kiểm tra toàn vẹn thất bại: ${message}`);
  process.exitCode = 1;
});
