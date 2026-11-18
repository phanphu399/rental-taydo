import type { CallHandler, ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { DomainError } from '../../src/common/errors/domain-error.js';
import { findForbiddenKey, PublicSerializationInterceptor } from '../../src/common/interceptors/public-serialization.interceptor.js';
import { slugify } from '../../src/geo/geo.utils.js';

function listener(): CallHandler {
  return { handle: () => of({ ok: true }) };
}

function context(): ExecutionContext {
  const request = {
    method: 'GET',
    url: '/api/v1/public/listings',
    cookies: {},
    headers: {},
    id: 'test-request',
  } as unknown as FastifyRequest;
  return {
    getHandler: () => function handler() {},
    getClass: () => class Controller {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('Public DTO leak guard', () => {
  it('phát hiện khóa cấm lồng nhau, kể cả camelCase', () => {
    expect(findForbiddenKey({ data: [{ exactLat: 10.03 }] })).toBe('$.data[0].exactLat');
    expect(findForbiddenKey({ ownerPhone: '0909' })).toBe('$.ownerPhone');
    expect(findForbiddenKey({ meta: { commissionRate: 0.5 } })).toBe('$.meta.commissionRate');
    expect(findForbiddenKey({ deep: { list: [{ totpSecret: 'x' }] } })).toBe(
      '$.deep.list[0].totpSecret',
    );
    expect(findForbiddenKey({ phone_hash: 'abc' })).toBe('$.phone_hash');
    expect(findForbiddenKey({ passwordHash: 'x' })).toBe('$.passwordHash');
    // Chi tiết mua bán từng làm 500 mọi tin SALE: allow-list mapper phải bỏ các khóa này.
    expect(findForbiddenKey({ saleDetails: { commissionType: null } })).toBe(
      '$.saleDetails.commissionType',
    );
    expect(findForbiddenKey({ rentalDetails: { listingId: 'x', note: 'nội bộ' } })).toBe(
      '$.rentalDetails.listingId',
    );
    expect(findForbiddenKey({ note: 'nội bộ' })).toBe('$.note');
  });

  it('không chặn payload công khai hợp lệ', () => {
    const payload = {
      data: [
        {
          id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
          title: 'Phòng trọ gần Đại học Y Dược',
          publicAddress: 'Đường Trần Nam Phú, Phường An Khánh',
          publicLat: 10.034512,
          publicLng: 105.773421,
          publicRadiusM: 150,
          priceAmount: 2_000_000,
          landmarks: [{ name: 'Đại học Y Dược Cần Thơ', slug: 'dai-hoc-y-duoc-can-tho', distanceM: 780 }],
        },
      ],
      meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    };
    expect(findForbiddenKey(payload)).toBeNull();
  });

  it('interceptor chặn response công khai có khóa cấm (fail closed)', async () => {
    const reflector = { getAllAndOverride: () => true } as unknown as Reflector;
    const interceptor = new PublicSerializationInterceptor(reflector);
    const handler: CallHandler = { handle: () => of({ data: { exact_lng: 105.7 } }) };

    await expect(firstValueFrom(interceptor.intercept(context(), handler))).rejects.toBeInstanceOf(
      DomainError,
    );
  });

  it('interceptor bỏ qua route nội bộ', async () => {
    const reflector = { getAllAndOverride: () => false } as unknown as Reflector;
    const interceptor = new PublicSerializationInterceptor(reflector);
    await expect(
      firstValueFrom(interceptor.intercept(context(), listener())),
    ).resolves.toEqual({ ok: true });
  });

  it('slugify bỏ dấu tiếng Việt và ký tự đặc biệt', () => {
    expect(slugify('Đại học Y Dược Cần Thơ')).toBe('dai-hoc-y-duoc-can-tho');
    expect(slugify('Chợ   An Thới -- 2026')).toBe('cho-an-thoi-2026');
  });
});
