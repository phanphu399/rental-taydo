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
  coverImageUrl?: string | null;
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
  aliases?: string[];
  address?: string | null | undefined;
  description?: string | null | undefined;
  isFeatured?: boolean;
  isActive?: boolean;
  lat: number;
  lng: number;
  distanceM?: number | null | undefined;
  listingCount?: number | undefined;
  province?: { id: string; code: string; name: string; slug: string };
  district?: { id: string; code: string; name: string; slug: string };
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
  /** Có giá trị khi API lỗi/không kết nối được. `data` rỗng, tuyệt đối không có dữ liệu mẫu. */
  error: string | null;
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

function getApiBase(): string {
  if (typeof window === 'undefined') {
    const raw =
      process.env['API_URL'] ??
      process.env['NEXT_PUBLIC_API_URL'] ??
      'http://127.0.0.1:3001/api/v1';
    return raw.replace('localhost', '127.0.0.1');
  }
  return process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001/api/v1';
}

// ─── API Fetchers ─────────────────────────────────────────────────────────────

const EMPTY_META: PaginationMeta = { total: 0, totalPages: 1, page: 1, pageSize: 20 };

interface PublicApiEnvelope<T> {
  data?: T;
  meta?: PaginationMeta | null;
}

/**
 * Gọi API công khai. Không bao giờ trả dữ liệu mẫu: khi API lỗi, `data` rỗng và `error` có giá trị
 * để trang hiển thị trạng thái lỗi thay vì tin giả.
 */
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
  if (filter.bedrooms !== undefined) sp.set('bedrooms', String(filter.bedrooms));
  if (filter.radiusM !== undefined) sp.set('radiusM', String(filter.radiusM));
  if (filter.landmarkSlug) sp.set('landmarkSlug', filter.landmarkSlug);
  if (filter.districtSlug) sp.set('districtSlug', filter.districtSlug);
  if (filter.q) sp.set('q', filter.q);
  if (filter.sort) sp.set('sort', filter.sort);
  if (filter.page) sp.set('page', String(filter.page));
  if (filter.pageSize) sp.set('pageSize', String(filter.pageSize));

  const qs = sp.toString();
  const url = `${getApiBase()}/public/listings${qs ? `?${qs}` : ''}`;
  const fallbackMeta: PaginationMeta = {
    ...EMPTY_META,
    page: filter.page ?? 1,
    pageSize: filter.pageSize ?? EMPTY_META.pageSize,
  };

  try {
    const res = await fetch(url, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return { data: [], meta: fallbackMeta, error: `API trả về mã ${res.status}` };
    }
    const json = (await res.json()) as PublicApiEnvelope<PublicListingDto[]>;
    return {
      data: Array.isArray(json.data) ? json.data : [],
      meta: json.meta ?? fallbackMeta,
      error: null,
    };
  } catch {
    return { data: [], meta: fallbackMeta, error: 'Không kết nối được tới API' };
  }
}

export async function fetchPublicListingBySlug(slug: string): Promise<PublicListingDto | null> {
  const url = `${getApiBase()}/public/listings/${encodeURIComponent(slug)}`;
  try {
    const res = await fetch(url, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as PublicApiEnvelope<PublicListingDto>;
    return json.data ?? null;
  } catch {
    return null;
  }
}

/** Trả mảng rỗng khi API lỗi — nơi gọi phải có empty state, không dùng dữ liệu mẫu. */
export async function fetchLandmarks(): Promise<PublicLandmarkDto[]> {
  const url = `${getApiBase()}/public/landmarks`;
  try {
    const res = await fetch(url, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as PublicApiEnvelope<PublicLandmarkDto[]>;
    return Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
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

  // Chuẩn hóa số điện thoại Việt Nam (loại bỏ khoảng trắng, dấu gạch nối, dấu chấm)
  const cleanPhone = payload.phone.replace(/[\s.-]/g, '');

  const combinedMessage = [
    payload.preferredTime ? `Thời gian mong muốn: ${payload.preferredTime}` : null,
    payload.note ? payload.note.trim() : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const bodyData = {
    fullName: payload.fullName.trim(),
    phone: cleanPhone,
    ...(payload.listingId ? { listingId: payload.listingId } : {}),
    ...(combinedMessage ? { message: combinedMessage } : {}),
    preferredContactChannel: 'PHONE',
    ...(payload.honeypot ? { honeypot: payload.honeypot } : {}),
  };

  const url = `${getApiBase()}/public/leads`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyData),
      signal: AbortSignal.timeout(8000),
    });

    const data = (await res.json().catch(() => null)) as {
      data?: { code?: string };
      code?: string;
      error?: { message?: string };
    } | null;

    if (res.ok) {
      return {
        success: true,
        message: 'Đăng ký thành công! Chuyên viên Tây Đô Rental sẽ liên hệ với bạn trong 15 phút.',
        leadCode: data?.data?.code || data?.code || `KG-${Date.now().toString().slice(-6)}`,
      };
    }

    return {
      success: false,
      message: data?.error?.message ?? 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại số điện thoại.',
    };
  } catch {
    return {
      success: false,
      message: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại đường truyền hoặc liên hệ hotline.',
    };
  }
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
  const url = `${getApiBase()}/public/leads/lookup`;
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
