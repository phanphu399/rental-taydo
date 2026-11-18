/**
 * Tên cookie theo docs/02 mục 4.3.1.
 * RFC 6265bis: Prefix `__Host-` yêu cầu cờ `Secure=true` và kết nối HTTPS.
 * Trong môi trường development/test chạy HTTP localhost, trình duyệt (Chrome, Edge)
 * sẽ tự động chặn và vứt bỏ cookie nếu có prefix `__Host-` mà không có cờ `Secure`.
 * Do đó, ở development/test dùng `rental_at` / `rental_rt`,
 * còn production/staging dùng `__Host-rental_at` / `__Host-rental_rt` chuẩn bảo mật cao nhất.
 */
const isProd =
  typeof process !== 'undefined' &&
  (process.env['NODE_ENV'] === 'production' || process.env['NODE_ENV'] === 'staging');

export const ACCESS_COOKIE = isProd ? '__Host-rental_at' : 'rental_at';
export const REFRESH_COOKIE = isProd ? '__Host-rental_rt' : 'rental_rt';
export const CSRF_COOKIE = 'rental_csrf';
export const CSRF_HEADER = 'x-csrf-token';
