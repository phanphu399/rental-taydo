import { describe, expect, it } from 'vitest';

import { maskAddress } from '../../src/properties/properties.service.js';

describe('maskAddress — che số nhà trước khi công khai (Luật 2)', () => {
  it('bỏ số nhà có dấu tiếng Việt', () => {
    expect(maskAddress('123/4B Đường 3 Tháng 2, Phường Xuân Khánh')).toBe(
      'Đường 3 Tháng 2, Phường Xuân Khánh',
    );
    expect(maskAddress('Hẻm 51 Đường 3/2, Ninh Kiều')).toBe('Đường 3/2, Ninh Kiều');
  });

  it('bỏ số nhà khi địa chỉ không dấu', () => {
    expect(maskAddress('So 100/22 Duong Mau Than, An Khanh')).toBe(
      'Duong Mau Than, An Khanh',
    );
    expect(maskAddress('100/22 Duong Mau Than, An Khanh')).toBe('Duong Mau Than, An Khanh');
    expect(maskAddress('Hem 12 Duong Nguyen Van Cu')).toBe('Duong Nguyen Van Cu');
  });

  it('giữ nguyên tên đường không có số nhà', () => {
    expect(maskAddress('Đường Nguyễn Văn Cừ, An Khánh')).toBe('Đường Nguyễn Văn Cừ, An Khánh');
  });

  it('fallback che mọi chữ số khi không nhận diện được tiền tố', () => {
    expect(maskAddress('12A')).toBe('***A');
  });
});
