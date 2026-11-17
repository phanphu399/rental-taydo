import { Param, SQL, StringChunk } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  GeoOutOfBoundsError,
  haversineDistanceM,
  toEwktPoint,
  toGeographyPoint,
  destinationPoint,
} from '../src/geo/coordinates.js';
import {
  OBFUSCATION_MAX_M,
  OBFUSCATION_MIN_M,
  deriveObfuscationUnitValues,
  isObfuscationDistanceValid,
  obfuscateLocation,
} from '../src/geo/obfuscation.js';

const SALT = 'unit-test-salt-at-least-32-bytes-long-ok';
const EPSILON = 0.5;

/** UUID v4 giả lập tất định từ chỉ số — không dùng thư viện ngoài. */
function fakeUuid(index: number): string {
  const hex = index.toString(16).padStart(12, '0');
  return `018f3f4a-0000-7000-8000-${hex}`;
}

/** Sinh điểm ngẫu nhiên tất định trong vùng Cần Thơ bằng LCG. */
function pseudoRandomPoint(seed: number): { lng: number; lat: number } {
  let state = seed % 2_147_483_647;
  const next = (): number => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
  const lng = 105.72 + next() * 0.1;
  const lat = 9.98 + next() * 0.08;
  return { lng, lat };
}

/** Kết xuất SQL fragment (drizzle) thành chuỗi `?` + danh sách tham số theo thứ tự. */
function renderSql(fragment: SQL): { text: string; params: unknown[] } {
  const params: unknown[] = [];

  const visit = (chunk: unknown): string => {
    if (typeof chunk === 'string') return chunk;
    if (chunk instanceof StringChunk) return chunk.value.join('');
    if (Array.isArray(chunk)) return chunk.map((item: unknown) => visit(item)).join('');
    if (chunk instanceof Param) {
      params.push(chunk.value);
      return '?';
    }
    if (chunk instanceof SQL) return chunk.queryChunks.map((item) => visit(item)).join('');
    // Giá trị nguyên thủy được drizzle giữ nguyên trong `queryChunks`.
    if (chunk !== null && (typeof chunk === 'number' || typeof chunk === 'boolean')) {
      params.push(chunk);
      return '?';
    }
    return '';
  };

  return { text: fragment.queryChunks.map((chunk) => visit(chunk)).join(''), params };
}

describe('haversineDistanceM', () => {
  it('trả 0 cho cùng một điểm', () => {
    const point = { lng: 105.7703, lat: 10.0301 };
    expect(haversineDistanceM(point, point)).toBeCloseTo(0, 5);
  });

  it('khoảng cách 1 độ vĩ độ xấp xỉ 111 km', () => {
    const distance = haversineDistanceM({ lng: 105.77, lat: 10 }, { lng: 105.77, lat: 11 });
    expect(distance).toBeGreaterThan(110_000);
    expect(distance).toBeLessThan(112_000);
  });
});

describe('destinationPoint', () => {
  it('đi về hướng bắc (bearing 0) tăng vĩ độ, không đổi kinh độ', () => {
    const origin = { lng: 105.7703, lat: 10.0301 };
    const destination = destinationPoint(origin, 150, 0);
    expect(destination.lat).toBeGreaterThan(origin.lat);
    expect(destination.lng).toBeCloseTo(origin.lng, 5);
  });

  it('đi về hướng đông (bearing π/2) tăng kinh độ, không đổi vĩ độ', () => {
    const origin = { lng: 105.7703, lat: 10.0301 };
    const destination = destinationPoint(origin, 150, Math.PI / 2);
    expect(destination.lng).toBeGreaterThan(origin.lng);
    expect(destination.lat).toBeCloseTo(origin.lat, 6);
  });

  it('khoảng cách quay lại đúng quãng đã đi', () => {
    const origin = { lng: 105.7703, lat: 10.0301 };
    for (const bearing of [0, 0.7, 2.1, 3.9, 5.5]) {
      const destination = destinationPoint(origin, 173.4, bearing);
      expect(haversineDistanceM(origin, destination)).toBeCloseTo(173.4, 1);
    }
  });
});

