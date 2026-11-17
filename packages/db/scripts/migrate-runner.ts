/**
 * Logic áp dụng migration dùng lại được (CLI `migrate` và `reset`).
 * Không có tác dụng phụ khi import.
 */
import {
  assertChecksumsStable,
  createScriptClient,
  databaseUrl,
  ensureMigrationsTable,
  listAppliedMigrations,
  listMigrations,
  readMigration,
} from './shared.js';

export interface MigrationRunResult {
  readonly applied: number;
  readonly skipped: number;
}

export async function runMigrations(
  log: (message: string) => void = (message) => process.stdout.write(`${message}\n`),
): Promise<MigrationRunResult> {
  const client = createScriptClient(databaseUrl());

  try {
    await ensureMigrationsTable(client);

    const files = await listMigrations();
    const applied = await listAppliedMigrations(client);
    assertChecksumsStable(files, applied);

    const appliedNames = new Set(applied.map((row) => row.name));
    const pending = files.filter((file) => !appliedNames.has(file.name));

    if (pending.length === 0) {
      log(`Không có migration mới. Đã áp dụng ${applied.length} migration.`);
      return { applied: 0, skipped: applied.length };
    }

    log(`Áp dụng ${pending.length} migration...`);

    for (const file of pending) {
      const startedAt = Date.now();
      const content = await readMigration(file.name);

      await client.begin(async (tx) => {
        await tx.unsafe(content);
        await tx`
          INSERT INTO schema_migrations (name, checksum, execution_ms)
          VALUES (${file.name}, ${file.checksum}, ${Date.now() - startedAt})
        `;
      });

      log(`  ✔ ${file.name} (${Date.now() - startedAt} ms)`);
    }

    log(`Xong. Tổng số migration đã áp dụng: ${files.length}.`);
    return { applied: pending.length, skipped: applied.length };
  } finally {
    await client.end({ timeout: 5 });
  }
}
