import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { findForbiddenKey } from '../../src/common/interceptors/public-serialization.interceptor.js';
import {
  createTestApp,
  ensureFixtureUser,
  login,
  resetFixtureUser,
  sqlClient,
  type TestSession,
} from '../helpers/app.js';

const ADMIN_EMAIL = 'fixture-geo-admin@taydo.local';
const PREFIX = '/api/v1';

interface Province {
  id: string;
  code: string;
  name: string;
  slug: string;
}

interface District {
  id: string;
  code: string;
  name: string;
  slug: string;
}

interface Landmark {
  id: string;
  name: string;
  slug: string;
  lat: number;
  lng: number;
  distanceM: number | null;
  province: { slug: string };
  district: { slug: string };
}

let app: NestFastifyApplication;
let adminId: string;
let session: TestSession;

beforeAll(async () => {
  app = await createTestApp();
  adminId = await ensureFixtureUser(ADMIN_EMAIL, 'ADMIN');
  session = await login(app, ADMIN_EMAIL);
});

afterAll(async () => {
  await resetFixtureUser(adminId);
  await app.close();
});

describe('Geo & landmarks public API', () => {
  it('danh sách tỉnh/thành công khai không chứa khóa cấm', async () => {
    const response = await app.inject({ method: 'GET', url: `${PREFIX}/public/locations/provinces` });
    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: Province[]; meta: null }>();
    expect(body.data.length).toBeGreaterThan(0);
    expect(findForbiddenKey(body)).toBeNull();
    const canTho = body.data.find((province) => province.slug === 'can-tho');
    expect(canTho).toBeTruthy();
  });

  it('truy vấn quận/huyện và phường/xã theo mã', async () => {
    const provinces = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/locations/provinces`,
    });
    const canTho = provinces.json<{ data: Province[] }>().data.find((p) => p.slug === 'can-tho');
    expect(canTho).toBeTruthy();

    const districts = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/locations/provinces/${String(canTho?.code)}/districts`,
    });
    expect(districts.statusCode).toBe(200);
    const districtRows = districts.json<{ data: District[] }>().data;
    expect(districtRows.length).toBeGreaterThan(0);
    const district = districtRows[0];
    expect(district).toBeTruthy();

    const wards = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/locations/districts/${String(district?.code)}/wards`,
    });
    expect(wards.statusCode).toBe(200);
    expect(wards.json<{ data: unknown[] }>().data.length).toBeGreaterThan(0);
  });

  it('landmark gần Đại học Y Dược nằm trong bán kính và sắp xếp theo khoảng cách', async () => {
    const response = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/landmarks?nearLat=10.0301&nearLng=105.7703&radiusM=5000&limit=10`,
    });
    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: Landmark[] }>();
    expect(findForbiddenKey(body)).toBeNull();
    expect(body.data.length).toBeGreaterThan(0);

    let previous = -1;
    for (const landmark of body.data) {
      expect(landmark.distanceM).not.toBeNull();
      expect(landmark.distanceM ?? 0).toBeLessThanOrEqual(5000);
      expect(landmark.distanceM ?? 0).toBeGreaterThanOrEqual(previous);
      previous = landmark.distanceM ?? 0;
    }
  });

  it('ADMIN tạo landmark, ẩn khỏi public, rồi hiện lại', async () => {
    const provinces = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/locations/provinces`,
    });
    const canTho = provinces.json<{ data: Province[] }>().data.find((p) => p.slug === 'can-tho');
    const districts = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/locations/provinces/${String(canTho?.code)}/districts`,
    });
    const district = districts.json<{ data: District[] }>().data[0];
    expect(canTho && district).toBeTruthy();

    const slug = `fixture-landmark-${Date.now()}`;
    const created = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/landmarks`,
      headers: { cookie: session.cookieHeader, 'x-csrf-token': session.csrfToken },
      payload: {
        provinceId: canTho?.id,
        districtId: district?.id,
        name: 'Điểm mốc kiểm thử',
        slug,
        category: 'OTHER',
        aliases: ['diem moc test'],
        lat: 10.031,
        lng: 105.771,
        address: 'Đường kiểm thử, Ninh Kiều',
        description: 'Tạo bởi test tự động',
        isFeatured: false,
        sortOrder: 0,
      },
    });
    expect(created.statusCode).toBe(201);
    const landmark = created.json<{ data: Landmark }>().data;
    expect(landmark.slug).toBe(slug);
    expect(landmark.lat).toBeCloseTo(10.031, 5);
    expect(landmark.lng).toBeCloseTo(105.771, 5);
    expect(findForbiddenKey({ data: landmark })).toBeNull();

    const duplicate = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/landmarks`,
      headers: { cookie: session.cookieHeader, 'x-csrf-token': session.csrfToken },
      payload: {
        provinceId: canTho?.id,
        districtId: district?.id,
        name: 'Trùng slug',
        slug,
        category: 'OTHER',
        lat: 10.031,
        lng: 105.771,
      },
    });
    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json<{ error: { code: string } }>().error.code).toBe('LANDMARK_SLUG_EXISTS');

    const hidden = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/landmarks/${landmark.id}/hide`,
      headers: { cookie: session.cookieHeader, 'x-csrf-token': session.csrfToken },
    });
    expect(hidden.statusCode).toBe(200);
    expect(hidden.json<{ data: { isActive: boolean } }>().data.isActive).toBe(false);

    const publicAfterHide = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/landmarks?province=can-tho&limit=200`,
    });
    const publicSlugs = publicAfterHide
      .json<{ data: Landmark[] }>()
      .data.map((row) => row.slug);
    expect(publicSlugs).not.toContain(slug);

    const shown = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/landmarks/${landmark.id}/show`,
      headers: { cookie: session.cookieHeader, 'x-csrf-token': session.csrfToken },
    });
    expect(shown.statusCode).toBe(200);
    expect(shown.json<{ data: { isActive: boolean } }>().data.isActive).toBe(true);

    await sqlClient()`DELETE FROM landmarks WHERE id = ${landmark.id}::uuid`;
  });

  it('SUPPLY_COLLECTOR không được tạo landmark', async () => {
    const collectorId = await ensureFixtureUser('fixture-geo-collector@taydo.local', 'SUPPLY_COLLECTOR');
    try {
      const collector = await login(app, 'fixture-geo-collector@taydo.local');
      const response = await app.inject({
        method: 'POST',
        url: `${PREFIX}/internal/landmarks`,
        headers: { cookie: collector.cookieHeader, 'x-csrf-token': collector.csrfToken },
        payload: {
          provinceId: '01910000-0001-7000-8000-000000000001',
          districtId: '01910000-0002-7000-8000-000000000001',
          name: 'Không được phép',
          category: 'OTHER',
          lat: 10.03,
          lng: 105.77,
        },
      });
      expect(response.statusCode).toBe(403);
    } finally {
      await resetFixtureUser(collectorId);
    }
  });
});
