import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { closeDbClient, getDbClient } from '@rental-taydo/db';
import type { DependencyHealth, HealthReport } from '@rental-taydo/shared-types';
import type { ApiEnv } from '@rental-taydo/validation';
import { Redis } from 'ioredis';

/**
 * Kiểm tra sức khỏe các phụ thuộc: PostgreSQL, PostGIS, Redis.
 *
 * Mọi kết nối đều lười (lazy) — import module không mở socket,
 * nên `pnpm build`/CI vẫn chạy được khi không có DB.
 */
@Injectable()
export class HealthService implements OnModuleDestroy {
  private redis: Redis | null = null;
  private redisUrl: string | null = null;

  async check(env: ApiEnv): Promise<HealthReport> {
    const checks = await Promise.all([
      this.checkDatabase(),
      this.checkPostgis(),
      this.checkRedis(env.REDIS_URL),
    ]);

    return {
      status: checks.every((check) => check.status === 'up') ? 'up' : 'down',
      version: env.APP_VERSION,
      uptimeSeconds: Math.round(process.uptime()),
      checks,
      checkedAt: new Date().toISOString(),
    };
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redis !== null) {
      this.redis.disconnect();
      this.redis = null;
    }
    await closeDbClient();
  }

  private async checkDatabase(): Promise<DependencyHealth> {
    const startedAt = performance.now();
    try {
      await getDbClient().sql`SELECT 1 AS ok`;
      return up('database', startedAt);
    } catch {
      return down('database', startedAt, 'Không kết nối được PostgreSQL');
    }
  }

  private async checkPostgis(): Promise<DependencyHealth> {
    const startedAt = performance.now();
    try {
      await getDbClient().sql`SELECT postgis_version() AS version`;
      return up('postgis', startedAt);
    } catch {
      return down('postgis', startedAt, 'PostGIS chưa sẵn sàng');
    }
  }

  private async checkRedis(url: string): Promise<DependencyHealth> {
    const startedAt = performance.now();
    try {
      const client = this.getRedis(url);
      if (client.status === 'wait' || client.status === 'end' || client.status === 'close') {
        await client.connect();
      }
      await client.ping();
      return up('redis', startedAt);
    } catch {
      return down('redis', startedAt, 'Không kết nối được Redis');
    }
  }

  private getRedis(url: string): Redis {
    if (this.redis !== null && this.redisUrl === url) {
      return this.redis;
    }
    if (this.redis !== null) {
      this.redis.disconnect();
    }
    this.redis = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 3_000,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });
    // Tránh unhandled 'error' event khi Redis chưa lên.
    this.redis.on('error', () => undefined);
    this.redisUrl = url;
    return this.redis;
  }
}

function up(name: string, startedAt: number): DependencyHealth {
  return {
    name,
    status: 'up',
    latencyMs: Math.round(performance.now() - startedAt),
    detail: null,
  };
}

function down(name: string, startedAt: number, detail: string): DependencyHealth {
  return {
    name,
    status: 'down',
    latencyMs: Math.round(performance.now() - startedAt),
    detail,
  };
}
