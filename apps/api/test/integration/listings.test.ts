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

const COLLECTOR_EMAIL = 'fixture-listings-collector@taydo.local';
const MODERATOR_EMAIL = 'fixture-listings-moderator@taydo.local';
const PREFIX = '/api/v1';

let app: NestFastifyApplication;
let collectorId: string;
let moderatorId: string;
let collectorSession: TestSession;
let moderatorSession: TestSession;
let provinceId: string;
let districtId: string;
let wardId: string;
let partnerId: string;
let propertyId: string;
let unitId: string;
let landmarkSlug: string;

beforeAll(async () => {
  app = await createTestApp();
  collectorId = await ensureFixtureUser(COLLECTOR_EMAIL, 'SUPPLY_COLLECTOR');
  moderatorId = await ensureFixtureUser(MODERATOR_EMAIL, 'MODERATOR');

  collectorSession = await login(app, COLLECTOR_EMAIL);
  moderatorSession = await login(app, MODERATOR_EMAIL);

  const sql = sqlClient();
  // Soft-delete test properties from previous runs
  await sql`UPDATE properties SET deleted_at = now() WHERE name LIKE '%Listings Test Property%'`;

  const [ct] = await sql<{ id: string }[]>`SELECT id FROM provinces WHERE code = 'CT' LIMIT 1`;
  if (!ct) throw new Error('Không tìm thấy Cần Thơ');
  provinceId = ct.id;

  const [dist] = await sql<{ id: string }[]>`SELECT id FROM districts WHERE province_id = ${provinceId}::uuid LIMIT 1`;
  if (!dist) throw new Error('Không tìm thấy quận/huyện');
  districtId = dist.id;

  const [w] = await sql<{ id: string }[]>`SELECT id FROM wards WHERE district_id = ${districtId}::uuid LIMIT 1`;
  if (!w) throw new Error('Không tìm thấy phường/xã');
  wardId = w.id;

  // Lấy 1 landmark của Cần Thơ
  const [lm] = await sql<{ id: string; slug: string }[]>`
    SELECT id, slug FROM landmarks WHERE province_id = ${provinceId}::uuid AND is_active = true LIMIT 1
  `;
  if (lm) {
    landmarkSlug = lm.slug;
  }

  // Tạo partner fixture
  const uniquePhone = `0988${Math.floor(100000 + Math.random() * 900000)}`;
  const partnerRes = await app.inject({
    method: 'POST',
    url: `${PREFIX}/internal/partners`,
    headers: {
      cookie: collectorSession.cookieHeader,
      'x-csrf-token': collectorSession.csrfToken,
    },
    payload: {
      type: 'OWNER',
      fullName: 'Phạm Thị Cho Thuê',
      displayName: 'Trọ Gần Đại Học',
      phone: uniquePhone,
      provinceId,
    },
  });
  partnerId = partnerRes.json<{ data: { id: string } }>().data.id;

  // Tạo property
  const randLat = 10.030 + Math.random() * 0.05;
  const randLng = 105.770 + Math.random() * 0.05;
  const propRes = await app.inject({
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
      name: 'Listings Test Property',
      exactAddress: '456/12 Đường 3/2, Xuân Khánh, Ninh Kiều, Cần Thơ',
      exactLocation: { lat: randLat, lng: randLng },
    },
  });
  propertyId = propRes.json<{ data: { id: string } }>().data.id;

  // Tạo unit
  const unitRes = await app.inject({
    method: 'POST',
    url: `${PREFIX}/internal/properties/${propertyId}/units`,
    headers: {
      cookie: collectorSession.cookieHeader,
      'x-csrf-token': collectorSession.csrfToken,
    },
    payload: {
      code: 'L.101',
      name: 'Phòng test listings',
      unitCategory: 'SINGLE_ROOM',
      areaM2: 22,
      standardRentPrice: 2200000,
      electricityBillingMode: 'STATE_RATE',
      waterBillingMode: 'INCLUDED',
    },
  });
  unitId = unitRes.json<{ data: { id: string } }>().data.id;
});

afterAll(async () => {
  await resetFixtureUser(collectorId);
  await resetFixtureUser(moderatorId);
  await app.close();
});

