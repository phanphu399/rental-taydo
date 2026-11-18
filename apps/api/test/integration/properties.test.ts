import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  createTestApp,
  ensureFixtureUser,
  login,
  resetFixtureUser,
  sqlClient,
  type TestSession,
} from '../helpers/app.js';

const ADMIN_EMAIL = 'fixture-properties-admin@taydo.local';
const COLLECTOR_EMAIL = 'fixture-properties-collector@taydo.local';
const PREFIX = '/api/v1';

let app: NestFastifyApplication;
let adminId: string;
let collectorId: string;
let collectorSession: TestSession;
let provinceId: string;
let districtId: string;
let wardId: string;
let partnerId: string;

beforeAll(async () => {
  app = await createTestApp();
  adminId = await ensureFixtureUser(ADMIN_EMAIL, 'ADMIN');
  collectorId = await ensureFixtureUser(COLLECTOR_EMAIL, 'SUPPLY_COLLECTOR');
  collectorSession = await login(app, COLLECTOR_EMAIL);

  const sql = sqlClient();
  const [ct] = await sql<{ id: string }[]>`SELECT id FROM provinces WHERE code = 'CT' LIMIT 1`;
  if (!ct) throw new Error('Không tìm thấy tỉnh Cần Thơ');
  provinceId = ct.id;

  const [dist] = await sql<{ id: string }[]>`SELECT id FROM districts WHERE province_id = ${provinceId}::uuid LIMIT 1`;
  if (!dist) throw new Error('Không tìm thấy quận/huyện');
  districtId = dist.id;

  const [w] = await sql<{ id: string }[]>`SELECT id FROM wards WHERE district_id = ${districtId}::uuid LIMIT 1`;
  if (!w) throw new Error('Không tìm thấy phường/xã');
  wardId = w.id;

  // Tạo đối tác mẫu cho tài sản
  const uniquePhone = `0918${Math.floor(100000 + Math.random() * 900000)}`;
  const partnerRes = await app.inject({
    method: 'POST',
    url: `${PREFIX}/internal/partners`,
    headers: {
      cookie: collectorSession.cookieHeader,
      'x-csrf-token': collectorSession.csrfToken,
    },
    payload: {
      type: 'OWNER',
      fullName: 'Trần Văn Chủ Trọ',
      displayName: 'Khu Trọ Bác Tám',
      phone: uniquePhone,
      provinceId,
      districtId,
      wardId,
    },
  });
  const partnerBody = partnerRes.json<{ data: { id: string } }>();
  partnerId = partnerBody.data.id;
});

afterAll(async () => {
  await resetFixtureUser(adminId);
  await resetFixtureUser(collectorId);
  await app.close();
});