describe('toGeographyPoint — Luật 3 (thứ tự trục)', () => {
  it('EWKT đặt kinh độ trước vĩ độ', () => {
    // Đại học Cần Thơ: lat 10.0301, lng 105.7703
    expect(toEwktPoint(105.7703, 10.0301)).toBe('SRID=4326;POINT(105.7703 10.0301)');
  });

  it('từ chối tọa độ ngoài lãnh thổ Việt Nam', () => {
    expect(() => toEwktPoint(105.77, 51.5)).toThrow(GeoOutOfBoundsError);
    expect(() => toGeographyPoint(10.03, 105.77)).toThrow(GeoOutOfBoundsError);
  });

  it('tạo SQL fragment với ST_MakePoint(lng, lat) và tham số đúng thứ tự', () => {
    const fragment = toGeographyPoint(105.7703, 10.0301);
    const { text, params } = renderSql(fragment);

    expect(text).toContain('ST_MakePoint');
    expect(text).toContain('4326');
    expect(text).toContain('geography');
    // Luật 3: tham số phải là (kinh độ, vĩ độ) — 105.7703 trước 10.0301.
    expect(params).toEqual([105.7703, 10.0301]);
  });
});

describe('deriveObfuscationUnitValues', () => {
  it('tất định theo propertyId + salt', () => {
    const a = deriveObfuscationUnitValues(fakeUuid(1), SALT);
    const b = deriveObfuscationUnitValues(fakeUuid(1), SALT);
    expect(a).toEqual(b);
  });

  it('trả u1, u2 trong [0, 1)', () => {
    for (let i = 0; i < 200; i += 1) {
      const { u1, u2 } = deriveObfuscationUnitValues(fakeUuid(i), SALT);
      expect(u1).toBeGreaterThanOrEqual(0);
      expect(u1).toBeLessThan(1);
      expect(u2).toBeGreaterThanOrEqual(0);
      expect(u2).toBeLessThan(1);
    }
  });

  it('salt khác cho seed khác', () => {
    const a = deriveObfuscationUnitValues(fakeUuid(1), SALT);
    const b = deriveObfuscationUnitValues(fakeUuid(1), `${SALT}-khac`);
    expect(a).not.toEqual(b);
  });
});

