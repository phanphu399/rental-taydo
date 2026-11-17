/**
 * Typed client API functions cho toàn bộ hệ thống (Auth, Partners, Properties, Units, Listings, Moderation, Media, Audit).
 * Dùng cho cả apps/admin và apps/web.
 */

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

export interface ClientConfig {
  baseUrl: string;
  fetch?: typeof globalThis.fetch | undefined;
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

export interface LoginInput {
  email: string;
  password: string;
  totpCode?: string | undefined;
}

export interface LoginResult {
  requiresMfa: boolean;
  user?: AuthUser | undefined;
}

// ─── Partners ────────────────────────────────────────────────────────────────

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

export interface PaginationMeta {
  total: number;
  totalPages: number;
  page: number;
  pageSize: number;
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

// ─── Properties ──────────────────────────────────────────────────────────────

export type PropertyCategory =
  | 'BOARDING_ROOM'
  | 'APARTMENT_HOUSE'
  | 'COMMERCIAL_SPACE'
  | 'SALE_TRANSFER';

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

// ─── Property Units ──────────────────────────────────────────────────────────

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

// ─── Listings ────────────────────────────────────────────────────────────────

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
  createdByUserId?: string | undefined;
}

export interface ListingListResponse {
  data: InternalListingDto[];
  meta: PaginationMeta;
}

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

// ─── Moderation ──────────────────────────────────────────────────────────────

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

export interface ModerationDecisionInput {
  action: ModerationAction;
  reasonCode?: string | undefined;
  note?: string | undefined;
  secondApproverId?: string | undefined;
}

// ─── Media Upload ────────────────────────────────────────────────────────────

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

// ─── Geo ─────────────────────────────────────────────────────────────────────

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

// ─── Audit ───────────────────────────────────────────────────────────────────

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
