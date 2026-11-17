/**
 * Hằng số nghiệp vụ dùng chung giữa backend, web và admin.
 * Mọi giá trị ở đây phải khớp với docs/01 và docs/03.
 */

/** Hạn claim lead: 24 giờ. */
export const LEAD_CLAIM_HOURS = 24;

/** Bán kính vòng tròn công khai quanh public_location. */
export const PUBLIC_RADIUS_M = 150;

/** Khoảng cách làm lệch tọa độ tất định. */
export const OBFUSCATION_MIN_M = 100;
export const OBFUSCATION_MAX_M = 200;

/** TTL xác minh tin theo dòng sản phẩm (ngày). */
export const LISTING_TTL_DAYS = {
  BOARDING_ROOM: 7,
  APARTMENT_HOUSE: 10,
  COMMERCIAL_SPACE: 10,
  SALE_TRANSFER: 10,
} as const;

/** Giới hạn tọa độ lãnh thổ Việt Nam. */
export const VIETNAM_BOUNDS = {
  minLat: 8.0,
  maxLat: 24.0,
  minLng: 102.0,
  maxLng: 110.5,
} as const;

/** Tên bucket lưu trữ, dùng chung cho API, worker, seed và MinIO init. */
export const STORAGE_BUCKETS = {
  public: 'taydo-public-media',
  private: 'taydo-private-docs',
} as const;

/** Giới hạn hạn mức reveal số điện thoại. */
export const CONTACT_REVEAL_LIMITS = {
  perHour: 30,
  perDay: 200,
  minReasonLength: 10,
} as const;

/** Kích thước variant ảnh. */
export const MEDIA_VARIANTS = {
  thumb: 400,
  detail: 1200,
  og: { width: 1200, height: 630 },
} as const;

export * from './enums.js';
export * from './api.js';
export * from './commission.js';
export * from './phone.js';
