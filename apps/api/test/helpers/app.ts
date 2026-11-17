import { hash as argon2Hash } from '@node-rs/argon2';
import { config as loadDotenv } from 'dotenv';
import fastifyCookie from '@fastify/cookie';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { getDbClient, type Database } from '@rental-taydo/db';
import type { RoleCode } from '@rental-taydo/shared-types';
import type { LightMyRequestResponse } from 'fastify';
import { fileURLToPath } from 'node:url';

import { AppModule } from '../../src/app.module.js';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter.js';
import { getApiEnv, resetApiEnvCache } from '../../src/config/env.js';

export const TEST_PASSWORD = 'Fixture@Password123';

const ENV_PATH = fileURLToPath(new URL('../../../../.env', import.meta.url));
const ARGON2ID = 2;

export interface TestSession {
  readonly cookieHeader: string;
  readonly csrfToken: string;
  readonly cookies: Record<string, string>;
}

export async function createTestApp(): Promise<NestFastifyApplication> {
  loadDotenv({ path: ENV_PATH, override: false, quiet: true });
  resetApiEnvCache();

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter({ trustProxy: true, bodyLimit: 1_048_576 }),
  );
  app.setGlobalPrefix(getApiEnv().API_PREFIX.replace(/^\/+/, ''));
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.register(fastifyCookie, { secret: getApiEnv().JWT_REFRESH_SECRET });
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}

export function db(): Database {
  return getDbClient().db;
}

export function sqlClient(): ReturnType<typeof getDbClient>['sql'] {
  return getDbClient().sql;
}

/** Tạo (hoặc làm mới) tài khoản fixture với mật khẩu cố định. Idempotent. */
export async function ensureFixtureUser(email: string, roleCode: RoleCode): Promise<string> {
  const sql = sqlClient();
  const passwordHash = await argon2Hash(TEST_PASSWORD, {
    algorithm: ARGON2ID,
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  });

  await sql`
    INSERT INTO users (email, password_hash, full_name, status, must_change_password)
    VALUES (${email}, ${passwordHash}, ${'Fixture ' + roleCode}, 'ACTIVE', false)
    ON CONFLICT DO NOTHING
  `;
  const rows = await sql<{ id: string }[]>`
    SELECT id FROM users WHERE email = ${email} AND deleted_at IS NULL LIMIT 1
  `;
  const user = rows[0];
  if (user === undefined) throw new Error(`Không tạo được fixture user ${email}`);

  await sql`UPDATE users SET password_hash = ${passwordHash} WHERE id = ${user.id}::uuid`;
  await sql`
    INSERT INTO user_roles (user_id, role_id)
    SELECT ${user.id}::uuid, id FROM roles WHERE code = ${roleCode}
    ON CONFLICT DO NOTHING
  `;
  // Fixture thao tác trong địa bàn Cần Thơ (province scope bắt buộc cho non-SUPER_ADMIN).
  await sql`
    INSERT INTO user_province_scopes (user_id, province_id)
    SELECT ${user.id}::uuid, id FROM provinces WHERE code = 'CT'
    ON CONFLICT DO NOTHING
  `;
  await resetFixtureUser(user.id);
  return user.id;
}

/** Đưa tài khoản fixture về trạng thái sạch (2FA tắt, không session, không khóa). */
export async function resetFixtureUser(userId?: string | undefined): Promise<void> {
  if (!userId) return;
  const sql = sqlClient();
  await sql`
    UPDATE users
    SET two_factor_enabled = false,
        two_factor_secret_encrypted = NULL,
        two_factor_confirmed_at = NULL,
        last_totp_counter = NULL,
        failed_login_count = 0,
        locked_until = NULL
    WHERE id = ${userId}::uuid
  `;
  await sql`DELETE FROM user_recovery_codes WHERE user_id = ${userId}::uuid`;
  await sql`
    UPDATE sessions SET revoked_at = now(), revoke_reason = 'ADMIN_REVOKE'
    WHERE user_id = ${userId}::uuid AND revoked_at IS NULL
  `;
  await sql`
    UPDATE refresh_tokens SET revoked_at = now()
    WHERE user_id = ${userId}::uuid AND revoked_at IS NULL
  `;
}

export function cookiesOf(response: LightMyRequestResponse): Record<string, string> {
  const result: Record<string, string> = {};
  for (const cookie of response.cookies) {
    result[cookie.name] = cookie.value;
  }
  return result;
}

export function cookieHeaderOf(response: LightMyRequestResponse): string {
  return response.cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join('; ');
}

export async function login(
  app: NestFastifyApplication,
  email: string,
): Promise<TestSession> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email, password: TEST_PASSWORD },
  });
  if (response.statusCode !== 200) {
    throw new Error(`Đăng nhập fixture thất bại (${response.statusCode}): ${response.body}`);
  }
  const cookies = cookiesOf(response);
  return { cookieHeader: cookieHeaderOf(response), cookies, csrfToken: cookies['rental_csrf'] ?? '' };
}
