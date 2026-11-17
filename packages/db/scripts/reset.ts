/**
 * Xóa sạch database (theo rollback) rồi chạy lại toàn bộ migration.
 * CHỈ dùng cho dev/test — từ chối chạy ở production.
 *
 *   pnpm --filter @rental-taydo/db reset
 */
import {
  createScriptClient,
  databaseUrl,
  ensureMigrationsTable,
  listAppliedMigrations,
  loadEnv,
  readRollback,
} from './shared.js';
import { runMigrations } from './migrate-runner.js';

async function main(): Promise<void> {
  loadEnv();

  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('Không được reset database ở môi trường production');
  }

  const client = createScriptClient(databaseUrl());

  try {
    await ensureMigrationsTable(client);
    const applied = await listAppliedMigrations(client);

    if (applied.length > 0) {
      process.stdout.write(`Hoàn tác ${applied.length} migration trước khi reset...\n`);
      for (const target of applied.slice().reverse()) {
        const content = await readRollback(target.name);
        await client.begin(async (tx) => {
          await tx.unsafe(content);
          await tx`DELETE FROM schema_migrations WHERE name = ${target.name}`;
        });
        process.stdout.write(`  ✔ đã gỡ ${target.name}\n`);
      }
    }
  } finally {
    await client.end({ timeout: 5 });
  }

  await runMigrations();
  process.stdout.write(
    'Reset hoàn tất. Chạy `pnpm --filter @rental-taydo/db seed` để nạp dữ liệu demo.\n',
  );
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Reset thất bại: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
