import { sql, type SQL } from 'drizzle-orm';

/** Bán kính Trái Đất theo WGS-84 (mét) — dùng chung cho mọi phép tính khoảng cách. */
export const EARTH_RADIUS_M = 6_371_008.8;

/** Lãnh thổ Việt Nam — ngoài khoảng này là lỗi dữ liệu, không phải "hơi lệch". */
export const VIETNAM_BOUNDS = {
  minLat: 8.0,
  maxLat: 24.0,
  minLng: 102.0,
  maxLng: 110.5,
} as const;

/** Sai số cho phép khi so khoảng cách (mét) do sai số float của công thức haversine. */
export const DISTANCE_EPSILON_M = 0.5;

export interface LngLat {
  lng: number;
  lat: number;
}

export class GeoOutOfBoundsError extends Error {
  constructor(
    public readonly lng: number,
    public readonly lat: number,
  ) {
    super(`Tọa độ ngoài lãnh thổ Việt Nam: lng=${lng}, lat=${lat}`);
    this.name = 'GeoOutOfBoundsError';
  }
}

/**
 * Kiểm tra tọa độ nằm trong lãnh thổ Việt Nam.
 * Thứ tự tham số là (lng, lat) — KHÔNG đảo (Luật 3).
 */
export function assertVietnamCoordinates(lng: number, lat: number): void {
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    throw new GeoOutOfBoundsError(lng, lat);
  }
  if (lat < VIETNAM_BOUNDS.minLat || lat > VIETNAM_BOUNDS.maxLat) {
    throw new GeoOutOfBoundsError(lng, lat);
  }
  if (lng < VIETNAM_BOUNDS.minLng || lng > VIETNAM_BOUNDS.maxLng) {
    throw new GeoOutOfBoundsError(lng, lat);
  }
}

/**
 * Tạo geography point cho PostGIS.
 * BẮT BUỘC `ST_MakePoint(longitude, latitude)` — (X, Y) = (lng, lat) (Luật 3).
 */
export function toGeographyPoint(lng: number, lat: number): SQL {
  assertVietnamCoordinates(lng, lat);
  return sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`;
}

/**
 * Biểu diễn EWKT để truyền qua driver khi không dùng SQL fragment.
 * `SRID=4326;POINT(lng lat)` — lng trước, lat sau.
 */
export function toEwktPoint(lng: number, lat: number): string {
  assertVietnamCoordinates(lng, lat);
  return `SRID=4326;POINT(${lng} ${lat})`;
}

const toRad = (deg: number): number => (deg * Math.PI) / 180;
const toDeg = (rad: number): number => (rad * 180) / Math.PI;

/**
 * Khoảng cách great-circle (mét) giữa hai điểm — công thức haversine.
 * Dùng để kiểm chứng khoảng cách obfuscation trong test.
 */
export function haversineDistanceM(a: LngLat, b: LngLat): number {
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLat = lat2 - lat1;
  const dLng = toRad(b.lng - a.lng);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Điểm đích khi đi từ (lng, lat) theo hướng `bearingRad` một quãng `distanceM`.
 * Công thức destination chuẩn (docs/02 mục 4.6.2).
 * Trả về (lng, lat) — KHÔNG đảo thứ tự.
 */
export function destinationPoint(origin: LngLat, distanceM: number, bearingRad: number): LngLat {
  const angular = distanceM / EARTH_RADIUS_M;
  const lat1 = toRad(origin.lat);
  const lng1 = toRad(origin.lng);

  const sinLat1 = Math.sin(lat1);
  const cosLat1 = Math.cos(lat1);
  const sinAngular = Math.sin(angular);
  const cosAngular = Math.cos(angular);

  const lat2 = Math.asin(sinLat1 * cosAngular + cosLat1 * sinAngular * Math.cos(bearingRad));
  const lng2 =
    lng1 +
    Math.atan2(Math.sin(bearingRad) * sinAngular * cosLat1, cosAngular - sinLat1 * Math.sin(lat2));

  return { lng: normalizeLongitude(toDeg(lng2)), lat: toDeg(lat2) };
}

/** Chuẩn hóa kinh độ về (-180, 180]. */
export function normalizeLongitude(lng: number): number {
  let value = lng;
  while (value > 180) value -= 360;
  while (value <= -180) value += 360;
  return value;
}

/** Làm tròn 6 chữ số thập phân (~0,1 m) trước khi lưu — tránh nhiễu float. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}
