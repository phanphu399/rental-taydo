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

const COLLECTOR_EMAIL = 'fixture-mod-collector@taydo.local';
const MODERATOR_1_EMAIL = 'fixture-mod-reviewer1@taydo.local';
const MODERATOR_2_EMAIL = 'fixture-mod-reviewer2@taydo.local';
const PREFIX = '/api/v1';

let app: NestFastifyApplication;
let collectorId: string;
let moderator1Id: string;
let moderator2Id: string;
let collectorSession: TestSession;
let moderator1Session: TestSession;
let provinceId: string;
let districtId: string;
let wardId: string;
let partnerId: string;
let propertyId: string;
let unitId: string;

beforeAll(async () => {
  app = await createTestApp();
  collectorId = await ensureFixtureUser(COLLECTOR_EMAIL, 'SUPPLY_COLLECTOR');
  moderator1Id = await ensureFixtureUser(MODERATOR_1_EMAIL, 'MODERATOR');
  moderator2Id = await ensureFixtureUser(MODERATOR_2_EMAIL, 'MODERATOR');

  collectorSession = await login(app, COLLECTOR_EMAIL);
  moderator1Session = await login(app, MODERATOR_1_EMAIL);

  const sql = sqlClient();
  await sql`
    UPDATE properties
    SET deleted_at = now()
    WHERE name LIKE '%Kiểm Duyệt Test%' OR name LIKE '%Biệt thự Độc Bản%'
  `;

  const [ct] = await sql<{ id: string }[]>`SELECT id FROM provinces WHERE code = 'CT' LIMIT 1`;
  if (!ct) throw new Error('Không tìm thấy tỉnh Cần Thơ');
  provinceId = ct.id;

  const [dist] = await sql<{ id: string }[]>`SELECT id FROM districts WHERE province_id = ${provinceId}::uuid LIMIT 1`;
  if (!dist) throw new Error('Không tìm thấy quận/huyện');
  districtId = dist.id;

  const [w] = await sql<{ id: string }[]>`SELECT id FROM wards WHERE district_id = ${districtId}::uuid LIMIT 1`;
  if (!w) throw new Error('Không tìm thấy phường/xã');
  wardId = w.id;

  // Tạo partner & property & unit làm fixture cho moderation
  const uniquePhone = `0977${Math.floor(100000 + Math.random() * 900000)}`;
  const partnerRes = await app.inject({
    method: 'POST',
    url: `${PREFIX}/internal/partners`,
    headers: {
      cookie: collectorSession.cookieHeader,
      'x-csrf-token': collectorSession.csrfToken,
    },
    payload: {
      type: 'OWNER',
      fullName: 'Võ Thị Kiểm Duyệt',
      displayName: 'Khu Trọ Kiểm Duyệt',
      phone: uniquePhone,
      provinceId,
    },
  });
  partnerId = partnerRes.json<{ data: { id: string } }>().data.id;

  const randOffset = 0.25 + Math.random() * 0.1;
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
      name: 'Nhà trọ Kiểm Duyệt Test',
      exactAddress: '789 Đường 3/2, Xuân Khánh, Ninh Kiều, Cần Thơ',
      exactLocation: { lat: 10.035 + randOffset, lng: 105.775 + randOffset },
    },
  });
  if (propRes.statusCode !== 201) {
    throw new Error(`Tạo property thất bại: ${propRes.statusCode} - ${propRes.body}`);
  }
  propertyId = propRes.json<{ data: { id: string } }>().data.id;

  const unitRes = await app.inject({
    method: 'POST',
    url: `${PREFIX}/internal/properties/${propertyId}/units`,
    headers: {
      cookie: collectorSession.cookieHeader,
      'x-csrf-token': collectorSession.csrfToken,
    },
    payload: {
      code: 'M.101',
      name: 'Phòng test duyệt',
      unitCategory: 'SINGLE_ROOM',
      areaM2: 20,
      standardRentPrice: 2000000,
      electricityBillingMode: 'STATE_RATE',
      waterBillingMode: 'INCLUDED',
    },
  });
  unitId = unitRes.json<{ data: { id: string } }>().data.id;
});

