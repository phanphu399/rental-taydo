import { describe, expect, it } from 'vitest';

import { InvalidPhoneError, preparePhone } from '../src/crypto/phone.js';
import {
  PiiDecryptionError,
  constantTimeEqual,
  decryptPii,
  encryptPii,
  generateEncryptionKey,
  hashPhone,
  parseEncryptionKey,
} from '../src/crypto/pii.js';

const PEPPER = 'unit-test-phone-pepper-at-least-32-bytes';
const KEY = Buffer.alloc(32, 7).toString('base64');

describe('encryptPii / decryptPii', () => {
  it('mã hóa rồi giải mã trả lại nguyên văn', () => {
    const plain = '0918123456';
    const encrypted = encryptPii(plain, KEY, 'phone');
    expect(encrypted.startsWith('v1:')).toBe(true);
    expect(encrypted).not.toContain(plain);
    expect(decryptPii(encrypted, KEY, 'phone')).toBe(plain);
  });

  it('cùng plaintext cho bản mã khác nhau (IV ngẫu nhiên)', () => {
    const a = encryptPii('0918123456', KEY);
    const b = encryptPii('0918123456', KEY);
    expect(a).not.toBe(b);
    expect(decryptPii(a, KEY)).toBe('0918123456');
    expect(decryptPii(b, KEY)).toBe('0918123456');
  });

  it('AAD khác thì giải mã thất bại', () => {
    const encrypted = encryptPii('0918123456', KEY, 'phone');
    expect(() => decryptPii(encrypted, KEY, 'email')).toThrow(PiiDecryptionError);
  });

  it('sai khóa thì giải mã thất bại', () => {
    const encrypted = encryptPii('0918123456', KEY);
    const otherKey = Buffer.alloc(32, 9).toString('base64');
    expect(() => decryptPii(encrypted, otherKey)).toThrow(PiiDecryptionError);
  });

  it('sửa ciphertext thì phát hiện nhờ auth tag', () => {
    const encrypted = encryptPii('0918123456', KEY);
    const parts = encrypted.split(':');
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${Buffer.from('khac').toString('base64')}`;
    expect(() => decryptPii(tampered, KEY)).toThrow(PiiDecryptionError);
  });

  it('từ chối định dạng sai', () => {
    expect(() => decryptPii('khong-dung-dinh-dang', KEY)).toThrow(PiiDecryptionError);
  });

  it('từ chối khóa không đủ 32 byte', () => {
    expect(() => parseEncryptionKey('c2hvcnQ=')).toThrow(/32 byte/);
    expect(() => encryptPii('x', 'c2hvcnQ=')).toThrow(/32 byte/);
  });

  it('generateEncryptionKey trả khóa 32 byte hợp lệ', () => {
    const key = generateEncryptionKey();
    expect(parseEncryptionKey(key).length).toBe(32);
  });
});

describe('hashPhone', () => {
  it('tất định và không thể đảo', () => {
    const a = hashPhone('84918123456', PEPPER);
    const b = hashPhone('84918123456', PEPPER);
    expect(a).toBe(b);
    expect(a).toHaveLength(64);
    expect(a).not.toContain('84918123456');
  });

  it('pepper khác cho hash khác', () => {
    expect(hashPhone('84918123456', PEPPER)).not.toBe(hashPhone('84918123456', `${PEPPER}-khac`));
  });

  it('từ chối pepper quá ngắn', () => {
    expect(() => hashPhone('84918123456', 'ngan')).toThrow(/Pepper/);
  });
});

describe('constantTimeEqual', () => {
  it('so sánh đúng/sai chính xác', () => {
    expect(constantTimeEqual('abc', 'abc')).toBe(true);
    expect(constantTimeEqual('abc', 'abd')).toBe(false);
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('preparePhone', () => {
  it('chuẩn hóa, băm và mã hóa số hợp lệ', () => {
    const prepared = preparePhone('090 123 4567', PEPPER, KEY);
    expect(prepared.normalized).toBe('84901234567');
    expect(prepared.last4).toBe('4567');
    expect(prepared.hash).toHaveLength(64);
    expect(decryptPii(prepared.encrypted, KEY, 'phone')).toBe('84901234567');
  });

  it('chấp nhận định dạng +84', () => {
    const prepared = preparePhone('+84 918 123 456', PEPPER, KEY);
    expect(prepared.normalized).toBe('84918123456');
    expect(prepared.last4).toBe('3456');
  });

  it('từ chối số sai độ dài', () => {
    expect(() => preparePhone('12345', PEPPER, KEY)).toThrow(InvalidPhoneError);
  });

  it('từ chối số có đầu số không hợp lệ', () => {
    expect(() => preparePhone('0123456789', PEPPER, KEY)).toThrow(InvalidPhoneError);
  });
});
