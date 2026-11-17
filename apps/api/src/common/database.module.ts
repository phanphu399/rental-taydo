import { Global, Module } from '@nestjs/common';
import { getDbClient, type Database } from '@rental-taydo/db';
import type postgres from 'postgres';

export const DB = Symbol('RENTAL_DB');
export const SQL = Symbol('RENTAL_SQL');

/**
 * Cung cấp Drizzle + raw SQL dùng chung. `getDbClient()` lazy — import module không mở socket,
 * nên build/CI vẫn chạy được khi không có DB.
 */
@Global()
@Module({
  providers: [
    {
      provide: DB,
      useFactory: (): Database => getDbClient().db,
    },
    {
      provide: SQL,
      useFactory: (): postgres.Sql<Record<string, never>> => getDbClient().sql,
    },
  ],
  exports: [DB, SQL],
})
export class DatabaseModule {}

export type DbTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];
export type DbExecutor = Database | DbTransaction;
