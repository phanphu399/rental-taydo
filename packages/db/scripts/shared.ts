import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config as loadDotenv } from 'dotenv';
import postgres from 'postgres';

const here = dirname(fileURLToPath(import.meta.url));

/** Thư mục gốc của package `@rental-taydo/db`. */
export const packageRoot = join(here, '..');
export const migrationsDir = join(packageRoot, 'migrations');
export const rollbackDir = join(migrationsDir, 'down');
export const repoRoot = join(packageRoot, '..', '..');

/**
 * Thứ tự migration được suy ra từ tên tệp `NNNN_slug.sql`, không dựa vào
 * timestamp hệ điều hành — bảo đảm mọi máy chạy cùng thứ tự.
 */
export interface MigrationFile {
  /** `0003_geo` */
  readonly name: string;
  /** Đường dẫn tuyệt đối. */
  readonly path: string;
  /** SHA-256 của nội dung — phát hiện sửa migration đã áp dụng. */
  readonly checksum: string;
}

/** Nạp `.env` ở repository root; biến đã có trong process.env không bị ghi đè. */
export function loadEnv(): void {
  loadDotenv({ path: join(repoRoot, '.env'), override: false, quiet: true });
}

/** Đọc biến môi trường bắt buộc; ném lỗi rõ ràng thay vì dùng giá trị rỗng. */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim().length === 0) {
    throw new Error(
      `Thiếu biến môi trường ${name}. Sao chép .env.example thành .env rồi điền giá trị.`,
    );
  }
  return value;
}

export function databaseUrl(): string {
  return requireEnv('DATABASE_URL');
}

/** Danh sách migration đã sắp xếp tăng dần theo số thứ tự. */
export async function listMigrations(): Promise<MigrationFile[]> {
  const entries = await readdir(migrationsDir, { withFileTypes: true });
  const names = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name.replace(/\.sql$/, ''))
    .sort((a, b) => a.localeCompare(b));

  const files: MigrationFile[] = [];
  for (const name of names) {
    const path = join(migrationsDir, `${name}.sql`);
    const content = await readFile(path, 'utf8');
    files.push({ name, path, checksum: sha256(content) });
  }
  return files;
}

/** Đọc nội dung một migration lên (đã áp dụng hoặc sắp áp dụng). */
export async function readMigration(name: string): Promise<string> {
  return readFile(join(migrationsDir, `${name}.sql`), 'utf8');
}

/** Đọc nội dung rollback tương ứng; ném lỗi nếu thiếu — không được bỏ qua. */
export async function readRollback(name: string): Promise<string> {
  return readFile(join(rollbackDir, `${name}.down.sql`), 'utf8');
}

export function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** Tạo kết nối một luồng cho script migration/seed. */
export function createScriptClient(url: string): postgres.Sql<Record<string, never>> {
  return postgres(url, {
    max: 1,
    idle_timeout: 5,
    connect_timeout: 15,
    prepare: false,
    onnotice: () => undefined,
  });
}

/**
 * Bảng theo dõi migration. Đặt trong schema `public` để soi bằng `\dt`.
 * `checksum` cho phép phát hiện sửa tệp đã áp dụng.
 */
export async function ensureMigrationsTable(
  sql: postgres.Sql<Record<string, never>>,
): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY,
      checksum text NOT NULL,
      execution_ms integer NOT NULL DEFAULT 0,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `;
}

export interface AppliedMigration {
  readonly name: string;
  readonly checksum: string;
  readonly appliedAt: Date;
}

export async function listAppliedMigrations(
  sql: postgres.Sql<Record<string, never>>,
): Promise<AppliedMigration[]> {
  const rows = await sql<{ name: string; checksum: string; applied_at: Date }[]>`
    SELECT name, checksum, applied_at FROM schema_migrations ORDER BY name ASC
  `;
  return rows.map((row) => ({ name: row.name, checksum: row.checksum, appliedAt: row.applied_at }));
}

/** Cảnh báo rõ nếu ai đó sửa migration đã áp dụng — migration là bất biến. */
export function assertChecksumsStable(
  files: readonly MigrationFile[],
  applied: readonly AppliedMigration[],
): void {
  const appliedByName = new Map(applied.map((row) => [row.name, row.checksum]));
  for (const file of files) {
    const recorded = appliedByName.get(file.name);
    if (recorded !== undefined && recorded !== file.checksum) {
      throw new Error(
        `Migration ${file.name} đã được áp dụng nhưng nội dung đã thay đổi.\n` +
          'Không sửa migration đã chạy — tạo migration mới (pnpm --filter @rental-taydo/db generate).',
      );
    }
  }
}
