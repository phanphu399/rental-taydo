import { createHash, createHmac, randomBytes } from 'node:crypto';

/** Token opaque 256-bit dạng base64url cho refresh token và mã CSRF. */
export function randomOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/** SHA-256 hex — dùng để đối chiếu token không lưu plaintext. */
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/**
 * Hash refresh token kèm pepper (AGENTS.md mục 5.5): SHA-256 có pepper.
 * Không dùng HMAC trực tiếp lên token thô ở nơi khác để tránh lệch hợp đồng.
 */
export function hashRefreshToken(token: string, pepper: string): string {
  return createHmac('sha256', pepper).update(token, 'utf8').digest('hex');
}
