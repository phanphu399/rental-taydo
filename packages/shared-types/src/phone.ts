/**
 * Chuẩn hóa số điện thoại Việt Nam về dạng `84XXXXXXXXX` (11 chữ số, không dấu +).
 * Chấp nhận: 0901234567, +84901234567, 84901234567, 090 123 4567, 090.123.4567.
 * Không đoán số sai độ dài: trả lỗi để tầng gọi quyết định.
 */
export type NormalizedPhone =
  | { ok: true; value: string; last4: string }
  | { ok: false; reason: 'EMPTY' | 'INVALID_CHARS' | 'INVALID_LENGTH' | 'INVALID_PREFIX' };

const ALLOWED_CHARS = /^[0-9+\s.\-()]+$/;

export function normalizeVietnamesePhone(input: string): NormalizedPhone {
  const trimmed = input.trim();
  if (trimmed.length === 0) return { ok: false, reason: 'EMPTY' };
  if (!ALLOWED_CHARS.test(trimmed)) return { ok: false, reason: 'INVALID_CHARS' };

  let digits = trimmed.replace(/[^\d]/g, '');

  if (digits.startsWith('84')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  // Đầu số di động Việt Nam sau khi bỏ 0/84: 3, 5, 7, 8, 9 và tổng 9 chữ số.
  if (digits.length !== 9) return { ok: false, reason: 'INVALID_LENGTH' };
  if (!/^[35789]/.test(digits)) return { ok: false, reason: 'INVALID_PREFIX' };

  const value = `84${digits}`;
  return { ok: true, value, last4: digits.slice(-4) };
}

/** Kiểm tra nhanh, dùng trong Zod refine. */
export function isValidVietnamesePhone(input: string): boolean {
  return normalizeVietnamesePhone(input).ok;
}

/** Che số để hiển thị/log: 0918***789. */
export function maskPhone(input: string): string {
  const normalized = normalizeVietnamesePhone(input);
  if (!normalized.ok) return '***';
  const local = `0${normalized.value.slice(2)}`;
  return `${local.slice(0, 4)}***${local.slice(-3)}`;
}
