import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  createTestApp,
  ensureFixtureUser,
  login,
  resetFixtureUser,
  type TestSession,
} from '../helpers/app.js';

const ADMIN_EMAIL = 'fixture-rbac-admin@taydo.local';
const COLLECTOR_EMAIL = 'fixture-rbac-collector@taydo.local';
const MODERATOR_EMAIL = 'fixture-rbac-moderator@taydo.local';
const SUPER_EMAIL = 'fixture-superadmin@taydo.local';

let app: NestFastifyApplication;
const ids: string[] = [];

beforeAll(async () => {
  app = await createTestApp();
  ids.push(await ensureFixtureUser(ADMIN_EMAIL, 'ADMIN'));
  ids.push(await ensureFixtureUser(COLLECTOR_EMAIL, 'SUPPLY_COLLECTOR'));
  ids.push(await ensureFixtureUser(MODERATOR_EMAIL, 'MODERATOR'));
  ids.push(await ensureFixtureUser(SUPER_EMAIL, 'SUPER_ADMIN'));
});

afterAll(async () => {
  for (const id of ids) await resetFixtureUser(id);
  await app.close();
});

function csrf(session: TestSession): Record<string, string> {
  return { 'x-csrf-token': session.csrfToken };
}

describe('RBAC & audit', () => {
  it('không có token → 401', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/internal/users' });
    expect(response.statusCode).toBe(401);
    expect(response.json<{ error: { code: string } }>().error.code).toBe('UNAUTHENTICATED');
  });

  it('SUPPLY_COLLECTOR bị 403 ở users và audit', async () => {
    const session = await login(app, COLLECTOR_EMAIL);
    const users = await app.inject({
      method: 'GET',
      url: '/api/v1/internal/users',
      headers: { cookie: session.cookieHeader },
    });
    expect(users.statusCode).toBe(403);

    const audit = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/audit-logs',
      headers: { cookie: session.cookieHeader },
    });
    expect(audit.statusCode).toBe(403);
  });

  it('MODERATOR không quản lý user', async () => {
    const session = await login(app, MODERATOR_EMAIL);
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/internal/users',
      headers: { cookie: session.cookieHeader },
    });
    expect(response.statusCode).toBe(403);
  });

  it('ADMIN đọc user nhưng không tự sửa mình, không gán role', async () => {
    const admin = await login(app, ADMIN_EMAIL);
    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/internal/users?page=1&pageSize=50',
      headers: { cookie: admin.cookieHeader },
    });
    expect(list.statusCode).toBe(200);
    const listBody = list.json<{ data: Array<Record<string, unknown>>; meta: { total: number } }>();
    expect(listBody.meta.total).toBeGreaterThan(0);
    for (const row of listBody.data) {
      expect(row['passwordHash']).toBeUndefined();
      expect(row['twoFactorSecretEncrypted']).toBeUndefined();
      expect(row['phoneEncrypted']).toBeUndefined();
    }

    const adminId = listBody.data.find((row) => row['email'] === ADMIN_EMAIL)?.['id'];
    expect(typeof adminId).toBe('string');

    const selfUpdate = await app.inject({
      method: 'PATCH',
      url: `/api/v1/internal/users/${String(adminId)}`,
      headers: { cookie: admin.cookieHeader, ...csrf(admin) },
      payload: { fullName: 'Tự đổi tên' },
    });
    expect(selfUpdate.statusCode).toBe(403);
    expect(selfUpdate.json<{ error: { code: string } }>().error.code).toBe('USER_MANAGE_FORBIDDEN');

    const collectorId = listBody.data.find((row) => row['email'] === COLLECTOR_EMAIL)?.['id'];
    const assign = await app.inject({
      method: 'POST',
      url: `/api/v1/internal/users/${String(collectorId)}/roles`,
      headers: { cookie: admin.cookieHeader, ...csrf(admin) },
      payload: { roleCode: 'MODERATOR' },
    });
    expect(assign.statusCode).toBe(403);
  });

  it('SUPER_ADMIN gán/thu hồi role và kiểm tra chuỗi audit', async () => {
    const superSession = await login(app, SUPER_EMAIL);
    const emails = new Map<string, string>();
    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/internal/users?page=1&pageSize=100',
      headers: { cookie: superSession.cookieHeader },
    });
    expect(list.statusCode).toBe(200);
    for (const row of list.json<{ data: Array<Record<string, unknown>> }>().data) {
      emails.set(String(row['email']), String(row['id']));
    }
    const collectorId = emails.get(COLLECTOR_EMAIL);
    expect(collectorId).toBeTruthy();

    const assign = await app.inject({
      method: 'POST',
      url: `/api/v1/internal/users/${String(collectorId)}/roles`,
      headers: { cookie: superSession.cookieHeader, ...csrf(superSession) },
      payload: { roleCode: 'MODERATOR' },
    });
    expect(assign.statusCode).toBe(200);
    expect(assign.json<{ data: { roles: string[] } }>().data.roles).toContain('MODERATOR');

    const revoke = await app.inject({
      method: 'DELETE',
      url: `/api/v1/internal/users/${String(collectorId)}/roles/MODERATOR`,
      headers: { cookie: superSession.cookieHeader, ...csrf(superSession) },
    });
    expect(revoke.statusCode).toBe(200);
    expect(revoke.json<{ data: { roles: string[] } }>().data.roles).not.toContain('MODERATOR');

    const logs = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/audit-logs?page=1&pageSize=5&action=ROLE_ASSIGNED',
      headers: { cookie: superSession.cookieHeader },
    });
    expect(logs.statusCode).toBe(200);
    const logRows = logs.json<{ data: Array<{ entryHash: string; prevHash: string | null }> }>().data;
    expect(logRows.length).toBeGreaterThan(0);
    expect(logRows[0]?.entryHash).toMatch(/^[0-9a-f]{64}$/);

    const verify = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/audit-logs/verify-chain',
      headers: { cookie: superSession.cookieHeader, ...csrf(superSession) },
    });
    expect(verify.statusCode).toBe(201);
    const report = verify.json<{
      data: { valid: boolean; brokenLinks: number; brokenHashes: number; total: number };
    }>().data;
    expect(report.total).toBeGreaterThan(0);
    expect(report.brokenLinks).toBe(0);
    expect(report.brokenHashes).toBe(0);
    expect(report.valid).toBe(true);
  });

  it('audit ghi nhận đăng nhập thất bại nhưng không lộ thông tin', async () => {
    const failed = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: COLLECTOR_EMAIL, password: 'SaiMatKhau@123' },
    });
    expect(failed.statusCode).toBe(401);
    expect(failed.body).not.toContain('Fixture@Password123');
    expect(failed.json<{ error: { code: string } }>().error.code).toBe('INVALID_CREDENTIALS');

    const superSession = await login(app, SUPER_EMAIL);
    const logs = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/audit-logs?action=AUTH_LOGIN_FAILED&pageSize=1',
      headers: { cookie: superSession.cookieHeader },
    });
    expect(logs.statusCode).toBe(200);
    expect(logs.json<{ data: unknown[] }>().data.length).toBe(1);
  });
});