describe('Phân hệ Tài sản gốc & Hạng phòng (Properties & Units)', () => {
  let createdPropertyId = '';
  // Tọa độ ngẫu nhiên mỗi lần chạy để đảm bảo idempotent và test độc lập
  const randOffset = 0.05 + Math.random() * 0.15;
  const baseLat = 10.0301 + randOffset;
  const baseLng = 105.7703 + randOffset;

  it('Tạo tài sản gốc: tự động sinh public_location lệch trong [100m, 200m] và che số nhà', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/properties`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        partnerId,
        provinceId,
        districtId,
        wardId,
        propertyCategory: 'BOARDING_ROOM',
        name: 'Nhà trọ Bác Tám - Khu A',
        exactAddress: '156/8B Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ',
        exactLocation: {
          lat: baseLat,
          lng: baseLng,
        },
        totalUnits: 12,
        totalFloors: 3,
        yearBuilt: 2022,
        frontageM: 6.5,
        alleyWidthM: 4.0,
        descriptionInternal: 'Sổ đỏ chính chủ, đường ô tô vào được',
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{
      data: {
        id: string;
        code: string;
        publicAddress: string;
        exactLocation: { lat: number; lng: number };
        publicLocation: { lat: number; lng: number };
        publicRadiusM: number;
      };
    }>();

    expect(body.data.id).toBeTruthy();
    createdPropertyId = body.data.id;
    expect(body.data.code).toMatch(/^PR-\d{4}-\d{6}$/);

    // Kiểm tra che số nhà ở publicAddress
    expect(body.data.publicAddress).not.toContain('156/8B');
    expect(body.data.publicAddress).toContain('Đường 3/2');

    // Kiểm tra khoảng cách làm lệch bằng PostGIS trong DB
    const sql = sqlClient();
    const [distRow] = await sql<{ distance: number }[]>`
      SELECT ST_Distance(exact_location, public_location) as distance
      FROM properties
      WHERE id = ${createdPropertyId}::uuid
    `;
    expect(distRow).toBeDefined();
    const distanceMeters = distRow?.distance ?? 0;
    // Bắt buộc trong [100m, 200m] theo Luật 2
    expect(distanceMeters).toBeGreaterThanOrEqual(100);
    expect(distanceMeters).toBeLessThanOrEqual(200);
  });

  it('PostGIS 50m Deduplication: phát hiện trùng lặp khi tọa độ cách < 50m', async () => {
    // 0.0002 độ vĩ tuyến tương đương khoảng ~22 mét
    const nearLat = baseLat + 0.0002;
    const nearLng = baseLng;

    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/properties/check-duplicate`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        partnerId,
        propertyCategory: 'BOARDING_ROOM',
        exactLocation: {
          lat: nearLat,
          lng: nearLng,
        },
        radiusM: 50,
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{
      data: Array<{
        id: string;
        name: string;
        distanceMeters: number;
      }>;
    }>();

    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data.some((m) => m.id === createdPropertyId)).toBe(true);
    const match = body.data.find((m) => m.id === createdPropertyId);
    expect(match?.distanceMeters).toBeLessThanOrEqual(50);
  });

  it('PostGIS 50m Deduplication: không báo trùng khi tọa độ cách > 50m', async () => {
    // 0.005 độ vĩ tuyến tương đương khoảng ~550 mét
    const farLat = baseLat + 0.005;
    const farLng = baseLng + 0.005;

    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/properties/check-duplicate`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        partnerId,
        propertyCategory: 'BOARDING_ROOM',
        exactLocation: {
          lat: farLat,
          lng: farLng,
        },
        radiusM: 50,
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{
      data: Array<{ id: string }>;
    }>();

    expect(body.data.some((m) => m.id === createdPropertyId)).toBe(false);
  });

  it('Tạo hạng phòng (Property Unit) thành công và liên kết đúng tài sản', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/properties/${createdPropertyId}/units`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        code: 'P.101',
        name: 'Phòng đơn lầu 1 có gác lửng',
        unitCategory: 'SINGLE_ROOM',
        floor: 1,
        areaM2: 25.5,
        maxOccupants: 2,
        standardRentPrice: 2_500_000,
        depositAmount: 2_500_000,
        electricityBillingMode: 'METER',
        electricityPricePerKwh: 3_500,
        waterBillingMode: 'PER_PERSON',
        waterPricePerPerson: 50_000,
        internetFee: 50_000,
        parkingFee: 0,
        serviceFee: 0,
        garbageFee: 20_000,
        furnishedLevel: 'BASIC',
        totalRoomCount: 5,
        availableRoomCount: 3,
        amenities: { wifi: true, airConditioner: true, mezzanine: true },
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{
      data: {
        id: string;
        propertyId: string;
        code: string;
        areaM2: number;
        standardRentPrice: number;
        availableRoomCount: number;
      };
    }>();

    expect(body.data.id).toBeTruthy();
    expect(body.data.propertyId).toBe(createdPropertyId);
    expect(body.data.code).toBe('P.101');
    expect(body.data.areaM2).toBe(25.5);
    expect(body.data.standardRentPrice).toBe(2_500_000);
    expect(body.data.availableRoomCount).toBe(3);
  });

  it('Quy tắc Unit: Số phòng trống không được vượt tổng số phòng', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/properties/${createdPropertyId}/units`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        code: 'P.102',
        name: 'Phòng lỗi',
        unitCategory: 'SINGLE_ROOM',
        areaM2: 20,
        totalRoomCount: 2,
        availableRoomCount: 5, // Lỗi: 5 > 2
        electricityBillingMode: 'STATE_RATE',
        waterBillingMode: 'INCLUDED',
      },
    });

    expect(response.statusCode).toBe(422);
  });
});
