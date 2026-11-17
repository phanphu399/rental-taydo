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

const ADMIN_EMAIL = 'fixture-partners-admin@taydo.local';
const COLLECTOR_EMAIL = 'fixture-partners-collector@taydo.local';
const PREFIX = '/api/v1';

let app: NestFastifyApplication;
let adminId: string;
let collectorId: string;
let adminSession: TestSession;
let collectorSession: TestSession;
let provinceId: string;
let districtId: string;
let wardId: string;

beforeAll(async () => {
  app = await createTestApp();
  adminId = await ensureFixtureUser(ADMIN_EMAIL, 'ADMIN');
  collectorId = await ensureFixtureUser(COLLECTOR_EMAIL, 'SUPPLY_COLLECTOR');
  adminSession = await login(app, ADMIN_EMAIL);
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
});

afterAll(async () => {
  await resetFixtureUser(adminId);
  await resetFixtureUser(collectorId);
  await app.close();
});

describe('Phân hệ Đối tác nguồn cung (PartnersModule)', () => {
  const uniquePhone = `0909${Math.floor(100000 + Math.random() * 900000)}`;
  let partnerId = '';

  it('Collector tạo đối tác Chủ nhà (OWNER) thành công và số điện thoại được che', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/partners`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        type: 'OWNER',
        fullName: 'Nguyễn Văn Chủ Nhà',
        displayName: 'Chú Bảy Ninh Kiều',
        phone: uniquePhone,
        provinceId,
        districtId,
        wardId,
        address: '123 Đường 30/4, Hưng Lợi, Ninh Kiều, Cần Thơ',
        source: 'FIELD_VISIT',
        notes: 'Chủ nhà thân thiện, có 20 phòng trọ',
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{ data: { id: string; code: string; phone: string; phoneLast4: string } }>();
    expect(body.data.id).toBeTruthy();
    partnerId = body.data.id;
    expect(body.data.code).toMatch(/^PT-\d{4}-\d{6}$/);
    expect(body.data.phoneLast4).toBe(uniquePhone.slice(-4));
    // Mặc định đối với collector không có partner:read:full, số điện thoại phải được che
    expect(body.data.phone).toContain('******');
  });

  it('Kiểm tra chống trùng đối tác bằng phone_hash (check-duplicate)', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/partners/check-duplicate`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        phone: uniquePhone,
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{ data: { isDuplicate: boolean; partner: { id: string; code: string; displayName: string } | null } }>();
    expect(body.data.isDuplicate).toBe(true);
    expect(body.data.partner?.id).toBe(partnerId);
  });

  it('Tạo đối tác trùng số điện thoại bị từ chối với mã 409', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `${PREFIX}/internal/partners`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        type: 'OWNER',
        fullName: 'Nguyễn Văn Chủ Nhà 2',
        displayName: 'Chú Bảy Chi Nhánh 2',
        phone: uniquePhone,
        provinceId,
      },
    });

    expect(response.statusCode).toBe(409);
    const errorBody = response.json<{ error: { code: string } }>();
    expect(errorBody.error.code).toBe('PARTNER_DUPLICATE_PHONE');
  });

  it('Collector cập nhật thông tin đối tác do mình tạo', async () => {
    const response = await app.inject({
      method: 'PATCH',
      url: `${PREFIX}/internal/partners/${partnerId}`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        displayName: 'Chú Bảy Trọ Sinh Viên',
        notes: 'Đã cập nhật thêm số tài khoản ngân hàng',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: { displayName: string; notes: string } }>();
    expect(body.data.displayName).toBe('Chú Bảy Trọ Sinh Viên');
    expect(body.data.notes).toBe('Đã cập nhật thêm số tài khoản ngân hàng');
  });

  it('Collector bình thường không được tự ý sửa hoa hồng đối tác (chỉ ADMIN)', async () => {
    const response = await app.inject({
      method: 'PATCH',
      url: `${PREFIX}/internal/partners/${partnerId}`,
      headers: {
        cookie: collectorSession.cookieHeader,
        'x-csrf-token': collectorSession.csrfToken,
      },
      payload: {
        commission: {
          type: 'PERCENT_FIRST_MONTH',
          value: 50,
        },
      },
    });

    expect(response.statusCode).toBe(403);
    const errorBody = response.json<{ error: { code: string } }>();
    expect(errorBody.error.code).toBe('COMMISSION_UPDATE_FORBIDDEN');
  });

  it('Admin có thể cập nhật hoa hồng cho đối tác', async () => {
    const response = await app.inject({
      method: 'PATCH',
      url: `${PREFIX}/internal/partners/${partnerId}`,
      headers: {
        cookie: adminSession.cookieHeader,
        'x-csrf-token': adminSession.csrfToken,
      },
      payload: {
        commission: {
          type: 'PERCENT_FIRST_MONTH',
          value: 50,
        },
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: { commissionType: string; commissionValue: number } }>();
    expect(body.data.commissionType).toBe('PERCENT_FIRST_MONTH');
    expect(body.data.commissionValue).toBe(50);
  });

  it('Danh sách đối tác nội bộ có hỗ trợ lọc theo tỉnh và từ khóa', async () => {
    const response = await app.inject({
      method: 'GET',
      url: `${PREFIX}/internal/partners?provinceId=${provinceId}&search=Chú+Bảy`,
      headers: {
        cookie: collectorSession.cookieHeader,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: Array<{ id: string; displayName: string }>; meta: { total: number } }>();
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data.some((p) => p.id === partnerId)).toBe(true);
  });

  it('Admin xóa mềm đối tác khi chưa gắn tài sản', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: `${PREFIX}/internal/partners/${partnerId}`,
      headers: {
        cookie: adminSession.cookieHeader,
        'x-csrf-token': adminSession.csrfToken,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: { success: boolean } }>();
    expect(body.data.success).toBe(true);

    // Truy vấn lại không thấy nữa (đã xóa mềm)
    const getRes = await app.inject({
      method: 'GET',
      url: `${PREFIX}/internal/partners/${partnerId}`,
      headers: {
        cookie: adminSession.cookieHeader,
      },
    });
    expect(getRes.statusCode).toBe(404);
  });

  it('Bảo mật: Không có endpoint public nào rò rỉ dữ liệu đối tác', async () => {
    const publicRes = await app.inject({
      method: 'GET',
      url: `${PREFIX}/public/listings`,
    });
    expect(publicRes.statusCode).toBe(200);
    const body = publicRes.json();
    expect(findForbiddenKey(body)).toBeNull();
  });
});
