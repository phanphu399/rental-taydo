import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema/index.js';

export type Database = PostgresJsDatabase<typeof schema>;

export interface DbClient {
  db: Database;
  sql: postgres.Sql<Record<string, never>>;
  close: () => Promise<void>;
}

export interface DbClientOptions {
  /** Chuỗi kết nối PostgreSQL, ví dụ `postgres://user:pass@host:5434/db`. */
  databaseUrl: string;
  maxConnections?: number;
  /** Bật log câu lệnh; chỉ dùng ở dev. */
  debug?: boolean;
}

/**
 * Tạo client kết nối lười: `postgres()` không mở socket cho tới truy vấn đầu tiên.
 * Nhờ vậy import package này không cần DB đang chạy (build/CI vẫn chạy được).
 */
export function createDbClient(options: DbClientOptions): DbClient {
  const sql = postgres(options.databaseUrl, {
    max: options.maxConnections ?? 10,
    idle_timeout: 30,
    connect_timeout: 10,
    prepare: false,
    onnotice: () => undefined,
  });

  const db = drizzle(sql, {
    schema,
    casing: 'snake_case',
    logger: options.debug
      ? {
          logQuery(query, params) {
            // Không log params vì có thể chứa PII.
            process.stdout.write(`[db] ${query}\n`);
            void params;
          },
        }
      : false,
  });

  return {
    db,
    sql,
    close: async () => {
      await sql.end({ timeout: 5 });
    },
  };
}

let cached: DbClient | null = null;

/**
 * Singleton theo tiến trình. Chỉ đọc `process.env.DATABASE_URL` khi gọi lần đầu,
 * không phải lúc import module.
 */
export function getDbClient(): DbClient {
  if (cached !== null) return cached;

  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    throw new Error('DATABASE_URL chưa được cấu hình — không thể kết nối PostgreSQL');
  }
  const max = Number.parseInt(process.env['DATABASE_MAX_CONNECTIONS'] ?? '10', 10);

  cached = createDbClient({
    databaseUrl,
    maxConnections: Number.isFinite(max) && max > 0 ? max : 10,
    debug: process.env['NODE_ENV'] === 'development' && process.env['DB_DEBUG'] === 'true',
  });
  return cached;
}

/** Đóng singleton (dùng trong test teardown hoặc graceful shutdown). */
export async function closeDbClient(): Promise<void> {
  if (cached === null) return;
  await cached.close();
  cached = null;
}

export { schema };
