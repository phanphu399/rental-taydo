import { describe, expect, it } from 'vitest';
import {
  categoryLabel,
  formatArea,
  formatDistance,
  formatPrice,
  SAMPLE_LANDMARKS,
  SAMPLE_LISTINGS,
} from '../../src/lib/api';

const FORBIDDEN_KEYS = [
  'exact_location',
  'exact_lat',
  'exact_lng',
  'exact_address',
  'owner_phone',
  'broker_phone',
  'partner_phone',
  'commission_rate',
  'commission_months',
  'internal_note',
  'owner_id_card',
  'contract_url',
  'legal_document_url',
  'phone_hash',
  'phone_encrypted',
];

describe('Security Gate: Public DTO Leak & Privacy (Luật 2)', () => {
  it('tuyệt đối không chứa bất kỳ khóa cấm nhạy cảm nào trong SAMPLE_LISTINGS', () => {
    const jsonStr = JSON.stringify(SAMPLE_LISTINGS).toLowerCase();

    for (const key of FORBIDDEN_KEYS) {
      expect(jsonStr).not.toContain(`"${key.toLowerCase()}"`);
    }
  });

  it('mọi listing đều có publicLocation và publicRadiusM = 150', () => {
    for (const listing of SAMPLE_LISTINGS) {
      expect(listing.publicRadiusM).toBe(150);
      expect(listing.publicLocation).toBeDefined();
      expect(listing.publicLocation.lat).toBeGreaterThanOrEqual(8.0);
      expect(listing.publicLocation.lat).toBeLessThanOrEqual(24.0);
      expect(listing.publicLocation.lng).toBeGreaterThanOrEqual(102.0);
      expect(listing.publicLocation.lng).toBeLessThanOrEqual(110.5);
    }
  });

  it('tuyệt đối không để lộ số điện thoại dạng plaintext trong mô tả hoặc địa chỉ', () => {
    // Regex phát hiện số điện thoại Việt Nam (09, 08, 07, 05, 03 kèm 8 chữ số tiếp theo)
    const phoneRegex = /(03|05|07|08|09)\d{8}/;

    for (const listing of SAMPLE_LISTINGS) {
      expect(listing.description).not.toMatch(phoneRegex);
      expect(listing.publicAddress).not.toMatch(phoneRegex);
      expect(listing.title).not.toMatch(phoneRegex);
    }
  });

  it('SAMPLE_LANDMARKS đều nằm trong tọa độ Cần Thơ hợp lệ', () => {
    for (const lm of SAMPLE_LANDMARKS) {
      expect(lm.location.lat).toBeGreaterThan(9.9);
      expect(lm.location.lat).toBeLessThan(10.2);
      expect(lm.location.lng).toBeGreaterThan(105.6);
      expect(lm.location.lng).toBeLessThan(105.9);
    }
  });

  it('formatPrice hiển thị đẹp chuẩn tiếng Việt cho mọi mức giá', () => {
    expect(formatPrice(null)).toBe('Thỏa thuận');
    expect(formatPrice(0)).toBe('Thỏa thuận');
    expect(formatPrice(2200000)).toBe('2.2 triệu/tháng');
    expect(formatPrice(18000000)).toBe('18 triệu/tháng');
    expect(formatPrice(4800000000, 'TOTAL')).toBe('4.8 tỷ');
  });

  it('formatDistance hiển thị chuẩn mét và kilomet', () => {
    expect(formatDistance(350)).toBe('350 m');
    expect(formatDistance(1800)).toBe('1.8 km');
    expect(formatDistance(null)).toBe('');
  });

  it('formatArea hiển thị m2', () => {
    expect(formatArea(22)).toBe('22 m²');
  });

  it('categoryLabel ánh xạ chính xác tên tiếng Việt', () => {
    expect(categoryLabel('BOARDING_ROOM')).toBe('Phòng trọ');
    expect(categoryLabel('APARTMENT_HOUSE')).toBe('Căn hộ mini');
    expect(categoryLabel('COMMERCIAL_SPACE')).toBe('Mặt bằng');
    expect(categoryLabel('SALE_TRANSFER')).toBe('Nhà bán');
  });
});
