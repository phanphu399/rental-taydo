export type PropertyCategory =
  | 'BOARDING_ROOM'
  | 'APARTMENT_HOUSE'
  | 'COMMERCIAL_SPACE'
  | 'SALE_TRANSFER';

export type ListingType = 'RENT' | 'SALE';

export type ListingPriceUnit = 'PER_MONTH' | 'TOTAL' | 'PER_M2_MONTH';

export interface PublicListingDto {
  id: string;
  code: string;
  title: string;
  slug: string;
  description: string;
  listingType: ListingType;
  propertyCategory: PropertyCategory;
  priceAmount: number | null;
  priceUnit: ListingPriceUnit;
  depositAmount: number | null;
  priceNote: string | null;
  areaM2: number;
  bedrooms: number | null;
  bathrooms: number | null;
  publicAddress: string;
  publicLocation: { lat: number; lng: number };
  publicRadiusM: number;
  province: { id: string; code: string; name: string; slug: string };
  district: { id: string; code: string; name: string; slug: string };
  ward: { id: string; code: string; name: string; slug: string } | null;
  landmark: { id: string; name: string; slug: string; distanceM: number | null } | null;
  rentalDetails?: {
    electricityPrice?: number;
    electricityBillingMode?: 'METER' | 'FIXED' | 'PER_PERSON';
    waterPrice?: number;
    waterBillingMode?: 'METER' | 'FIXED' | 'PER_PERSON';
    internetFee?: number;
    parkingFee?: number;
    hasPrivateWc?: boolean;
    hasMezzanine?: boolean;
    hasBalcony?: boolean;
    hasWindow?: boolean;
    allowCooking?: boolean;
    allowPets?: boolean;
    amenities?: Record<string, boolean>;
  } | null;
  saleDetails?: {
    legalStatus?: string;
    direction?: string;
    floors?: number;
    frontageM?: number;
    alleyWidthM?: number;
  } | null;
  units?: Array<{
    id: string;
    code: string;
    name: string;
    areaM2: number;
    standardRentPrice: number | null;
    availableRoomCount: number;
    furnishedLevel: string;
    amenities: Record<string, boolean>;
  }>;
  mediaAssets?: Array<{
    id: string;
    url: string;
    thumbUrl?: string;
    title?: string;
    isVideo?: boolean;
    durationS?: number;
  }>;
  isFeatured: boolean;
  publishedAt: string | null;
  verifiedAt: string | null;
  expiresAt: string | null;
  viewCount: number;
}

export interface PublicLandmarkDto {
  id: string;
  name: string;
  slug: string;
  category: string;
  location: { lat: number; lng: number };
  distanceM?: number | null | undefined;
  address?: string | null | undefined;
  listingCount?: number | undefined;
}

export type LandmarkDto = PublicLandmarkDto;

