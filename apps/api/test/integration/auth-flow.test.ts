import { totpCodeForCounter, totpCounter } from '../../src/common/security/totp.js';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  cookieHeaderOf,
  cookiesOf,
  createTestApp,
  ensureFixtureUser,
  login,
  resetFixtureUser,
  type TestSession,
} from '../helpers/app.js';

const SUPER_EMAIL = 'fixture-superadmin@taydo.local';
const MFA_EMAIL = 'fixture-mfa@taydo.local';

let app: NestFastifyApplication;
let superId: string;
let mfaId: string;

function authHeaders(session: TestSession, withCsrf = false): Record<string, string> {
  if (!withCsrf) return {};
  return { 'x-csrf-token': session.csrfToken };
}

beforeAll(async () => {
  app = await createTestApp();
  superId = await ensureFixtureUser(SUPER_EMAIL, 'SUPER_ADMIN');
  mfaId = await ensureFixtureUser(MFA_EMAIL, 'CONTACT_OPERATOR');
});

afterAll(async () => {
  if (superId !== undefined) await resetFixtureUser(superId);
  if (mfaId !== undefined) await resetFixtureUser(mfaId);
  await app.close();
});

describe('Auth flow', () => {
  it('login → me → refresh rotation → replay bị phát hiện', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: SUPER_EMAIL, password: 'Fixture@Password123' },
    });
    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: { mfaRequired: boolean } }>();
    expect(body.data.mfaRequired).toBe(false);

    const cookies = cookiesOf(response);
    expect(cookies['__Host-rental_at']).toBeTruthy();
    expect(cookies['__Host-rental_rt']).toBeTruthy();
    expect(cookies['rental_csrf']).toBeTruthy();
    const cookieHeader = cookieHeaderOf(response);

    const me = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { cookie: cookieHeader },
    });
    expect(me.statusCode).toBe(200);
    const meBody = me.json<{ data: { email: string; roles: string[] } }>();
    expect(meBody.data.email).toBe(SUPER_EMAIL);
    expect(meBody.data.roles).toContain('SUPER_ADMIN');

    const refreshed = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { cookie: cookieHeader },
      payload: {},
    });
    expect(refreshed.statusCode).toBe(200);
    const rotatedHeader = cookieHeaderOf(refreshed);
    expect(rotatedHeader).not.toBe(cookieHeader);

    // Dùng lại refresh token cũ: phải bị từ chối và hủy cả family.
    const replay = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { cookie: cookieHeader },
      payload: {},
    });
    expect(replay.statusCode).toBe(403);
    expect(replay.json<{ error: { code: string } }>().error.code).toBe('REFRESH_TOKEN_REUSED');

    const afterReplay = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { cookie: rotatedHeader },
    });
    expect(afterReplay.statusCode).toBe(401);
  });

  it('logout thu hồi phiên và xóa cookie', async () => {
    const session = await login(app, SUPER_EMAIL);
    const logout = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { cookie: session.cookieHeader, ...authHeaders(session, true) },
    });
    expect(logout.statusCode).toBe(200);
    expect(logout.cookies.some((cookie) => cookie.value === '')).toBe(true);

    const me = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { cookie: session.cookieHeader },
    });
    expect(me.statusCode).toBe(401);
  });

  it('POST bằng cookie thiếu CSRF header bị chặn 403', async () => {
    const session = await login(app, SUPER_EMAIL);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { cookie: session.cookieHeader },
    });
    expect(response.statusCode).toBe(403);
    expect(response.json<{ error: { code: string } }>().error.code).toBe('CSRF_INVALID');
  });

  it('2FA: setup → enable → login thách thức → verify → disable', async () => {
    const session = await login(app, MFA_EMAIL);

    const setup = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/2fa/setup',
      headers: { cookie: session.cookieHeader, ...authHeaders(session, true) },
    });
    expect(setup.statusCode).toBe(201);
    const setupBody = setup.json<{
      data: { secret: string; otpauthUrl: string; recoveryCodes: string[] };
    }>();
    const secret = setupBody.data.secret;
    expect(setupBody.data.recoveryCodes).toHaveLength(10);
    expect(setupBody.data.otpauthUrl).toContain('otpauth://totp/');

    let lastCounter = -1;
    const nextCode = (): string => {
      lastCounter = Math.max(totpCounter(), lastCounter + 1);
      return totpCodeForCounter(secret, lastCounter);
    };

    const enable = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/2fa/enable',
      headers: { cookie: session.cookieHeader, ...authHeaders(session, true) },
      payload: { code: nextCode() },
    });
    expect(enable.statusCode).toBe(200);

    const challenge = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: MFA_EMAIL, password: 'Fixture@Password123' },
    });
    expect(challenge.statusCode).toBe(200);
    const challengeBody = challenge.json<{
      data: { mfaRequired: boolean; mfaToken: string | null; user: null };
    }>();
    expect(challengeBody.data.mfaRequired).toBe(true);
    expect(challengeBody.data.mfaToken).toBeTruthy();
    expect(challengeBody.data.user).toBeNull();
    expect(challenge.cookies).toHaveLength(0);

    const verified = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/2fa/verify',
      payload: {
        mfaToken: challengeBody.data.mfaToken,
        code: nextCode(),
      },
    });
    expect(verified.statusCode).toBe(200);
    const verifiedBody = verified.json<{ data: { mfaRequired: boolean; user: { email: string } } }>();
    expect(verifiedBody.data.mfaRequired).toBe(false);
    expect(verifiedBody.data.user.email).toBe(MFA_EMAIL);

    const mfaSession: TestSession = {
      cookieHeader: cookieHeaderOf(verified),
      cookies: cookiesOf(verified),
      csrfToken: cookiesOf(verified)['rental_csrf'] ?? '',
    };

    const disabled = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/2fa/disable',
      headers: { cookie: mfaSession.cookieHeader, ...authHeaders(mfaSession, true) },
      // Dùng mã dự phòng: TOTP liên tiếp trong cùng cửa sổ 30s sẽ bị chặn replay.
      payload: { password: 'Fixture@Password123', code: setupBody.data.recoveryCodes[0] ?? '' },
    });
    expect(disabled.statusCode).toBe(200);

    const loginAfterDisable = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: MFA_EMAIL, password: 'Fixture@Password123' },
    });
    expect(loginAfterDisable.statusCode).toBe(200);
    expect(loginAfterDisable.json<{ data: { mfaRequired: boolean } }>().data.mfaRequired).toBe(false);
  });
});
