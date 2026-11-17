import { normalizeVietnamesePhone } from '@rental-taydo/shared-types';

import { encryptPii, hashPhone } from './pii.js';

export interface PreparedPhone {
  /** Dạng chuẩn hóa `84XXXXXXXXX`, dùng để băm. */
  normalized: string;
  /** 4 số cuối để hiển thị nhận diện. */
  last4: string;
  /** HMAC-SHA256(normalized, pepper). */
  hash: string;
  /** AES-256-GCM(normalized) — chỉ giải mã qua contact-reveal. */
  encrypted: string;
}

export class InvalidPhoneError extends Error {
  constructor(public readonly reason: string) {
    super(`Số điện thoại không hợp lệ: ${reason}`);
    this.name = 'InvalidPhoneError';
  }
}

/**
 * Chuẩn hóa + băm + mã hóa số điện thoại trong một bước.
 * Không bao giờ lưu plaintext vào DB (AGENTS.md mục 6.10).
 */
export function preparePhone(
  raw: string,
  pepper: string,
  encryptionKeyBase64: string,
): PreparedPhone {
  const result = normalizeVietnamesePhone(raw);
  if (!result.ok) {
    throw new InvalidPhoneError(result.reason);
  }
  return {
    normalized: result.value,
    last4: result.last4,
    hash: hashPhone(result.value, pepper),
    encrypted: encryptPii(result.value, encryptionKeyBase64, 'phone'),
  };
}

/** Chỉ băm — dùng khi cần tra cứu (ví dụ tìm lead trùng) mà không cần ciphertext. */
export function hashNormalizedPhone(phoneNormalized: string, pepper: string): string {
  return hashPhone(phoneNormalized, pepper);
}