describe('obfuscateLocation — bất biến khoảng cách [100m, 200m]', () => {
  it('10.000 property ngẫu nhiên: 100% khoảng cách nằm trong [100, 200]', () => {
    let checked = 0;
    for (let i = 0; i < 10_000; i += 1) {
      const exact = pseudoRandomPoint(i + 1);
      const result = obfuscateLocation({
        propertyId: fakeUuid(i),
        exactLng: exact.lng,
        exactLat: exact.lat,
        salt: SALT,
      });

      const distance = haversineDistanceM(exact, {
        lng: result.publicLng,
        lat: result.publicLat,
      });

      expect(distance).toBeGreaterThanOrEqual(OBFUSCATION_MIN_M - EPSILON);
      expect(distance).toBeLessThanOrEqual(OBFUSCATION_MAX_M + EPSILON);
      expect(result.radiusM).toBe(150);
      checked += 1;
    }
    expect(checked).toBe(10_000);
  });

  it('cùng property gọi 1.000 lần cho đúng một điểm', () => {
    const exact = { lng: 105.7703, lat: 10.0301 };
    const first = obfuscateLocation({
      propertyId: fakeUuid(42),
      exactLng: exact.lng,
      exactLat: exact.lat,
      salt: SALT,
    });

    for (let i = 0; i < 1_000; i += 1) {
      const next = obfuscateLocation({
        propertyId: fakeUuid(42),
        exactLng: exact.lng,
        exactLat: exact.lat,
        salt: SALT,
      });
      expect(next.publicLng).toBe(first.publicLng);
      expect(next.publicLat).toBe(first.publicLat);
    }
  });

  it('property khác nhau cho điểm public khác nhau', () => {
    const exact = { lng: 105.7703, lat: 10.0301 };
    const a = obfuscateLocation({
      propertyId: fakeUuid(1),
      exactLng: exact.lng,
      exactLat: exact.lat,
      salt: SALT,
    });
    const b = obfuscateLocation({
      propertyId: fakeUuid(2),
      exactLng: exact.lng,
      exactLat: exact.lat,
      salt: SALT,
    });
    expect(a.publicLng).not.toBe(b.publicLng);
    expect(a.publicLat).not.toBe(b.publicLat);
  });

  it('điểm public không bao giờ trùng điểm thật', () => {
    for (let i = 0; i < 1_000; i += 1) {
      const exact = pseudoRandomPoint(i + 7);
      const result = obfuscateLocation({
        propertyId: fakeUuid(i + 500),
        exactLng: exact.lng,
        exactLat: exact.lat,
        salt: SALT,
      });
      expect(result.publicLng === exact.lng && result.publicLat === exact.lat).toBe(false);
      expect(
        isObfuscationDistanceValid(exact, { lng: result.publicLng, lat: result.publicLat }),
      ).toBe(true);
    }
  });

  it('sai lệch khoảng cách công khai bị chặn trên 400 m (2 × 200 m)', () => {
    let maxError = 0;

    for (let i = 0; i < 500; i += 1) {
      const a = pseudoRandomPoint(i * 2 + 1);
      const b = pseudoRandomPoint(i * 2 + 2);
      const pa = obfuscateLocation({
        propertyId: fakeUuid(i * 2 + 1),
        exactLng: a.lng,
        exactLat: a.lat,
        salt: SALT,
      });
      const pb = obfuscateLocation({
        propertyId: fakeUuid(i * 2 + 2),
        exactLng: b.lng,
        exactLat: b.lat,
        salt: SALT,
      });

      const trueDistance = haversineDistanceM(a, b);
      const publicDistance = haversineDistanceM(
        { lng: pa.publicLng, lat: pa.publicLat },
        { lng: pb.publicLng, lat: pb.publicLat },
      );

      maxError = Math.max(maxError, Math.abs(publicDistance - trueDistance));
    }

    // Mỗi điểm lệch tối đa 200 m ⇒ khoảng cách giữa hai điểm công khai lệch
    // tối đa 400 m so với khoảng cách thật. Vượt ngưỡng này = lỗi thuật toán.
    expect(maxError).toBeLessThanOrEqual(2 * OBFUSCATION_MAX_M + EPSILON);
  });

  it('không để lộ khoảng cách thật khi hai tài sản rất gần nhau', () => {
    // Hai tài sản cách nhau ~14 m (cùng một hẻm). Nếu obfuscation yếu, khoảng cách
    // công khai cũng sẽ rất nhỏ và lộ ra rằng chúng cùng một khu.
    let closePairs = 0;
    let hiddenPairs = 0;

    for (let i = 0; i < 500; i += 1) {
      const a = pseudoRandomPoint(i + 1_000);
      const b = { lng: a.lng + 0.0001, lat: a.lat + 0.0001 };

      if (haversineDistanceM(a, b) > 30) continue;
      closePairs += 1;

      const pa = obfuscateLocation({
        propertyId: fakeUuid(i + 9_000),
        exactLng: a.lng,
        exactLat: a.lat,
        salt: SALT,
      });
      const pb = obfuscateLocation({
        propertyId: fakeUuid(i + 20_000),
        exactLng: b.lng,
        exactLat: b.lat,
        salt: SALT,
      });

      const publicDistance = haversineDistanceM(
        { lng: pa.publicLng, lat: pa.publicLat },
        { lng: pb.publicLng, lat: pb.publicLat },
      );
      if (publicDistance > OBFUSCATION_MIN_M) hiddenPairs += 1;
    }

    expect(closePairs).toBeGreaterThan(400);
    // Đo được ~0.83; ngưỡng 0.7 để không phụ thuộc vào một salt cụ thể.
    expect(hiddenPairs / closePairs).toBeGreaterThan(0.7);
  });

  it('thử hướng khác khi điểm rơi ra ngoài đất liền', () => {
    const exact = { lng: 105.7703, lat: 10.0301 };
    let calls = 0;
    const result = obfuscateLocation({
      propertyId: fakeUuid(9),
      exactLng: exact.lng,
      exactLat: exact.lat,
      salt: SALT,
      // Từ chối 3 hướng đầu, chấp nhận hướng thứ 4.
      isInsideLand: () => {
        calls += 1;
        return calls > 3;
      },
    });

    expect(result.retries).toBeGreaterThanOrEqual(3);
    expect(
      haversineDistanceM(exact, { lng: result.publicLng, lat: result.publicLat }),
    ).toBeGreaterThanOrEqual(OBFUSCATION_MIN_M - EPSILON);
  });

  it('ném lỗi khi mọi hướng đều rơi ra ngoài đất liền', () => {
    expect(() =>
      obfuscateLocation({
        propertyId: fakeUuid(10),
        exactLng: 105.7703,
        exactLat: 10.0301,
        salt: SALT,
        isInsideLand: () => false,
      }),
    ).toThrow(/đất liền/);
  });

  it('từ chối tọa độ đầu vào ngoài Việt Nam', () => {
    expect(() =>
      obfuscateLocation({
        propertyId: fakeUuid(11),
        exactLng: 10.03,
        exactLat: 105.77,
        salt: SALT,
      }),
    ).toThrow(GeoOutOfBoundsError);
  });
});
