import { describe, expect, it } from 'vitest';

import {
  base32Decode,
  base32Encode,
  buildOtpAuthUrl,
  generateRecoveryCode,
  generateTotpSecret,
  hashRecoveryCode,
  normalizeRecoveryCode,
  totpCodeForCounter,
  totpCounter,
  verifyTotp,
} from '../../src/common/security/totp.js';

describe('TOTP', () => {
  it('base32 encode/decode roundtrip giữ nguyên byte', () => {
    const bytes = Buffer.from([0x00, 0x01, 0x7f, 0x80, 0xff, 0xde, 0xad, 0xbe, 0xef]);
    const encoded = base32Encode(bytes);
    expect(base32Decode(encoded).equals(bytes)).toBe(true);
  });

  it('secret sinh ra dài 160-bit và chỉ chứa ký tự base32', () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    expect(base32Decode(secret).length).toBe(20);
  });

  it('mã RFC 6238 khớp vector kiểm thử đã biết', () => {
    // RFC 6238 dùng secret ASCII "12345678901234567890", mã 8 chữ số.
    const secret = base32Encode(Buffer.from('12345678901234567890', 'utf8'));
    const counter = Math.floor(59 / 30);
    const code = totpCodeForCounter(secret, counter);
    // 6 chữ số cuối của giá trị 8 chữ số 94287082 là 287082.
    expect(code).toBe('287082');
  });

  it('verifyTotp chấp nhận cửa sổ ±1 bước và trả counter khớp', () => {
    const secret = generateTotpSecret();
    const now = 1_700_000_000_000;
    const counter = totpCounter(now);
    const code = totpCodeForCounter(secret, counter + 1);
    expect(verifyTotp(secret, code, now)).toBe(counter + 1);
    expect(verifyTotp(secret, '000000', now)).toBeNull();
    expect(verifyTotp(secret, 'abc', now)).toBeNull();
  });

  it('otpauth URL chứa issuer, secret và tham số chuẩn', () => {
    const url = buildOtpAuthUrl({
      secret: 'JBSWY3DPEHPK3PXP',
      account: 'admin@taydo.local',
      issuer: 'TayDo Rental',
    });
    expect(url.startsWith('otpauth://totp/')).toBe(true);
    expect(url).toContain('secret=JBSWY3DPEHPK3PXP');
    expect(url).toContain('digits=6');
    expect(url).toContain('period=30');
  });

  it('mã dự phòng chuẩn hóa bỏ dấu gạch và hash ổn định', () => {
    const code = generateRecoveryCode();
    expect(code).toMatch(/^[A-Z2-7]{5}-[A-Z2-7]{5}$/);
    expect(normalizeRecoveryCode(code)).toHaveLength(10);
    const pepper = 'pepper-32-bytes-long-for-testing!!';
    expect(hashRecoveryCode(code, pepper)).toBe(hashRecoveryCode(normalizeRecoveryCode(code), pepper));
  });
});
