import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

/** Định dạng bản mã: `v1:ivBase64:tagBase64:cipherBase64`. */
const CIPHER_VERSION = 'v1';
const IV_BYTES = 12;
const TAG_BYTES = 16;

export class PiiDecryptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PiiDecryptionError';
  }
}

/**
 * HMAC-SHA256 hex — dùng cho `phone_hash`, `email_hash`, `id_card_hash`, `ip_hash`.
 * Pepper bí mật phải >= 32 byte và không bao giờ commit (AGENTS.md mục 8.10).
 */
export function hmacHex(value: string, pepper: string): string {
  if (pepper.length < 16) {
    throw new Error('Pepper quá ngắn: cần tối thiểu 16 ký tự');
  }
  return createHmac('sha256', pepper).update(value, 'utf8').digest('hex');
}

/**
 * Băm số điện thoại đã chuẩn hóa (84XXXXXXXXX).
 * Không tự chuẩn hóa ở đây để tránh hai nơi cùng chuẩn hóa khác nhau.
 */
export function hashPhone(phoneNormalized: string, pepper: string): string {
  return hmacHex(phoneNormalized, pepper);
}

/** Đọc khóa AES-256 từ chuỗi base64; ném lỗi rõ ràng nếu sai độ dài. */
export function parseEncryptionKey(base64Key: string): Buffer {
  const key = Buffer.from(base64Key, 'base64');
  if (key.length !== 32) {
    throw new Error(`PII_ENCRYPTION_KEY phải là base64 của 32 byte, nhận được ${key.length} byte`);
  }
  return key;
}

/**
 * Mã hóa AES-256-GCM. Kết quả: `v1:iv:tag:ciphertext` (base64 từng phần).
 * `aad` tùy chọn để ràng buộc ngữ cảnh (ví dụ `partner:phone`).
 */
export function encryptPii(plaintext: string, base64Key: string, aad?: string): string {
  const key = parseEncryptionKey(base64Key);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  if (aad) cipher.setAAD(Buffer.from(aad, 'utf8'));

  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    CIPHER_VERSION,
    iv.toString('base64'),
    tag.toString('base64'),
    ciphertext.toString('base64'),
  ].join(':');
}

/** Giải mã AES-256-GCM. Ném `PiiDecryptionError` nếu sai khóa/tag/định dạng. */
export function decryptPii(payload: string, base64Key: string, aad?: string): string {
  const parts = payload.split(':');
  if (parts.length !== 4) {
    throw new PiiDecryptionError('Bản mã không đúng định dạng v1:iv:tag:cipher');
  }

  const [version, ivB64, tagB64, cipherB64] = parts;
  if (version !== CIPHER_VERSION) {
    throw new PiiDecryptionError(`Phiên bản mã hóa không hỗ trợ: ${String(version)}`);
  }
  if (!ivB64 || !tagB64 || !cipherB64) {
    throw new PiiDecryptionError('Bản mã thiếu thành phần');
  }

  const key = parseEncryptionKey(base64Key);
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');

  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new PiiDecryptionError('IV hoặc auth tag sai độ dài');
  }

  try {
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    if (aad) decipher.setAAD(Buffer.from(aad, 'utf8'));
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(Buffer.from(cipherB64, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    throw new PiiDecryptionError('Không thể giải mã: khóa sai hoặc dữ liệu bị sửa');
  }
}

/** So sánh chuỗi hash an toàn thời gian — tránh timing attack khi đối chiếu. */
export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** Sinh khóa AES-256 mới dạng base64 (tiện cho script setup). */
export function generateEncryptionKey(): string {
  return randomBytes(32).toString('base64');
}