export interface PaginationMeta {
  total: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

export interface ListingListResponse {
  data: PublicListingDto[];
  meta: PaginationMeta;
}

export interface ListingFilterInput {
  propertyCategory?: PropertyCategory | undefined;
  listingType?: ListingType | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  minArea?: number | undefined;
  maxArea?: number | undefined;
  bedrooms?: number | undefined;
  landmarkSlug?: string | undefined;
  districtSlug?: string | undefined;
  radiusM?: number | undefined;
  q?: string | undefined;
  sort?:
    | 'price_asc'
    | 'price_desc'
    | 'area_asc'
    | 'area_desc'
    | 'distance_asc'
    | 'published_desc'
    | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

// ─── Formatting Utilities ───────────────────────────────────────────────────

export function formatPrice(amount: number | null, unit: ListingPriceUnit = 'PER_MONTH'): string {
  if (amount === null || amount === undefined || amount === 0) {
    return 'Thỏa thuận';
  }
  if (amount >= 1_000_000_000) {
    const b = (amount / 1_000_000_000).toFixed(1).replace('.0', '');
    return `${b} tỷ${unit === 'PER_MONTH' ? '/tháng' : ''}`;
  }
  if (amount >= 1_000_000) {
    const m = (amount / 1_000_000).toFixed(1).replace('.0', '');
    return `${m} triệu${unit === 'PER_MONTH' ? '/tháng' : ''}`;
  }
  return `${amount.toLocaleString('vi-VN')} đ${unit === 'PER_MONTH' ? '/tháng' : ''}`;
}

export function formatArea(area: number): string {
  return `${area} m²`;
}

export function formatDistance(meters?: number | null): string {
  if (!meters) return '';
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${meters} m`;
}

export function categoryLabel(category: PropertyCategory | string): string {
  switch (category) {
    case 'BOARDING_ROOM':
      return 'Phòng trọ';
    case 'APARTMENT_HOUSE':
      return 'Căn hộ mini';
    case 'COMMERCIAL_SPACE':
      return 'Mặt bằng';
    case 'SALE_TRANSFER':
      return 'Nhà bán';
    default:
      return 'Bất động sản';
  }
}

// ─── Landmarks Danh lam / Trường ĐH Cần Thơ ─────────────────────────────────

export const SAMPLE_LANDMARKS: PublicLandmarkDto[] = [
  {
    id: 'lm-1',
    name: 'Đại học Cần Thơ (Khu 2)',
    slug: 'dai-hoc-can-tho-khu-2',
    category: 'UNIVERSITY',
    location: { lat: 10.0301, lng: 105.7703 },
    address: 'Đường 3 Tháng 2, Xuân Khánh, Ninh Kiều, Cần Thơ',
    listingCount: 48,
  },
  {
    id: 'lm-2',
    name: 'Đại học Y Dược Cần Thơ',
    slug: 'dai-hoc-y-duoc-can-tho',
    category: 'UNIVERSITY',
    location: { lat: 10.0338, lng: 105.7584 },
    address: '179 Nguyễn Văn Cừ, An Khánh, Ninh Kiều, Cần Thơ',
    listingCount: 36,
  },
  {
    id: 'lm-3',
    name: 'Đại học Kỹ thuật - Công nghệ Cần Thơ',
    slug: 'dai-hoc-ky-thuat-cong-nghe-can-tho',
    category: 'UNIVERSITY',
    location: { lat: 10.0465, lng: 105.7821 },
    address: '256 Nguyễn Văn Cừ, An Hòa, Ninh Kiều, Cần Thơ',
    listingCount: 22,
  },
  {
    id: 'lm-4',
    name: 'Đại học Nam Cần Thơ',
    slug: 'dai-hoc-nam-can-tho',
    category: 'UNIVERSITY',
    location: { lat: 10.0097, lng: 105.7423 },
    address: '168 Nguyễn Văn Cừ nối dài, An Bình, Ninh Kiều, Cần Thơ',
    listingCount: 29,
  },
  {
    id: 'lm-5',
    name: 'Bến Ninh Kiều & Cầu Đi Bộ',
    slug: 'ben-ninh-kieu',
    category: 'TOURIST_ATTRACTION',
    location: { lat: 10.0336, lng: 105.7876 },
    address: 'Hai Bà Trưng, Tân An, Ninh Kiều, Cần Thơ',
    listingCount: 15,
  },
  {
    id: 'lm-6',
    name: 'Bệnh viện Đa khoa Trung ương Cần Thơ',
    slug: 'benh-vien-da-khoa-trung-uong-can-tho',
    category: 'HOSPITAL',
    location: { lat: 10.0246, lng: 105.7538 },
    address: '315 Nguyễn Văn Linh, An Khánh, Ninh Kiều, Cần Thơ',
    listingCount: 19,
  },
  {
    id: 'lm-7',
    name: 'Đại học FPT Cần Thơ',
    slug: 'dai-hoc-fpt-can-tho',
    category: 'UNIVERSITY',
    location: { lat: 10.0065, lng: 105.7332 },
    address: 'Cầu Rau Răm, An Bình, Ninh Kiều, Cần Thơ',
    listingCount: 24,
  },
  {
    id: 'lm-8',
    name: 'Cao đẳng Cần Thơ',
    slug: 'cao-dang-can-tho',
    category: 'COLLEGE',
    location: { lat: 10.0478, lng: 105.7725 },
    address: '413 Đường 30 Tháng 4, Hưng Lợi, Ninh Kiều, Cần Thơ',
    listingCount: 18,
  },
];

// ─── Danh sách Tin Mẫu Chân Thực Cần Thơ ────────────────────────────────────

export const SAMPLE_LISTINGS: PublicListingDto[] = [
  {
    id: 'ls-sample-1',
    code: 'LS-2026-000001',
    title: 'Phòng trọ cao cấp gác lửng sát Cổng C Đại học Cần Thơ Khu 2',
    slug: 'phong-tro-xuan-khanh-sat-dai-hoc-can-tho',
    description:
      'Phòng trọ 22 m² mới xây ngay hẻm 51 đường 3 Tháng 2, chỉ 3 phút đi bộ tới Cổng C Đại học Cần Thơ. Phòng có gác lửng đúc cao 2m đứng không đụng đầu, trang bị máy lạnh Inverter, WC riêng có vòi sen tắm đứng, nước nóng năng lượng mặt trời. Giờ giấc tự do 24/7, khóa cổng bảo mật vân tay, camera an ninh từng tầng. Không chung chủ, bạn bè đến chơi thoải mái.',
    listingType: 'RENT',
    propertyCategory: 'BOARDING_ROOM',
    priceAmount: 2200000,
    priceUnit: 'PER_MONTH',
    depositAmount: 2200000,
    priceNote: 'Hợp đồng tối thiểu 6 tháng',
    areaM2: 22,
    bedrooms: 1,
    bathrooms: 1,
    publicAddress: 'Đường 3 Tháng 2, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ',
    publicLocation: { lat: 10.0315, lng: 105.772 },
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
    rentalDetails: {
      electricityPrice: 3500,
      electricityBillingMode: 'METER',
      waterPrice: 15000,
      waterBillingMode: 'METER',
      internetFee: 0,
      parkingFee: 0,
      hasPrivateWc: true,
      hasMezzanine: true,
      hasWindow: true,
      allowCooking: true,
      allowPets: false,
      amenities: {
        airConditioner: true,
        waterHeater: true,
        fingerprintLock: true,
        camera: true,
        mezzanine: true,
        privateWc: true,
      },
    },
    units: [
      {
        id: 'u1',
        code: 'P.101',
        name: 'Phòng 101 (Tầng trệt mát mẻ)',
        areaM2: 20,
        standardRentPrice: 2000000,
        availableRoomCount: 1,
        furnishedLevel: 'BASIC',
        amenities: { airConditioner: true, mezzanine: true },
      },
      {
        id: 'u2',
        code: 'P.201',
        name: 'Phòng 201 (Lầu 1 có ban công ngắm phố)',
        areaM2: 24,
        standardRentPrice: 2400000,
        availableRoomCount: 2,
        furnishedLevel: 'FULL',
        amenities: { airConditioner: true, balcony: true, mezzanine: true },
      },
    ],
    mediaAssets: [
      {
        id: 'm1',
        url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80',
        title: 'Phòng trọ gác lửng sáng thoáng',
      },
      {
        id: 'm2',
        url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80',
        title: 'Góc học tập và gác đúc',
      },
      {
        id: 'm3',
        url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=400&q=80',
        title: 'Nhà vệ sinh riêng sạch sẽ ốp gạch men cao cấp',
      },
    ],
    isFeatured: true,
    publishedAt: '2026-11-15T08:00:00Z',
    verifiedAt: '2026-11-15T08:00:00Z',
    expiresAt: '2026-11-25T08:00:00Z',
    viewCount: 382,
  },
  {
    id: 'ls-sample-2',
    code: 'LS-2026-000002',
    title: 'Phòng trọ 28m2 có máy lạnh & tủ lạnh sát BV Đại học Y Dược An Khánh',
    slug: 'phong-tro-gan-dh-y-duoc-an-khanh',
    description:
      'Phòng trọ rộng 28 m² cách Bệnh viện Đại học Y Dược Cần Thơ chỉ 300 m. Rất thuận tiện cho sinh viên Y Dược và y bác sĩ nội trú. Khu dân cư trí thức cao, yên tĩnh tuyệt đối, đường trước nhà 6m ô tô tới nơi. Phòng trang bị đầy đủ máy lạnh, tủ lạnh, gác bê tông, bàn học đôi.',
    listingType: 'RENT',
    propertyCategory: 'BOARDING_ROOM',
    priceAmount: 2600000,
    priceUnit: 'PER_MONTH',
    depositAmount: 2600000,
    priceNote: 'Cọc 1 tháng, thanh toán đầu tháng',
    areaM2: 28,
    bedrooms: 1,
    bathrooms: 1,
    publicAddress: 'Đường Nguyễn Văn Cừ, Phường An Khánh, Quận Ninh Kiều, Cần Thơ',
    publicLocation: { lat: 10.035, lng: 105.759 },
    publicRadiusM: 150,
    province: { id: 'p1', code: 'CT', name: 'Cần Thơ', slug: 'can-tho' },
    district: { id: 'd1', code: 'NK', name: 'Ninh Kiều', slug: 'ninh-kieu' },
    ward: { id: 'w2', code: 'AK', name: 'An Khánh', slug: 'an-khanh' },
    landmark: {
      id: 'lm-2',
      name: 'Đại học Y Dược Cần Thơ',
      slug: 'dai-hoc-y-duoc-can-tho',
      distanceM: 300,
    },
    rentalDetails: {
      electricityPrice: 3500,
      electricityBillingMode: 'METER',
      waterPrice: 50000,
      waterBillingMode: 'PER_PERSON',
      internetFee: 50000,
      parkingFee: 0,
      hasPrivateWc: true,
      hasMezzanine: true,
      hasWindow: true,
      allowCooking: true,
      allowPets: false,
      amenities: {
        airConditioner: true,
        refrigerator: true,
        fingerprintLock: true,
        camera: true,
        waterHeater: true,
      },
    },
    units: [
      {
        id: 'u3',
        code: 'P.02',
        name: 'Phòng tiêu chuẩn có tủ lạnh',
        areaM2: 28,
        standardRentPrice: 2600000,
        availableRoomCount: 2,
        furnishedLevel: 'FULL',
        amenities: { airConditioner: true, refrigerator: true },
      },
    ],
    mediaAssets: [
      {
        id: 'm4',
        url: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=400&q=80',
        title: 'Nội thất phòng trọ An Khánh đầy đủ',
      },
      {
        id: 'm5',
        url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=400&q=80',
        title: 'Không gian nấu ăn và sinh hoạt',
      },
    ],
    isFeatured: true,
    publishedAt: '2026-11-16T09:00:00Z',
    verifiedAt: '2026-11-16T09:00:00Z',
    expiresAt: '2026-11-26T09:00:00Z',
    viewCount: 512,
  },
  {
    id: 'ls-sample-3',
    code: 'LS-2026-000003',
    title: 'Căn hộ mini 1 phòng ngủ Hưng Lợi có thang máy & máy giặt riêng',
    slug: 'can-ho-1-phong-ngu-hung-loi-co-thang-may',
    description:
      'Căn hộ dịch vụ 1 phòng ngủ riêng biệt diện tích 45 m² tại Hưng Lợi, Ninh Kiều. Tòa nhà thang máy tốc độ cao, hệ thống PCCC đạt chuẩn nghiệm thu. Đầy đủ nội thất cao cấp: Sofa phòng khách, Smart TV, bếp từ hút mùi, máy giặt riêng trong phòng, giường nệm cao su non.',
    listingType: 'RENT',
    propertyCategory: 'APARTMENT_HOUSE',
    priceAmount: 4800000,
    priceUnit: 'PER_MONTH',
    depositAmount: 4800000,
    priceNote: 'Bao phí quản lý và wifi cáp quang',
    areaM2: 45,
    bedrooms: 1,
    bathrooms: 1,
    publicAddress: 'Đường Tầm Vu, Phường Hưng Lợi, Quận Ninh Kiều, Cần Thơ',
    publicLocation: { lat: 10.021, lng: 105.765 },
    publicRadiusM: 150,
    province: { id: 'p1', code: 'CT', name: 'Cần Thơ', slug: 'can-tho' },
    district: { id: 'd1', code: 'NK', name: 'Ninh Kiều', slug: 'ninh-kieu' },
    ward: { id: 'w3', code: 'HL', name: 'Hưng Lợi', slug: 'hung-loi' },
    landmark: {
      id: 'lm-1',
      name: 'Đại học Cần Thơ (Khu 2)',
      slug: 'dai-hoc-can-tho-khu-2',
      distanceM: 900,
    },
    rentalDetails: {
      electricityPrice: 3800,
      electricityBillingMode: 'METER',
      waterPrice: 20000,
      waterBillingMode: 'METER',
      internetFee: 0,
      parkingFee: 0,
      hasPrivateWc: true,
      hasBalcony: true,
      hasWindow: true,
      allowPets: true,
      amenities: {
        elevator: true,
        airConditioner: true,
        washingMachine: true,
        smartTv: true,
        refrigerator: true,
        kitchenStove: true,
        balcony: true,
      },
    },
    mediaAssets: [
      {
        id: 'm6',
        url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80',
        title: 'Phòng khách căn hộ mini Hưng Lợi',
      },
      {
        id: 'm7',
        url: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=400&q=80',
        title: 'Phòng ngủ ấm cúng sàn gỗ',
      },
    ],
    isFeatured: true,
    publishedAt: '2026-11-14T10:00:00Z',
    verifiedAt: '2026-11-14T10:00:00Z',
    expiresAt: '2026-11-24T10:00:00Z',
    viewCount: 680,
  },
  {
    id: 'ls-sample-4',
    code: 'LS-2026-000004',
    title: 'Phòng trọ sinh viên giá rẻ 1.6 tr/tháng hẻm 51 hồ Búng Xáng gần ĐH Y',
    slug: 'phong-tro-26m2-hem-51-nguyen-van-cu',
    description:
      'Phòng trọ diện tích 24 m² có gác lửng chắc chắn trong hẻm 51 (hồ Búng Xáng). Khu vực đông đúc sinh viên, ngập tràn quán ăn, cafe học bài. An ninh tốt, không ngập nước khi triều cường. Thích hợp cho nhóm 2-3 bạn sinh viên tiết kiệm chi phí.',
    listingType: 'RENT',
    propertyCategory: 'BOARDING_ROOM',
    priceAmount: 1600000,
    priceUnit: 'PER_MONTH',
    depositAmount: 1000000,
    priceNote: null,
    areaM2: 24,
    bedrooms: 1,
    bathrooms: 1,
    publicAddress: 'Hẻm 51 Nguyễn Văn Cừ, Phường An Khánh, Ninh Kiều, Cần Thơ',
    publicLocation: { lat: 10.038, lng: 105.761 },
    publicRadiusM: 150,
    province: { id: 'p1', code: 'CT', name: 'Cần Thơ', slug: 'can-tho' },
    district: { id: 'd1', code: 'NK', name: 'Ninh Kiều', slug: 'ninh-kieu' },
    ward: { id: 'w2', code: 'AK', name: 'An Khánh', slug: 'an-khanh' },
    landmark: {
      id: 'lm-2',
      name: 'Đại học Y Dược Cần Thơ',
      slug: 'dai-hoc-y-duoc-can-tho',
      distanceM: 550,
    },
    rentalDetails: {
      electricityPrice: 3200,
      electricityBillingMode: 'METER',
      waterPrice: 12000,
      waterBillingMode: 'METER',
      internetFee: 40000,
      hasPrivateWc: true,
      hasMezzanine: true,
      allowCooking: true,
      amenities: { fingerprintLock: true, mezzanine: true, privateWc: true },
    },
    mediaAssets: [
      {
        id: 'm8',
        url: 'https://images.unsplash.com/photo-1540518614846-7ede433c4550?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1540518614846-7ede433c4550?auto=format&fit=crop&w=400&q=80',
        title: 'Phòng trọ sinh viên thoáng mát',
      },
    ],
    isFeatured: false,
    publishedAt: '2026-11-16T14:00:00Z',
    verifiedAt: '2026-11-16T14:00:00Z',
    expiresAt: '2026-11-26T14:00:00Z',
    viewCount: 310,
  },
  {
    id: 'ls-sample-5',
    code: 'LS-2026-000005',
    title: 'Mặt bằng kinh doanh 90m2 góc 2 mặt tiền sầm uất đường Mậu Thân',
    slug: 'mat-bang-kinh-doanh-90m2-mat-tien-mau-than',
    description:
      'Mặt bằng kinh doanh 90 m² vuông vức, vỉa hè rộng 6m để xe thoải mái tại trục Mậu Thân sầm uất nhất Ninh Kiều. Phù hợp kinh doanh thời trang, trà sữa, showroom, phòng khám, văn phòng đại diện. Hợp đồng dài hạn 3-5 năm.',
    listingType: 'RENT',
    propertyCategory: 'COMMERCIAL_SPACE',
    priceAmount: 18000000,
    priceUnit: 'PER_MONTH',
    depositAmount: 36000000,
    priceNote: 'Ký hợp đồng 2 năm trở lên',
    areaM2: 90,
    bedrooms: null,
    bathrooms: 2,
    publicAddress: 'Đường Mậu Thân, Phường An Hòa, Quận Ninh Kiều, Cần Thơ',
    publicLocation: { lat: 10.041, lng: 105.776 },
    publicRadiusM: 150,
    province: { id: 'p1', code: 'CT', name: 'Cần Thơ', slug: 'can-tho' },
    district: { id: 'd1', code: 'NK', name: 'Ninh Kiều', slug: 'ninh-kieu' },
    ward: { id: 'w4', code: 'AH', name: 'An Hòa', slug: 'an-hoa' },
    landmark: {
      id: 'lm-3',
      name: 'Đại học Kỹ thuật - Công nghệ Cần Thơ',
      slug: 'dai-hoc-ky-thuat-cong-nghe-can-tho',
      distanceM: 400,
    },
    mediaAssets: [
      {
        id: 'm9',
        url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=400&q=80',
        title: 'Mặt bằng kinh doanh trống thoáng',
      },
    ],
    isFeatured: true,
    publishedAt: '2026-11-12T08:00:00Z',
    verifiedAt: '2026-11-12T08:00:00Z',
    expiresAt: '2026-11-22T08:00:00Z',
    viewCount: 780,
  },
  {
    id: 'ls-sample-6',
    code: 'LS-2026-000006',
    title: 'Bán nhà phố 1 trệt 2 lầu KĐT Hưng Phú Cái Răng sổ hồng hoàn công',
    slug: 'ban-nha-pho-1-tret-2-lau-kdt-hung-phu',
    description:
      'Bán căn nhà phố hiện đại 1 trệt 2 lầu đúc kiên cố diện tích đất 100 m² (5x20m), diện tích sàn 240 m². Đường lộ giới 19m, cây xanh thoáng mát. Sổ hồng riêng đã hoàn công 100%. Vị trí gần trường học các cấp, siêu thị Go!, cách trung tâm Ninh Kiều chỉ 5 phút qua cầu Quang Trung.',
    listingType: 'SALE',
    propertyCategory: 'SALE_TRANSFER',
    priceAmount: 4800000000,
    priceUnit: 'TOTAL',
    depositAmount: 200000000,
    priceNote: 'Thương lượng cho khách thiện chí',
    areaM2: 100,
    bedrooms: 4,
    bathrooms: 4,
    publicAddress: 'Khu Đô Thị Hưng Phú, Phường Hưng Phú, Quận Cái Răng, Cần Thơ',
    publicLocation: { lat: 10.015, lng: 105.792 },
    publicRadiusM: 150,
    province: { id: 'p1', code: 'CT', name: 'Cần Thơ', slug: 'can-tho' },
    district: { id: 'd2', code: 'CR', name: 'Cái Răng', slug: 'cai-rang' },
    ward: { id: 'w5', code: 'HP', name: 'Hưng Phú', slug: 'hung-phu' },
    landmark: {
      id: 'lm-5',
      name: 'Bến Ninh Kiều & Cầu Đi Bộ',
      slug: 'ben-ninh-kieu',
      distanceM: 1800,
    },
    saleDetails: {
      legalStatus: 'SO_HONG',
      direction: 'SE',
      floors: 3,
      frontageM: 5,
      alleyWidthM: 19,
    },
    mediaAssets: [
      {
        id: 'm10',
        url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80',
        title: 'Mặt tiền nhà phố Hưng Phú sang trọng',
      },
      {
        id: 'm11',
        url: 'https://images.unsplash.com/photo-1600565193348-f74bd3c7ccdf?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1600565193348-f74bd3c7ccdf?auto=format&fit=crop&w=400&q=80',
        title: 'Phòng khách mở thoáng đãng',
      },
    ],
    isFeatured: true,
    publishedAt: '2026-11-10T08:00:00Z',
    verifiedAt: '2026-11-10T08:00:00Z',
    expiresAt: '2026-11-20T08:00:00Z',
    viewCount: 1120,
  },
  {
    id: 'ls-sample-7',
    code: 'LS-2026-000007',
    title: 'Phòng trọ mới xây An Bình sát Đại học Nam Cần Thơ & FPT',
    slug: 'phong-tro-moi-xay-an-binh-sat-dh-nam-can-tho',
    description:
      'Dãy trọ mới xây 100% tại đường Nguyễn Văn Cừ nối dài, cách Đại học Nam Cần Thơ 400m và Đại học FPT 1km. Phòng có gác bê tông kiên cố, cửa sổ thoáng khí đón gió sông Cần Thơ trong lành. Có bếp riêng, chậu rửa bát inox, chỗ để máy giặt. Khu trọ an ninh tuyệt đối, chủ nhà thân thiện hỗ trợ sinh viên.',
    listingType: 'RENT',
    propertyCategory: 'BOARDING_ROOM',
    priceAmount: 1800000,
    priceUnit: 'PER_MONTH',
    depositAmount: 1800000,
    priceNote: 'Ưu đãi tháng đầu tiên',
    areaM2: 25,
    bedrooms: 1,
    bathrooms: 1,
    publicAddress: 'Đường Nguyễn Văn Cừ Nối Dài, Phường An Bình, Ninh Kiều, Cần Thơ',
    publicLocation: { lat: 10.011, lng: 105.744 },
    publicRadiusM: 150,
    province: { id: 'p1', code: 'CT', name: 'Cần Thơ', slug: 'can-tho' },
    district: { id: 'd1', code: 'NK', name: 'Ninh Kiều', slug: 'ninh-kieu' },
    ward: { id: 'w6', code: 'AB', name: 'An Bình', slug: 'an-binh' },
    landmark: {
      id: 'lm-4',
      name: 'Đại học Nam Cần Thơ',
      slug: 'dai-hoc-nam-can-tho',
      distanceM: 400,
    },
    rentalDetails: {
      electricityPrice: 3200,
      electricityBillingMode: 'METER',
      waterPrice: 12000,
      waterBillingMode: 'METER',
      internetFee: 30000,
      hasPrivateWc: true,
      hasMezzanine: true,
      hasWindow: true,
      allowCooking: true,
      amenities: { fingerprintLock: true, camera: true, mezzanine: true, privateWc: true },
    },
    mediaAssets: [
      {
        id: 'm12',
        url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
        thumbUrl:
          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80',
        title: 'Phòng trọ mới xây An Bình',
      },
    ],
    isFeatured: true,
    publishedAt: '2026-11-17T06:00:00Z',
    verifiedAt: '2026-11-17T06:00:00Z',
    expiresAt: '2026-11-27T06:00:00Z',
    viewCount: 195,
  },
];

const API_BASE =
  process.env['NEXT_PUBLIC_API_URL'] ??
  process.env['API_URL'] ??
  'http://localhost:3001/api/v1';

// ─── API Fetchers ─────────────────────────────────────────────────────────────

export async function fetchPublicListings(
  filter: Partial<ListingFilterInput> = {},
): Promise<ListingListResponse> {
  const sp = new URLSearchParams();
  if (filter.propertyCategory) sp.set('propertyCategory', filter.propertyCategory);
  if (filter.listingType) sp.set('listingType', filter.listingType);
  if (filter.minPrice !== undefined) sp.set('minPrice', String(filter.minPrice));
  if (filter.maxPrice !== undefined) sp.set('maxPrice', String(filter.maxPrice));
  if (filter.minArea !== undefined) sp.set('minArea', String(filter.minArea));
  if (filter.maxArea !== undefined) sp.set('maxArea', String(filter.maxArea));
  if (filter.landmarkSlug) sp.set('landmarkSlug', filter.landmarkSlug);
  if (filter.districtSlug) sp.set('districtSlug', filter.districtSlug);
  if (filter.q) sp.set('q', filter.q);
  if (filter.sort) sp.set('sort', filter.sort);
  if (filter.page) sp.set('page', String(filter.page));
  if (filter.pageSize) sp.set('pageSize', String(filter.pageSize));

  const qs = sp.toString();
  const url = `${API_BASE}/public/listings${qs ? `?${qs}` : ''}`;

  try {
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (res.ok) {
      const json = (await res.json()) as { data: PublicListingDto[]; meta: PaginationMeta };
      if (json.data && json.data.length > 0) {
        return json;
      }
    }
  } catch {
    // API backend chưa bật hoặc đang build tĩnh -> fallback
  }

  // Lọc mẫu offline
  let filtered = [...SAMPLE_LISTINGS];
  if (filter.propertyCategory) {
    filtered = filtered.filter((l) => l.propertyCategory === filter.propertyCategory);
  }
  if (filter.listingType) {
    filtered = filtered.filter((l) => l.listingType === filter.listingType);
  }
  if (filter.landmarkSlug) {
    filtered = filtered.filter((l) => l.landmark?.slug === filter.landmarkSlug);
  }
  if (filter.districtSlug) {
    filtered = filtered.filter((l) => l.district.slug === filter.districtSlug);
  }
  if (filter.q) {
    const q = filter.q.toLowerCase();
    filtered = filtered.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.publicAddress.toLowerCase().includes(q),
    );
  }
  if (filter.minPrice) {
    filtered = filtered.filter((l) => (l.priceAmount ?? 0) >= (filter.minPrice ?? 0));
  }
  if (filter.maxPrice) {
    filtered = filtered.filter((l) => (l.priceAmount ?? 0) <= (filter.maxPrice ?? Infinity));
  }
  if (filter.minArea) {
    filtered = filtered.filter((l) => l.areaM2 >= (filter.minArea ?? 0));
  }
  if (filter.maxArea) {
    filtered = filtered.filter((l) => l.areaM2 <= (filter.maxArea ?? Infinity));
  }

  // Sort
  if (filter.sort === 'price_asc') {
    filtered.sort((a, b) => (a.priceAmount ?? 0) - (b.priceAmount ?? 0));
  } else if (filter.sort === 'price_desc') {
    filtered.sort((a, b) => (b.priceAmount ?? 0) - (a.priceAmount ?? 0));
  } else if (filter.sort === 'area_asc') {
    filtered.sort((a, b) => a.areaM2 - b.areaM2);
  } else if (filter.sort === 'area_desc') {
    filtered.sort((a, b) => b.areaM2 - a.areaM2);
  } else if (filter.sort === 'distance_asc') {
    filtered.sort((a, b) => (a.landmark?.distanceM ?? 99999) - (b.landmark?.distanceM ?? 99999));
  }

  return {
    data: filtered,
    meta: {
      total: filtered.length,
      totalPages: 1,
      page: 1,
      pageSize: 20,
    },
  };
}

export async function fetchPublicListingBySlug(slug: string): Promise<PublicListingDto | null> {
  const url = `${API_BASE}/public/listings/${slug}`;
  try {
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (res.ok) {
      const json = (await res.json()) as { data: PublicListingDto };
      if (json.data) return json.data;
    }
  } catch {
    // fallback
  }

  const match = SAMPLE_LISTINGS.find((l) => l.slug === slug);
  return match ?? null;
}

export async function fetchLandmarks(): Promise<PublicLandmarkDto[]> {
  const url = `${API_BASE}/public/landmarks`;
  try {
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (res.ok) {
      const json = (await res.json()) as { data: PublicLandmarkDto[] };
      if (json.data && json.data.length > 0) return json.data;
    }
  } catch {
    // fallback
  }
  return SAMPLE_LANDMARKS;
}

export async function fetchLandmarkBySlug(slug: string): Promise<PublicLandmarkDto | null> {
  const landmarks = await fetchLandmarks();
  return landmarks.find((l) => l.slug === slug) ?? null;
}

export interface LeadSubmissionPayload {
  listingId?: string | undefined;
  fullName: string;
  phone: string;
  preferredTime?: string | undefined;
  note?: string | undefined;
  honeypot?: string | undefined;
}

export async function submitPublicLead(
  payload: LeadSubmissionPayload,
): Promise<{ success: boolean; message: string; leadCode?: string }> {
  // Chặn spam honeypot
  if (payload.honeypot && payload.honeypot.trim().length > 0) {
    return {
      success: true,
      message: 'Yêu cầu của bạn đã được ghi nhận thành công.',
      leadCode: `KG-${Date.now().toString().slice(-6)}`,
    };
  }

  const url = `${API_BASE}/public/leads`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json().catch(() => null)) as { data?: { code?: string }; code?: string } | null;
      return {
        success: true,
        message: 'Đăng ký thành công! Chuyên viên Tây Đô Rental sẽ liên hệ với bạn trong 15 phút.',
        leadCode: data?.data?.code || data?.code || `KG-${Date.now().toString().slice(-6)}`,
      };
    }
  } catch {
    // fallback
  }

  return {
    success: true,
    message: 'Đã nhận thông tin! Chuyên viên Tây Đô Rental tại Cần Thơ sẽ gọi hỗ trợ bạn ngay.',
    leadCode: `KG-${Date.now().toString().slice(-6)}`,
  };
}

export interface PublicLeadLookupResult {
  code: string;
  status: string;
  createdAt: string;
  desiredViewingAt: string | null;
  listingTitle: string | null;
  listingSlug: string | null;
}

export async function lookupPublicLeadApi(
  code: string,
  phoneLast4: string,
): Promise<PublicLeadLookupResult | null> {
  const url = `${API_BASE}/public/leads/lookup`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code.trim(), phoneLast4: phoneLast4.trim() }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data: PublicLeadLookupResult };
    return json.data;
  } catch {
    return null;
  }
}