describe('Phân hệ Tin đăng đa loại hình (ListingsModule)', () => {
  const publishedSlug = `tin-dang-can-tho-cong-khai-${Date.now()}`;
  let publishedListingId = '';

  it('BR-01: Tin cho thuê (RENT) bắt buộc phải trỏ tới một unit_id', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/listings`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        propertyId,
        // Thiếu unitId cho RENT
        listingType: 'RENT',
        propertyCategory: 'BOARDING_ROOM',
        title: 'Phòng trọ không gắn unit id sẽ bị chặn',
        slug: `phong-tro-loi-unit-${Date.now()}`,
        description: 'Mô tả chi tiết phòng trọ phải dài hơn 50 ký tự để thỏa mãn validation quy định.',
        priceAmount: 1800000,
        priceUnit: 'PER_MONTH',
        areaM2: 20,
        rentalDetails: {
          electricityBillingMode: 'STATE_RATE',
          waterBillingMode: 'INCLUDED',
        },
      },
    });

    expect(response.statusCode).toBe(422);
  });

  it('BR-02: BOARDING_ROOM chỉ đi với giao dịch RENT (không cho phép SALE)', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/listings`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        propertyId,
        listingType: 'SALE', // Sai: BOARDING_ROOM không thể là SALE
        propertyCategory: 'BOARDING_ROOM',
        title: 'Bán phòng trọ là sai quy tắc nghiệp vụ BR-02',
        slug: `ban-phong-tro-sai-br02-${Date.now()}`,
        description: 'Mô tả chi tiết phòng trọ phải dài hơn 50 ký tự để thỏa mãn validation quy định.',
        priceAmount: 1800000,
        priceUnit: 'TOTAL',
        areaM2: 20,
        saleDetails: {
          direction: 'SE',
          legalStatus: 'SO_HONG',
        },
      },
    });

    expect(response.statusCode).toBe(422);
  });

  it('Tạo tin RENT hợp lệ, submit và duyệt để đưa lên Feed công khai', async () => {
    // 1. Tạo tin
    const createRes = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/listings`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        propertyId,
        unitId,
        listingType: 'RENT',
        propertyCategory: 'BOARDING_ROOM',
        title: 'Phòng trọ cao cấp ngay trung tâm Ninh Kiều Cần Thơ',
        slug: publishedSlug,
        description: 'Phòng trọ cao cấp đầy đủ nội thất, camera an ninh 24/7, chỗ để xe rộng rãi thoáng mát.',
        priceAmount: 2200000,
        priceUnit: 'PER_MONTH',
        areaM2: 22,
        rentalDetails: {
          electricityBillingMode: 'STATE_RATE',
          waterBillingMode: 'INCLUDED',
          internetFee: 50000,
          parkingFee: 0,
          serviceFee: 0,
          garbageFee: 20000,
          minLeaseMonths: 6,
          maxOccupants: 2,
        },
      },
    });
    expect(createRes.statusCode).toBe(201);
    publishedListingId = createRes.json<{ data: { id: string } }>().data.id;

    // 2. Submit tin
    const submitRes = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/listings/${publishedListingId}/submit`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
    });
    expect(submitRes.statusCode).toBe(201);

    // 3. Moderator duyệt
    const approveRes = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/moderation/${publishedListingId}/decision`,
      headers: {
        cookie: moderatorSession.cookieHeader,
        'x-csrf-token': moderatorSession.csrfToken,
      },
      payload: {
        action: 'APPROVE',
        note: 'Duyệt công khai',
      },
    });
    expect(approveRes.statusCode).toBe(201);
  });

  it('Public Listings API: Chỉ trả về tin có status PUBLISHED', async () => {
    const response = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/listings`,
    });

    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: Array<{ slug: string; title: string }> }>();
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data.some((l) => l.slug === publishedSlug)).toBe(true);
  });

  it('Public Listings API: Tìm kiếm tin theo bán kính quanh Điểm mốc (landmarkSlug)', async () => {
    if (!landmarkSlug) return;
    const response = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/listings?landmarkSlug=${landmarkSlug}&radiusM=15000`,
    });

    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: Array<{ slug: string; title: string }> }>();
    expect(findForbiddenKey(body)).toBeNull();
  });

  it('Public Listings API: Lấy chi tiết tin theo slug (/public/listings/:slug)', async () => {
    const response = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/listings/${publishedSlug}`,
    });

    expect(response.statusCode).toBe(200);
    const body = response.json<{
      data: {
        id: string;
        title: string;
        slug: string;
        publicAddress: string;
        publicLocation: { lat: number; lng: number };
        publicRadiusM: number;
        priceAmount: number;
      };
    }>();

    expect(body.data.slug).toBe(publishedSlug);
    expect(body.data.priceAmount).toBe(2200000);
    expect(body.data.publicLocation).toBeDefined();
    expect(body.data.publicRadiusM).toBe(150);
  });

  it('LUẬT 1 & LUẬT 2: Quét toàn bộ payload public đảm bảo tuyệt đối KHÔNG rò rỉ khóa cấm và PII', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/listings`,
    });
    expect(listRes.statusCode).toBe(200);
    expect(findForbiddenKey(listRes.json())).toBeNull();

    const detailRes = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/listings/${publishedSlug}`,
    });
    expect(detailRes.statusCode).toBe(200);
    const detailJson = detailRes.json();
    expect(findForbiddenKey(detailJson)).toBeNull();

    // Khẳng định chắc chắn không có các trường nội bộ
    const str = JSON.stringify(detailJson);
    expect(str).not.toContain('exact_location');
    expect(str).not.toContain('exact_lat');
    expect(str).not.toContain('exact_lng');
    expect(str).not.toContain('exact_address');
    expect(str).not.toContain('owner_phone');
    expect(str).not.toContain('broker_phone');
    expect(str).not.toContain('partner_id');
    expect(str).not.toContain('commission');
    expect(str).not.toContain('phone_hash');
    expect(str).not.toContain('phone_encrypted');
  });
});
