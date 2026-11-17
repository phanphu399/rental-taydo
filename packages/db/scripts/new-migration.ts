/**
 * Tạo khung migration mới (chưa tự sinh DDL — migration viết tay theo AGENTS.md mục 6.4).
 *
 *   pnpm --filter @rental-taydo/db generate add_lead_reports
 */
import { access, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { listMigrations, migrationsDir, rollbackDir } from './shared.js';

const SLUG_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;

async function main(): Promise<void> {
  const slug = process.argv.slice(2).find((arg) => !arg.startsWith('-'));
  if (slug === undefined || slug.length === 0) {
    throw new Error('Cần tên migration: pnpm --filter @rental-taydo/db generate <ten_migration>');
  }
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(`Tên migration chỉ gồm chữ thường, số và dấu gạch dưới. Nhận: "${slug}"`);
  }

  const files = await listMigrations();
  const last = files.at(-1);
  const lastNumber = last === undefined ? 0 : Number.parseInt(last.name.slice(0, 4), 10);
  const nextNumber = String(lastNumber + 1).padStart(4, '0');
  const name = `${nextNumber}_${slug}`;

  const upPath = join(migrationsDir, `${name}.sql`);
  const downPath = join(rollbackDir, `${name}.down.sql`);

  await assertAbsent(upPath);
  await assertAbsent(downPath);

  await writeFile(
    upPath,
    `-- =====================================================================\n` +
      `-- ${name}\n` +
      `-- Mô tả: <điền mục đích và bảng bị ảnh hưởng>\n` +
      `-- =====================================================================\n\n`,
    'utf8',
  );

  await writeFile(
    downPath,
    `-- Rollback ${name}\n-- Phải hoàn tác chính xác những gì migration nâng cấp đã tạo.\n`,
    'utf8',
  );

  process.stdout.write(`Đã tạo:\n  ${upPath}\n  ${downPath}\n`);
}

async function assertAbsent(path: string): Promise<void> {
  try {
    await access(path);
    throw new Error(`Tệp đã tồn tại, không ghi đè: ${path}`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Tệp đã tồn tại')) throw error;
    // ENOENT — đúng như mong đợi.
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
