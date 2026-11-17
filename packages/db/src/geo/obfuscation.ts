import { createHmac } from 'node:crypto';

import {
  GeoOutOfBoundsError,
  assertVietnamCoordinates,
  destinationPoint,
  haversineDistanceM,
  roundCoordinate,
  type LngLat,
} from './coordinates.js';

/** Bán kính hiển thị công khai quanh `public_location`. */
export const PUBLIC_RADIUS_M = 150;
export const OBFUSCATION_MIN_M = 100;
export const OBFUSCATION_MAX_M = 200;

export interface ObfuscateLocationInput {
  /** UUID của property/listing — đầu vào duy nhất bảo đảm tính tất định. */
  propertyId: string;
  exactLng: number;
  exactLat: number;
  /** Bí mật server-side (>= 32 byte); đổi salt ⇒ đổi toàn bộ public_location. */
  salt: string;
  /**
   * Callback tùy chọn kiểm tra điểm có nằm trên đất liền / trong polygon tỉnh.
   * Trả false ⇒ thuật toán thử hướng khác (tối đa 8 lần, mỗi lần lệch 15°,
   * giảm dần bán kính 10 m nhưng không xuống dưới 100 m).
   */
  isInsideLand?: (point: LngLat) => boolean;
}

export interface ObfuscatedLocation {
  publicLng: number;
  publicLat: number;
  radiusM: number;
  /** Khoảng cách thực tế giữa exact và public (mét) — luôn trong [100, 200]. */
  distanceM: number;
  /** Số lần phải thử lại hướng do rơi ra ngoài đất liền. */
  retries: number;
}

export class ObfuscationFailedError extends Error {
  constructor(propertyId: string) {
    super(`Không tìm được điểm public nằm trên đất liền cho property ${propertyId}`);
    this.name = 'ObfuscationFailedError';
  }
}

const TWO_PI = Math.PI * 2;

/**
 * Sinh `seed = HMAC-SHA256(salt, propertyId)` và tách thành `u1`, `u2` ∈ [0, 1).
 * Dùng HMAC thay vì hash thường để kẻ tấn công không thể đoán seed khi biết
 * `property_id` (điểm yếu của `hash(propertyId)` thuần).
 */
export function deriveObfuscationUnitValues(
  propertyId: string,
  salt: string,
): { u1: number; u2: number } {
  const digest = createHmac('sha256', salt).update(propertyId, 'utf8').digest();
  const u1 = digest.readUInt32BE(0) / 0x1_0000_0000;
  const u2 = digest.readUInt32BE(4) / 0x1_0000_0000;
  return { u1, u2 };
}

/**
 * Làm lệch tọa độ tất định theo docs/02 mục 4.6.2.
 *
 * - `d = 100 + 100 * sqrt(u1)` ⇒ phân bố đều theo diện tích vành khuyên.
 * - `bearing = 2π * u2`.
 * - Cùng `propertyId` + `salt` luôn cho cùng một điểm.
 * - Khoảng cách thực tế luôn nằm trong [100, 200].
 */
export function obfuscateLocation(input: ObfuscateLocationInput): ObfuscatedLocation {
  assertVietnamCoordinates(input.exactLng, input.exactLat);

  const { u1, u2 } = deriveObfuscationUnitValues(input.propertyId, input.salt);
  const baseDistance = OBFUSCATION_MIN_M + (OBFUSCATION_MAX_M - OBFUSCATION_MIN_M) * Math.sqrt(u1);
  const baseBearing = TWO_PI * u2;

  const origin: LngLat = { lng: input.exactLng, lat: input.exactLat };

  let distance = baseDistance;
  let bearing = baseBearing;
  let retries = 0;

  for (let attempt = 0; attempt <= 8; attempt += 1) {
    const candidate = destinationPoint(origin, distance, bearing);

    let inside = true;
    if (input.isInsideLand) {
      inside = input.isInsideLand(candidate);
    }

    if (inside) {
      assertVietnamCoordinates(candidate.lng, candidate.lat);
      const actualDistance = haversineDistanceM(origin, candidate);

      return {
        publicLng: roundCoordinate(candidate.lng),
        publicLat: roundCoordinate(candidate.lat),
        radiusM: PUBLIC_RADIUS_M,
        distanceM: actualDistance,
        retries,
      };
    }

    retries += 1;
    bearing = (bearing + Math.PI / 12) % TWO_PI;
    distance = Math.max(OBFUSCATION_MIN_M, distance - 10);
  }

  throw new ObfuscationFailedError(input.propertyId);
}

/** Kiểm tra một cặp exact/public có vi phạm bất biến khoảng cách không. */
export function isObfuscationDistanceValid(exact: LngLat, publicPoint: LngLat): boolean {
  const distance = haversineDistanceM(exact, publicPoint);
  return distance >= OBFUSCATION_MIN_M && distance <= OBFUSCATION_MAX_M;
}

export { GeoOutOfBoundsError };
export type { LngLat };
