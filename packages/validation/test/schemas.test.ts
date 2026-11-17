import { describe, expect, it } from 'vitest';

import {
  contactRevealSchema,
  coordinatesSchema,
  createLeadSchema,
  createListingSchema,
  createUnitSchema,
  parseApiEnv,
  presignMediaSchema,
} from '../src/index.js';

const baseRentalListing = {
  propertyId: '018f3f4a-0000-7000-8000-000000000001',
  unitId: '018f3f4a-0000-7000-8000-000000000002',
  listingType: 'RENT' as const,
  propertyCategory: 'BOARDING_ROOM' as const,
  title: 'Phòng trọ có gác lửng gần Đại học Cần Thơ',
  slug: 'phong-tro-co-gac-lung-gan-dai-hoc-can-tho',
  description:
    'Phòng 22m2 có gác lửng, toilet riêng, máy lạnh, gần Đại học Cần Thơ và chợ Xuân Khánh, giờ giấc tự do.',
  priceAmount: 2_500_000,
  priceUnit: 'PER_MONTH' as const,
  areaM2: 22,
  rentalDetails: {
    electricityBillingMode: 'METER' as const,
    electricityPrice: 3_800,
    waterBillingMode: 'PER_PERSON' as const,
    waterPricePerPerson: 100_000,
    minLeaseMonths: 6,
    maxOccupants: 2,
    hasPrivateWc: true,
  },
};

describe('coordinatesSchema', () => {
  it('chấp nhận tọa độ Cần Thơ', () => {
    expect(coordinatesSchema.safeParse({ lng: 105.7703, lat: 10.0301 }).success).toBe(true);
  });

  it('từ chối tọa độ ngoài lãnh thổ Việt Nam', () => {
    const result = coordinatesSchema.safeParse({ lng: 105.77, lat: 51.5 });
    expect(result.success).toBe(false);
  });

  it('từ chối vĩ độ/kinh độ bị đảo', () => {
    expect(coordinatesSchema.safeParse({ lng: 10.03, lat: 105.77 }).success).toBe(false);
  });
});

describe('createListingSchema — BR-02', () => {
  it('chấp nhận phòng trọ RENT hợp lệ', () => {
    const result = createListingSchema.safeParse(baseRentalListing);
    expect(result.success).toBe(true);
  });

  it('từ chối BOARDING_ROOM đi với SALE', () => {
    const result = createListingSchema.safeParse({
      ...baseRentalListing,
      listingType: 'SALE',
      priceUnit: 'TOTAL',
      saleDetails: { legalStatus: 'SO_HONG' },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message.includes('BR-02'))).toBe(true);
    }
  });

  it('từ chối SALE_TRANSFER đi với RENT', () => {
    const result = createListingSchema.safeParse({
      ...baseRentalListing,
      propertyCategory: 'SALE_TRANSFER',
    });
    expect(result.success).toBe(false);
  });
});

describe('createListingSchema — BR-11', () => {
  it('từ chối tin thiếu giá', () => {
    const result = createListingSchema.safeParse({ ...baseRentalListing, priceAmount: null });
    expect(result.success).toBe(false);
  });

  it('cho phép mặt bằng ghi "Thương lượng" không có giá', () => {
    const result = createListingSchema.safeParse({
      ...baseRentalListing,
      propertyCategory: 'COMMERCIAL_SPACE',
      title: 'Mặt bằng kinh doanh trung tâm Ninh Kiều',
      priceAmount: null,
      priceNote: 'Thương lượng',
      areaM2: 60,
    });
    expect(result.success).toBe(true);
  });

  it('từ chối giá âm', () => {
    const result = createListingSchema.safeParse({ ...baseRentalListing, priceAmount: -1 });
    expect(result.success).toBe(false);
  });
});

describe('createListingSchema — BR-22', () => {
  it('từ chối tin thuê thiếu hạng phòng', () => {
    const result = createListingSchema.safeParse({ ...baseRentalListing, unitId: null });
    expect(result.success).toBe(false);
  });

  it('từ chối tin thuê thiếu chi tiết điện nước', () => {
    const result = createListingSchema.safeParse({ ...baseRentalListing, rentalDetails: null });
    expect(result.success).toBe(false);
  });

  it('từ chối tin bán thiếu chi tiết pháp lý', () => {
    const result = createListingSchema.safeParse({
      propertyId: '018f3f4a-0000-7000-8000-000000000001',
      listingType: 'SALE',
      propertyCategory: 'SALE_TRANSFER',
      title: 'Sang nhượng quán cà phê mặt tiền Nguyễn Văn Cừ',
      slug: 'sang-nhuong-quan-ca-phe-mat-tien-nguyen-van-cu',
      description:
        'Quán cà phê đang hoạt động tốt, hợp đồng thuê còn 36 tháng, đầy đủ trang thiết bị, sang nhượng trọn gói.',
      priceAmount: 450_000_000,
      priceUnit: 'TOTAL',
      areaM2: 80,
    });
    expect(result.success).toBe(false);
  });
});

