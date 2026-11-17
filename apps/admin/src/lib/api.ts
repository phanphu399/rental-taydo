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
