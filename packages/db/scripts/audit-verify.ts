/**
 * CLI kiểm chứng chuỗi hash `audit_logs` (docs/03 mục 11).
 *
 * Dùng:
 *   pnpm audit:verify
 *   pnpm audit:verify -- --report-only   # chỉ in, không đổi mã thoát
 *
 * Thoát mã 1 khi phát hiện liên kết bị đứt hoặc `entry_hash` không khớp payload,
 * để cron/CI chặn được hành vi sửa/xóa nhật ký kiểm toán.
 */
import { createScriptClient, databaseUrl, loadEnv } from './shared.js';
import { AUDIT_CHAIN_VIOLATIONS_SQL } from './audit-chain.js';

async function main(): Promise<void> {
  const reportOnly = process.argv.includes('--report-only');
  loadEnv();

  const sql = createScriptClient(databaseUrl());
  let violations = 0;
  try {
    const rows = await sql.unsafe<{ violations: number }[]>(AUDIT_CHAIN_VIOLATIONS_SQL);
    violations = rows[0]?.violations ?? 0;
  } finally {
    await sql.end({ timeout: 5 });
  }

  if (violations === 0) {
    console.info('✔ audit_logs: chuỗi hash liền mạch và khớp nội dung.');
    return;
  }

  const message = `audit_logs: ${violations} bản ghi vi phạm toàn vẹn chuỗi hash.`;
  if (reportOnly) {
    console.warn(`✘ ${message} (chế độ --report-only: không đổi mã thoát)`);
    return;
  }
  throw new Error(message);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Kiểm chứng audit thất bại: ${message}`);
  process.exitCode = 1;
});
