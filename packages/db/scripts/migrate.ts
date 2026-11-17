/**
 * Áp dụng toàn bộ migration còn thiếu, tuần tự, mỗi migration trong một transaction.
 *
 * Chạy: pnpm --filter @rental-taydo/db migrate
 */
import { loadEnv } from './shared.js';
import { runMigrations } from './migrate-runner.js';

async function main(): Promise<void> {
  loadEnv();
  await runMigrations();
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Migration thất bại: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