afterAll(async () => {
  await resetFixtureUser(collectorId);
  await resetFixtureUser(moderator1Id);
  await resetFixtureUser(moderator2Id);
  await app.close();
});

describe('Phân hệ Kiểm duyệt chéo & Vòng đời tin (ModerationModule)', () => {
  let listingId = '';
  const listingSlug = `phong-tro-test-duyet-${Date.now()}`;

  it('Collector tạo tin DRAFT và submit sang PENDING_REVIEW', async () => {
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
        title: 'Phòng trọ sinh viên tiện nghi gần Đại học Cần Thơ',
        slug: listingSlug,
        description: 'Phòng sạch đẹp, thoáng mát, an ninh tốt, giờ giấc tự do, có gác lửng và toilet riêng.',
        priceAmount: 2000000,
        priceUnit: 'PER_MONTH',
        areaM2: 20,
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
    listingId = createRes.json<{ data: { id: string; status: string } }>().data.id;
    expect(createRes.json<{ data: { status: string } }>().data.status).toBe('DRAFT');

    // Submit tin sang PENDING_REVIEW
    const submitRes = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/listings/${listingId}/submit`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
    });
    expect(submitRes.statusCode).toBe(201);
    expect(submitRes.json<{ data: { status: string } }>().data.status).toBe('PENDING_REVIEW');
  });

  it('LUẬT 4: Người tạo tin tuyệt đối KHÔNG được tự duyệt tin của chính mình (403 SELF_APPROVAL_FORBIDDEN)', async () => {
    // Gán role MODERATOR cho chính collectorId để kiểm tra hệ thống chặn ở tầng Service
    const sql = sqlClient();
    await sql`
      INSERT INTO user_roles (user_id, role_id)
      SELECT ${collectorId}::uuid, id FROM roles WHERE code = 'MODERATOR'
      ON CONFLICT DO NOTHING
    `;
    const collectorModSession = await login(app, COLLECTOR_EMAIL);

    const approveRes = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/moderation/${listingId}/decision`,
      headers: {
        cookie: collectorModSession.cookieHeader,
        'x-csrf-token': collectorModSession.csrfToken,
      },
      payload: {
        action: 'APPROVE',
        note: 'Tôi tự duyệt tin của tôi',
      },
    });

    // Bắt buộc 403 SELF_APPROVAL_FORBIDDEN theo Luật 4 của AGENTS.md
    expect(approveRes.statusCode).toBe(403);
    const body = approveRes.json<{ error: { code: string } }>();
    expect(body.error.code).toBe('SELF_APPROVAL_FORBIDDEN');
  });

  it('Moderator độc lập duyệt tin: chuyển PUBLISHED, tính đúng TTL 7 ngày (BOARDING_ROOM) và ghi log', async () => {
    const approveRes = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/moderation/${listingId}/decision`,
      headers: {
        cookie: moderator1Session.cookieHeader,
        'x-csrf-token': moderator1Session.csrfToken,
      },
      payload: {
        action: 'APPROVE',
        note: 'Tin đầy đủ thông tin, đạt tiêu chuẩn chất lượng',
      },
    });

    expect(approveRes.statusCode).toBe(201);

    // Kiểm tra thông tin listing đã PUBLISHED và tính đúng TTL
    const listingRes = await app.inject({
      method: 'GET',
      url: `${PREFIX}/internal/listings/${listingId}`,
      headers: {
        cookie: moderator1Session.cookieHeader,
      },
    });
    expect(listingRes.statusCode).toBe(200);
    const listing = listingRes.json<{
      data: {
        status: string;
        publishedAt: string | null;
        verifiedAt: string | null;
        expiresAt: string | null;
      };
    }>().data;

    expect(listing.status).toBe('PUBLISHED');
    expect(listing.publishedAt).toBeTruthy();
    expect(listing.verifiedAt).toBeTruthy();
    expect(listing.expiresAt).toBeTruthy();

    // TTL của BOARDING_ROOM là 7 ngày
    const verifiedTime = new Date(listing.verifiedAt!).getTime();
    const expiresTime = new Date(listing.expiresAt!).getTime();
    const diffDays = Math.round((expiresTime - verifiedTime) / (1000 * 60 * 60 * 24));
    expect(diffDays).toBe(7);

    // Kiểm tra lịch sử moderation_logs
    const logsRes = await app.inject({
      method: 'GET',
      url: `${PREFIX}/internal/moderation/${listingId}/logs`,
      headers: {
        cookie: moderator1Session.cookieHeader,
      },
    });
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{ data: Array<{ action: string; toStatus: string; actorId: string }> }>().data;
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]?.action).toBe('APPROVE');
    expect(logs[0]?.toStatus).toBe('PUBLISHED');
    expect(logs[0]?.actorId).toBe(moderator1Id);
  });

  it('Giao dịch SALE >= 10 tỷ yêu cầu người duyệt thứ hai độc lập (Dual Approval)', async () => {
    // Tạo property SALE
    const randOffset = Math.random() * 0.04 + 0.01;
    const salePropRes = await app.inject({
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
        propertyCategory: 'SALE_TRANSFER',
        name: 'Biệt thự Độc Bản Cần Thơ 15 Tỷ',
        exactAddress: '999 Đường Nguyễn Văn Cừ, An Khánh, Ninh Kiều, Cần Thơ',
        exactLocation: { lat: 10.04 + randOffset, lng: 105.76 + randOffset },
      },
    });
    const salePropId = salePropRes.json<{ data: { id: string } }>().data?.id;
    expect(salePropRes.statusCode).toBe(201);

    // Tạo listing SALE 15 tỷ
    const saleListingRes = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/listings`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        propertyId: salePropId,
        listingType: 'SALE',
        propertyCategory: 'SALE_TRANSFER',
        title: 'Bán biệt thự sân vườn mặt tiền Nguyễn Văn Cừ 15 tỷ',
        slug: `biet-thu-nguyen-van-cu-${Date.now()}`,
        description: 'Biệt thự sang trọng, nội thất cao cấp, diện tích đất rộng rãi, vị trí đắc địa.',
        priceAmount: 15_000_000_000, // 15 tỷ >= 10 tỷ
        priceUnit: 'TOTAL',
        areaM2: 250,
        saleDetails: {
          landAreaM2: 250,
          floorAreaM2: 500,
          direction: 'SE',
          legalStatus: 'SO_HONG',
          planningStatus: 'CLEAR',
        },
      },
    });
    expect(saleListingRes.statusCode).toBe(201);
    const saleListingId = saleListingRes.json<{ data: { id: string } }>().data.id;

    // Submit tin
    await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/listings/${saleListingId}/submit`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
    });

    // Duyệt mà không có secondApproverId -> 422 DUAL_APPROVAL_REQUIRED
    const singleApproveRes = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/moderation/${saleListingId}/decision`,
      headers: {
        cookie: moderator1Session.cookieHeader,
        'x-csrf-token': moderator1Session.csrfToken,
      },
      payload: {
        action: 'APPROVE',
        note: 'Duyệt 1 người xem sao',
      },
    });
    expect(singleApproveRes.statusCode).toBe(422);
    expect(singleApproveRes.json<{ error: { code: string } }>().error.code).toBe('DUAL_APPROVAL_REQUIRED');

    // Duyệt có secondApproverId hợp lệ độc lập (moderator2Id) -> 201 OK
    const dualApproveRes = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/moderation/${saleListingId}/decision`,
      headers: {
        cookie: moderator1Session.cookieHeader,
        'x-csrf-token': moderator1Session.csrfToken,
      },
      payload: {
        action: 'APPROVE',
        secondApproverId: moderator2Id,
        note: 'Đã thẩm định pháp lý và có xác nhận của kiểm duyệt viên thứ hai',
      },
    });
    expect(dualApproveRes.statusCode).toBe(201);
  });
});
