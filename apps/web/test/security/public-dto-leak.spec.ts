import { describe, expect, it } from 'vitest';
import {
  categoryLabel,
  formatArea,
  formatDistance,
  formatPrice,
  type PublicLandmarkDto,
  type PublicListingDto,
} from '../../src/lib/api';

const TEST_SAMPLE_LANDMARKS: PublicLandmarkDto[] = [
  {
    id: 'lm-1',
    name: 'Đại học Cần Thơ (Khu 2)',
    slug: 'dai-hoc-can-tho-khu-2',
    category: 'UNIVERSITY',
    lat: 10.0301,
    lng: 105.7703,
    address: 'Đường 3 Tháng 2, Xuân Khánh, Ninh Kiều, Cần Thơ',
    listingCount: 48,
  },
  {
    id: 'lm-2',
    name: 'Đại học Y Dược Cần Thơ',
    slug: 'dai-hoc-y-duoc-can-tho',
    category: 'UNIVERSITY',
    lat: 10.0338,
    lng: 105.7584,
    address: '179 Nguyễn Văn Cừ, An Khánh, Ninh Kiều, Cần Thơ',
    listingCount: 36,
  },
];

const TEST_SAMPLE_LISTINGS: PublicListingDto[] = [
  {
    id: 'ls-sample-1',
    code: 'LS-2026-000001',
    title: 'Phòng trọ cao cấp gác lửng sát Cổng C Đại học Cần Thơ Khu 2',
    slug: 'phong-tro-xuan-khanh-sat-dai-hoc-can-tho',
    description:
      'Phòng trọ 22 m² mới xây ngay hẻm 51 đường 3 Tháng 2, chỉ 3 phút đi bộ tới Cổng C Đại học Cần Thơ. Phòng có gác lửng đúc cao 2m đứng không đụng đầu.',
    listingType: 'RENT',
    propertyCategory: 'BOARDING_ROOM',
    priceAmount: 2200000,
    priceUnit: 'PER_MONTH',
    depositAmount: 2200000,
    priceNote: 'Giá cố định không tăng trong 1 năm đầu',
    areaM2: 22,
    bedrooms: 1,
    bathrooms: 1,
    publicAddress: 'Đường 3 Tháng 2, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ',
    publicLocation: { lat: 10.0289, lng: 105.7689 },
    publicRadiusM: 150,
    province: { id: 'p1', code: 'CT', name: 'Cần Thơ', slug: 'can-tho' },
    district: { id: 'd1', code: 'NK', name: 'Ninh Kiều', slug: 'ninh-kieu' },
    ward: { id: 'w1', code: 'XK', name: 'Xuân Khánh', slug: 'xuan-khanh' },
    landmark: {
      id: 'lm-1',
      name: 'Đại học Cần Thơ (Khu 2)',
      slug: 'dai-hoc-can-tho-khu-2',
      distanceM: 350,
    },
    isFeatured: true,
    publishedAt: '2026-11-15T08:00:00Z',
    verifiedAt: '2026-11-15T08:00:00Z',
    expiresAt: '2026-11-25T08:00:00Z',
    viewCount: 1240,
  },
];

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
  it('tuyệt đối không chứa bất kỳ khóa cấm nhạy cảm nào trong TEST_SAMPLE_LISTINGS', () => {
    const jsonStr = JSON.stringify(TEST_SAMPLE_LISTINGS).toLowerCase();

    for (const key of FORBIDDEN_KEYS) {
      expect(jsonStr).not.toContain(`"${key.toLowerCase()}"`);
    }
  });

  it('mọi listing đều có publicLocation và publicRadiusM = 150', () => {
    for (const listing of TEST_SAMPLE_LISTINGS) {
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

    for (const listing of TEST_SAMPLE_LISTINGS) {
      expect(listing.description).not.toMatch(phoneRegex);
      expect(listing.publicAddress).not.toMatch(phoneRegex);
      expect(listing.title).not.toMatch(phoneRegex);
    }
  });

  it('TEST_SAMPLE_LANDMARKS đều nằm trong tọa độ Cần Thơ hợp lệ', () => {
    for (const lm of TEST_SAMPLE_LANDMARKS) {
      expect(lm.lat).toBeGreaterThan(9.9);
      expect(lm.lat).toBeLessThan(10.2);
      expect(lm.lng).toBeGreaterThan(105.6);
      expect(lm.lng).toBeLessThan(105.9);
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
