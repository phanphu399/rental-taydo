/**
 * API client wrapper cho apps/admin.
 * Gọi apps/api qua HTTP — không import trực tiếp từ apps/api.
 * Cookie HttpOnly được gửi tự động bởi trình duyệt (credentials: 'include').
 */

const API_BASE = import.meta.env['VITE_API_URL'] ?? 'http://localhost:3001';

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/api/v1${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });

  const json = (await res.json()) as unknown;

  if (!res.ok) {
    const err = json as { error?: { code?: string; message?: string } };
    throw new ApiError(
      err.error?.code ?? 'UNKNOWN_ERROR',
      err.error?.message ?? `HTTP ${res.status.toString()}`,
      res.status,
    );
  }

  return (json as { data: T }).data;
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  status: string;
  mfaEnabled: boolean;
  provinceScope: string | null;
}

export async function getMe(): Promise<AuthUser> {
  return request<AuthUser>('/internal/auth/me');
}

export interface LoginInput {
  email: string;
  password: string;
  totpCode?: string | undefined;
}

export interface LoginResult {
  requiresMfa: boolean;
  user?: AuthUser;
}

export async function login(input: LoginInput): Promise<LoginResult> {
  return request<LoginResult>('/internal/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function logout(): Promise<void> {
  await request<void>('/internal/auth/logout', { method: 'POST' });
}

// ─── Listings (Internal) ─────────────────────────────────────────────────────

export type ListingStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'NEEDS_VERIFICATION'
  | 'PAUSED'
  | 'RENTED_SOLD'
  | 'ARCHIVED';

export type ListingType = 'RENT' | 'SALE';
export type PropertyCategory =
  | 'BOARDING_ROOM'
  | 'APARTMENT_HOUSE'
  | 'COMMERCIAL_SPACE'
  | 'SALE_TRANSFER';

export interface InternalListingDto {
  id: string;
  code: string;
  title: string;
  slug: string;
  description: string;
  status: ListingStatus;
  listingType: ListingType;
  propertyCategory: PropertyCategory;
  priceAmount: number | null;
  priceUnit: string;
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
  propertyId: string;
  unitId: string | null;
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
  archivedReason: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  verifiedAt: string | null;
  expiresAt: string | null;
  viewCount: number;
  isFeatured: boolean;
  /** createdBy user id — trả về trong internal DTO */
  createdByUserId?: string;
}

export interface PaginationMeta {
  total: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

export interface ListingListResponse {
  data: InternalListingDto[];
  meta: PaginationMeta;
}

export async function getInternalListings(params: {
  status?: ListingStatus;
  page?: number;
  pageSize?: number;
}): Promise<ListingListResponse> {
  const sp = new URLSearchParams();
  if (params.status) sp.set('status', params.status);
  if (params.page) sp.set('page', String(params.page));
  if (params.pageSize) sp.set('pageSize', String(params.pageSize));

  const qs = sp.toString();
  const path = `/internal/listings${qs ? `?${qs}` : ''}`;
  const res = await fetch(`${API_BASE}/api/v1${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });
  const json = (await res.json()) as { data: InternalListingDto[]; meta: PaginationMeta };
  if (!res.ok) throw new ApiError('FETCH_FAILED', 'Failed to fetch listings', res.status);
  return json;
}

export async function getInternalListing(id: string): Promise<InternalListingDto> {
  return request<InternalListingDto>(`/internal/listings/${id}`);
}

// ─── Moderation ───────────────────────────────────────────────────────────────

export type ModerationAction = 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES' | 'UNPUBLISH';

export interface ModerationLogDto {
  id: string;
  listingId: string;
  action: string;
  fromStatus: string | null;
  toStatus: string;
  reasonCode: string | null;
  note: string | null;
  actorId: string | null;
  actorRole: string | null;
  isSystem: boolean;
  createdAt: string;
}

export async function getModerationLogs(listingId: string): Promise<ModerationLogDto[]> {
  return request<ModerationLogDto[]>(`/internal/moderation/${listingId}/logs`);
}

export interface ModerationDecisionInput {
  action: ModerationAction;
  reasonCode?: string | undefined;
  note?: string | undefined;
  secondApproverId?: string | undefined;
}

export async function submitModerationDecision(
  listingId: string,
  input: ModerationDecisionInput,
): Promise<void> {
  await request<{ success: true }>(`/internal/moderation/${listingId}/decision`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// ─── Partners ─────────────────────────────────────────────────────────────────

export type PartnerType = 'OWNER' | 'BROKER' | 'BOTH';
export type CommissionType = 'PERCENT_FIRST_MONTH' | 'PERCENT_TOTAL' | 'FIXED_AMOUNT';

export interface CommissionRule {
  type: CommissionType;
  value: number;
  minAmount?: number | null | undefined;
}

export interface PartnerDto {
  id: string;
  code: string;
  type: PartnerType;
  fullName: string;
  displayName: string;
  phoneMasked: string;
  email: string | null;
  provinceId: string;
  districtId: string | null;
  wardId: string | null;
  commission: CommissionRule | null;
  commissionNote: string | null;
  source: string;
  notes: string | null;
  status: string;
  activePropertyCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerListResponse {
  data: PartnerDto[];
  meta: PaginationMeta;
}

export interface CreatePartnerInput {
  type: PartnerType;
  fullName: string;
  displayName: string;
  phone: string;
  email?: string | null | undefined;
  idCardNumber?: string | null | undefined;
  address?: string | null | undefined;
  provinceId: string;
  districtId?: string | null | undefined;
  wardId?: string | null | undefined;
  commission?: CommissionRule | null | undefined;
  commissionNote?: string | null | undefined;
  source?: string | undefined;
  notes?: string | null | undefined;
}

export async function getPartners(params: {
  page?: number | undefined;
  pageSize?: number | undefined;
  type?: PartnerType | undefined;
  search?: string | undefined;
  provinceId?: string | undefined;
}): Promise<PartnerListResponse> {
  const sp = new URLSearchParams();
  if (params.page !== undefined) sp.set('page', String(params.page));
  if (params.pageSize !== undefined) sp.set('pageSize', String(params.pageSize));
  if (params.type !== undefined) sp.set('type', params.type);
  if (params.search !== undefined) sp.set('search', params.search);
  if (params.provinceId !== undefined) sp.set('provinceId', params.provinceId);

  const qs = sp.toString();
  const res = await fetch(`${API_BASE}/api/v1/internal/partners${qs ? `?${qs}` : ''}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new ApiError('FETCH_FAILED', 'Failed to fetch partners', res.status);
  return (await res.json()) as PartnerListResponse;
}

export async function createPartner(input: CreatePartnerInput): Promise<PartnerDto> {
  return request<PartnerDto>('/internal/partners', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// ─── Properties ───────────────────────────────────────────────────────────────

export interface PropertyDuplicateCheckInput {
  partnerId: string;
  propertyCategory: PropertyCategory;
  exactLocation: { lat: number; lng: number };
  radiusM?: number | undefined;
}

export interface DuplicatePropertyMatch {
  id: string;
  name: string;
  exactAddress: string;
  distanceMeters: number;
  category: PropertyCategory;
}

export interface PropertyDuplicateCheckResult {
  hasDuplicate: boolean;
  count: number;
  matches: DuplicatePropertyMatch[];
}

export async function checkPropertyDuplicate(
  input: PropertyDuplicateCheckInput,
): Promise<PropertyDuplicateCheckResult> {
  return request<PropertyDuplicateCheckResult>('/internal/properties/check-duplicate', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export interface CreatePropertyInput {
  partnerId: string;
  provinceId: string;
  districtId: string;
  wardId: string;
  propertyCategory: PropertyCategory;
  name: string;
  exactAddress: string;
  exactLocation: { lat: number; lng: number };
  landmarkId?: string | null | undefined;
  totalUnits?: number | undefined;
  totalFloors?: number | null | undefined;
  yearBuilt?: number | null | undefined;
  frontageM?: number | null | undefined;
  alleyWidthM?: number | null | undefined;
  commission?: CommissionRule | null | undefined;
  descriptionInternal?: string | null | undefined;
}

export interface PropertyDto {
  id: string;
  code: string;
  partnerId: string;
  propertyCategory: PropertyCategory;
  name: string;
  exactAddress: string;
  publicAddress: string;
  exactLocation: { lat: number; lng: number };
  publicLocation: { lat: number; lng: number };
  publicRadiusM: number;
  provinceId: string;
  districtId: string;
  wardId: string;
  totalUnits: number;
  createdAt: string;
  updatedAt: string;
}

export async function createProperty(input: CreatePropertyInput): Promise<PropertyDto> {
  return request<PropertyDto>('/internal/properties', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function getProperties(params: {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
}): Promise<{ data: PropertyDto[]; meta: PaginationMeta }> {
  const sp = new URLSearchParams();
  if (params.page !== undefined) sp.set('page', String(params.page));
  if (params.pageSize !== undefined) sp.set('pageSize', String(params.pageSize));
  if (params.search !== undefined) sp.set('search', params.search);

  const qs = sp.toString();
  const res = await fetch(`${API_BASE}/api/v1/internal/properties${qs ? `?${qs}` : ''}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new ApiError('FETCH_FAILED', 'Failed to fetch properties', res.status);
  return (await res.json()) as { data: PropertyDto[]; meta: PaginationMeta };
}

// ─── Property Units ───────────────────────────────────────────────────────────

export interface CreateUnitInput {
  code: string;
  name: string;
  unitCategory: string;
  areaM2: number;
  maxOccupants?: number | undefined;
  standardRentPrice?: number | null | undefined;
  depositAmount?: number | null | undefined;
  availableRoomCount?: number | undefined;
  totalRoomCount?: number | undefined;
}

export interface PropertyUnitDto {
  id: string;
  propertyId: string;
  code: string;
  name: string;
  unitCategory: string;
  areaM2: number;
  standardRentPrice: number | null;
  depositAmount: number | null;
  availableRoomCount: number;
  totalRoomCount: number;
}

export async function createPropertyUnit(
  propertyId: string,
  input: CreateUnitInput,
): Promise<PropertyUnitDto> {
  return request<PropertyUnitDto>(`/internal/properties/${propertyId}/units`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// ─── Create & Submit Listing ──────────────────────────────────────────────────

export interface CreateListingInput {
  propertyId: string;
  unitId?: string | null | undefined;
  listingType: ListingType;
  propertyCategory: PropertyCategory;
  title: string;
  slug: string;
  description: string;
  priceAmount?: number | null | undefined;
  priceUnit?: 'PER_MONTH' | 'PER_MONTH_PER_PERSON' | 'TOTAL' | 'PER_M2' | undefined;
  depositAmount?: number | null | undefined;
  priceNote?: string | null | undefined;
  areaM2: number;
  bedrooms?: number | null | undefined;
  bathrooms?: number | null | undefined;
}

export async function createListing(input: CreateListingInput): Promise<InternalListingDto> {
  return request<InternalListingDto>('/internal/listings', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function submitListing(listingId: string): Promise<InternalListingDto> {
  return request<InternalListingDto>(`/internal/listings/${listingId}/submit`, {
    method: 'POST',
  });
}

// ─── Media Upload ─────────────────────────────────────────────────────────────

export interface PresignMediaInput {
  ownerType: 'LISTING' | 'PROPERTY' | 'PARTNER' | 'USER';
  ownerId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  role: 'COVER' | 'GALLERY' | 'VIDEO_REVIEW' | 'LEGAL_DOC' | 'FLOORPLAN' | 'AVATAR';
  isPrivate?: boolean | undefined;
}

export interface PresignMediaResult {
  mediaId: string;
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresAt: string;
  maxSizeBytes: number;
}

export async function presignMedia(input: PresignMediaInput): Promise<PresignMediaResult> {
  return request<PresignMediaResult>('/internal/media/presign', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function completeMedia(
  mediaId: string,
  checksumSha256: string,
): Promise<{ success: boolean; mediaId: string }> {
  return request<{ success: boolean; mediaId: string }>(`/internal/media/${mediaId}/complete`, {
    method: 'POST',
    body: JSON.stringify({ checksumSha256 }),
  });
}

export async function uploadMediaFile(
  file: File,
  role: 'COVER' | 'GALLERY' | 'VIDEO_REVIEW' | 'LEGAL_DOC' | 'FLOORPLAN' | 'AVATAR',
  ownerType: 'LISTING' | 'PROPERTY' | 'PARTNER' | 'USER',
  ownerId: string,
): Promise<{ mediaId: string }> {
  const presign = await presignMedia({
    ownerType,
    ownerId,
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    role,
    isPrivate: role === 'LEGAL_DOC',
  });

  const uploadRes = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
      ...presign.headers,
    },
    body: file,
  });

  if (!uploadRes.ok) {
    throw new ApiError('UPLOAD_FAILED', `Failed to upload file: ${uploadRes.statusText}`, uploadRes.status);
  }

  // Calculate sha256 checksum or placeholder
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const checksumSha256 = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

  await completeMedia(presign.mediaId, checksumSha256);
  return { mediaId: presign.mediaId };
}

// ─── Locations & Geo ──────────────────────────────────────────────────────────

export interface ProvinceDto {
  id: string;
  code: string;
  name: string;
  slug: string;
}

export interface DistrictDto {
  id: string;
  code: string;
  name: string;
  slug: string;
  provinceCode: string;
}

export interface WardDto {
  id: string;
  code: string;
  name: string;
  slug: string;
  districtCode: string;
}

export async function getProvinces(): Promise<ProvinceDto[]> {
  return request<ProvinceDto[]>('/public/locations/provinces');
}

export async function getDistricts(provinceCode: string): Promise<DistrictDto[]> {
  return request<DistrictDto[]>(`/public/locations/provinces/${provinceCode}/districts`);
}

export async function getWards(districtCode: string): Promise<WardDto[]> {
  return request<WardDto[]>(`/public/locations/districts/${districtCode}/wards`);
}

// ─── Audit Logs & Chain Verification ──────────────────────────────────────────

export interface AuditLogDto {
  id: string;
  action: string;
  actorId: string | null;
  actorRole: string | null;
  resourceType: string;
  resourceId: string;
  reason: string | null;
  ip: string | null;
  entryHash: string;
  prevHash: string | null;
  createdAt: string;
}

export interface AuditChainVerificationResult {
  total: number;
  valid: boolean;
  brokenLinks: number;
  brokenHashes: number;
  checkedAt: string;
}

export async function getAuditLogs(params: {
  page?: number | undefined;
  pageSize?: number | undefined;
  action?: string | undefined;
  actorId?: string | undefined;
  resourceType?: string | undefined;
}): Promise<{ data: AuditLogDto[]; meta: PaginationMeta }> {
  const sp = new URLSearchParams();
  if (params.page !== undefined) sp.set('page', String(params.page));
  if (params.pageSize !== undefined) sp.set('pageSize', String(params.pageSize));
  if (params.action !== undefined) sp.set('action', params.action);
  if (params.actorId !== undefined) sp.set('actorId', params.actorId);
  if (params.resourceType !== undefined) sp.set('resourceType', params.resourceType);

  const qs = sp.toString();
  const res = await fetch(`${API_BASE}/api/v1/admin/audit-logs${qs ? `?${qs}` : ''}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new ApiError('FETCH_FAILED', 'Failed to fetch audit logs', res.status);
  return (await res.json()) as { data: AuditLogDto[]; meta: PaginationMeta };
}

export async function verifyAuditChain(): Promise<AuditChainVerificationResult> {
  return request<AuditChainVerificationResult>('/admin/audit-logs/verify-chain', {
    method: 'POST',
  });
}
