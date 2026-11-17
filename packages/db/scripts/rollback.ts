/**
 * Hoàn tác migration theo thứ tự ngược.
 *
 *   pnpm --filter @rental-taydo/db rollback          # hoàn tác 1 bước
 *   pnpm --filter @rental-taydo/db rollback -- 3     # hoàn tác 3 bước
 *   pnpm --filter @rental-taydo/db rollback -- --all # hoàn tác tất cả
 */
import {
  assertChecksumsStable,
  createScriptClient,
  databaseUrl,
  ensureMigrationsTable,
  listAppliedMigrations,
  listMigrations,
  loadEnv,
  readRollback,
} from './shared.js';

async function main(): Promise<void> {
  loadEnv();
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const countArg = args.find((arg) => /^\d+$/.test(arg));
  const steps = countArg === undefined ? 1 : Number.parseInt(countArg, 10);

  if (!all && (!Number.isInteger(steps) || steps < 1)) {
    throw new Error('Số bước rollback phải là số nguyên dương');
  }

  const client = createScriptClient(databaseUrl());

  try {
    await ensureMigrationsTable(client);

    const files = await listMigrations();
    const applied = await listAppliedMigrations(client);
    assertChecksumsStable(files, applied);

    if (applied.length === 0) {
      process.stdout.write('Không có migration nào để hoàn tác.\n');
      return;
    }

    const targets = all ? applied.slice() : applied.slice(-steps);

    if (targets.length === 0) {
      process.stdout.write('Không có migration nào để hoàn tác.\n');
      return;
    }

    process.stdout.write(`Hoàn tác ${targets.length} migration...\n`);

    for (const target of targets.slice().reverse()) {
      const content = await readRollback(target.name);
      await client.begin(async (tx) => {
        await tx.unsafe(content);
        await tx`DELETE FROM schema_migrations WHERE name = ${target.name}`;
      });
      process.stdout.write(`  ✔ đã gỡ ${target.name}\n`);
    }

    process.stdout.write('Xong.\n');
  } finally {
    await client.end({ timeout: 5 });
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Rollback thất bại: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