describe('createUnitSchema', () => {
  const unit = {
    propertyId: '018f3f4a-0000-7000-8000-000000000001',
    code: 'P101',
    name: 'Phòng đơn 18m2',
    unitCategory: 'SINGLE_ROOM' as const,
    areaM2: 18,
    electricityBillingMode: 'METER' as const,
    electricityPricePerKwh: 3_800,
    waterBillingMode: 'METER' as const,
    waterPricePerM3: 20_000,
    totalRoomCount: 4,
    availableRoomCount: 2,
  };

  it('chấp nhận unit hợp lệ', () => {
    expect(createUnitSchema.safeParse(unit).success).toBe(true);
  });

  it('từ chối số phòng trống vượt tổng', () => {
    expect(createUnitSchema.safeParse({ ...unit, availableRoomCount: 5 }).success).toBe(false);
  });

  it('từ chối thiếu giá điện khi tính theo công tơ', () => {
    expect(createUnitSchema.safeParse({ ...unit, electricityPricePerKwh: null }).success).toBe(
      false,
    );
  });
});

describe('createLeadSchema', () => {
  const lead = {
    listingId: '018f3f4a-0000-7000-8000-000000000010',
    customerName: 'Nguyễn Văn A',
    customerPhone: '0901234567',
    consentToContact: true as const,
  };

  it('chấp nhận lead hợp lệ', () => {
    expect(createLeadSchema.safeParse(lead).success).toBe(true);
  });

  it('từ chối khi chưa đồng ý liên hệ', () => {
    expect(createLeadSchema.safeParse({ ...lead, consentToContact: false }).success).toBe(false);
  });

  it('từ chối honeypot có nội dung', () => {
    expect(createLeadSchema.safeParse({ ...lead, honeypot: 'spam' }).success).toBe(false);
  });

  it('từ chối số điện thoại sai định dạng', () => {
    expect(createLeadSchema.safeParse({ ...lead, customerPhone: '12345' }).success).toBe(false);
  });
});

describe('contactRevealSchema — Luật 5', () => {
  it('từ chối lý do ngắn hơn 10 ký tự', () => {
    expect(
      contactRevealSchema.safeParse({ reason: 'gọi khách', fields: ['OWNER_PHONE'] }).success,
    ).toBe(false);
  });

  it('chấp nhận lý do hợp lệ', () => {
    expect(
      contactRevealSchema.safeParse({
        reason: 'Khách cần xem phòng trong tuần này',
        fields: ['OWNER_PHONE'],
      }).success,
    ).toBe(true);
  });

  it('từ chối trường không nằm trong danh sách', () => {
    expect(
      contactRevealSchema.safeParse({ reason: 'Khách cần xem phòng ngay', fields: ['SECRET'] })
        .success,
    ).toBe(false);
  });
});

describe('presignMediaSchema — BR-16', () => {
  const doc = {
    fileName: 'so-hong.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1_000_000,
    kind: 'DOCUMENT' as const,
    role: 'LEGAL_DOC' as const,
    ownerType: 'PARTNER' as const,
    ownerId: '018f3f4a-0000-7000-8000-000000000003',
    isPrivate: false,
  };

  it('buộc giấy tờ pháp lý phải private', () => {
    expect(presignMediaSchema.safeParse(doc).success).toBe(false);
    expect(presignMediaSchema.safeParse({ ...doc, isPrivate: true }).success).toBe(true);
  });

  it('từ chối ảnh vượt 15MB', () => {
    expect(
      presignMediaSchema.safeParse({
        ...doc,
        kind: 'IMAGE',
        role: 'GALLERY',
        mimeType: 'image/jpeg',
        sizeBytes: 16 * 1024 * 1024,
        ownerType: 'LISTING',
        isPrivate: false,
      }).success,
    ).toBe(false);
  });

  it('từ chối tên file chứa đường dẫn', () => {
    expect(
      presignMediaSchema.safeParse({ ...doc, fileName: '../etc/passwd', isPrivate: true }).success,
    ).toBe(false);
  });
});

describe('parseApiEnv', () => {
  const valid = {
    DATABASE_URL: 'postgres://rental:pass@localhost:5434/rental_taydo',
    REDIS_URL: 'redis://localhost:6380',
    JWT_ACCESS_SECRET: 'a'.repeat(40),
    JWT_REFRESH_SECRET: 'b'.repeat(40),
    PHONE_HASH_PEPPER: 'c'.repeat(40),
    PII_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64'),
    OBFUSCATION_SALT: 'd'.repeat(40),
    S3_ENDPOINT: 'http://localhost:9000',
    S3_ACCESS_KEY: 'taydo',
    S3_SECRET_KEY: 'taydo-secret',
    S3_PUBLIC_BASE_URL: 'http://localhost:9000/taydo-public-media',
  };

  it('parse thành công với biến tối thiểu', () => {
    const env = parseApiEnv(valid);
    expect(env.API_PORT).toBe(3001);
    expect(env.S3_PUBLIC_BUCKET).toBe('taydo-public-media');
  });

  it('ném lỗi rõ ràng khi thiếu DATABASE_URL', () => {
    const { DATABASE_URL: _removed, ...rest } = valid;
    expect(() => parseApiEnv(rest)).toThrow(/DATABASE_URL/);
  });

  it('từ chối khóa mã hóa không đủ 32 byte', () => {
    expect(() => parseApiEnv({ ...valid, PII_ENCRYPTION_KEY: 'c2hvcnQ=' })).toThrow(
      /PII_ENCRYPTION_KEY/,
    );
  });
});
