/**
 * API client wrapper cho apps/admin.
 * Gọi apps/api qua HTTP — không import trực tiếp từ apps/api.
 * Cookie HttpOnly được gửi tự động bởi trình duyệt (credentials: 'include').
 */

import type {
  AuditChainVerificationResult,
  AuditLogDto,
  AuthUser,
  ContactRevealInput,
  ContactRevealResponseDto,
  CreateListingInput,
  CreatePartnerInput,
  CreatePropertyInput,
  CreateUnitInput,
  DistrictDto,
  InternalListingDto,
  LeadDetailDto,
  LeadDto,
  ListingListResponse,
  ListingStatus,
  LoginInput,
  LoginResult,
  ModerationDecisionInput,
  ModerationLogDto,
  PartnerDto,
  PartnerListResponse,
  PartnerType,
  PresignMediaInput,
  PresignMediaResult,
  PropertyDto,
  PropertyDuplicateCheckInput,
  PropertyDuplicateCheckResult,
  PropertyUnitDto,
  ProvinceDto,
  ReverifyListingInput,
  TtlScanResult,
  UpdateLeadStatusInput,
  WardDto,
  LeadActivityDto,
  LeadLostReason,
  LeadStatus,
} from '@rental-taydo/api-client';

export type {
  ContactRevealInput,
  ContactRevealResponseDto,
  LeadActivityDto,
  LeadDetailDto,
  LeadDto,
  LeadLostReason,
  LeadStatus,
  ReverifyListingInput,
  TtlScanResult,
  UpdateLeadStatusInput,
};

export type * from '@rental-taydo/api-client';

export function getApiBase(): string {
  if (typeof window !== 'undefined' && window.location.hostname) {
    // Luôn ưu tiên dùng hostname hiện tại của trình duyệt (localhost hoặc 127.0.0.1)
    // để cùng site tuyệt đối, đảm bảo cookie HttpOnly SameSite=Lax được gửi trọn vẹn.
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    return `${protocol}//${hostname}:3001/api/v1`;
  }
  const rawApiUrl = (import.meta.env['VITE_API_URL'] as string | undefined) ?? 'http://localhost:3001/api/v1';
  return rawApiUrl.endsWith('/api/v1') ? rawApiUrl.replace(/\/+$/, '') : `${rawApiUrl.replace(/\/+$/, '')}/api/v1`;
}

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

let refreshPromise: Promise<boolean> | null = null;
let inMemoryCsrf: string | null = null;

export function getCsrfToken(): string | null {
  if (inMemoryCsrf) return inMemoryCsrf;
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)rental_csrf=([^;]+)/);
    if (match && match[1]) {
      inMemoryCsrf = decodeURIComponent(match[1]);
      return inMemoryCsrf;
    }
    try {
      const stored = sessionStorage.getItem('rental_csrf');
      if (stored) return stored;
    } catch {
      // ignore
    }
  }
  return null;
}

export function setCsrfToken(token: string): void {
  inMemoryCsrf = token;
  try {
    sessionStorage.setItem('rental_csrf', token);
  } catch {
    // ignore
  }
}

async function tryRefreshToken(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const refreshUrl = `${getApiBase()}/internal/auth/refresh`;
      const csrf = getCsrfToken();
      const res = await fetch(refreshUrl, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrf ? { 'x-csrf-token': csrf } : {}),
        },
        body: JSON.stringify({}),
      });
      // Đọc lại CSRF token mới sau khi refresh
      inMemoryCsrf = null;
      getCsrfToken();
      return res.ok;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

async function rawFetch(path: string, init?: RequestInit, isRetry = false): Promise<{ res: Response; json: unknown }> {
  const url = `${getApiBase()}${path.startsWith('/') ? path : `/${path}`}`;
  const csrf = getCsrfToken();
  const headers: Record<string, string> = {
    ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(csrf ? { 'x-csrf-token': csrf } : {}),
    ...((init?.headers as Record<string, string>) ?? {}),
  };

  const res = await fetch(url, {
    credentials: 'include',
    headers,
    ...init,
  });

  // Tự động gia hạn phiên khi token hết hạn (silent refresh)
  if (res.status === 401 && !isRetry && !path.includes('/auth/')) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return rawFetch(path, init, true);
    }
    // Refresh thất bại (phiên đã hết hạn hoặc cookie không hợp lệ)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('rental:session-expired'));
    }
  }

  const json = (await res.json().catch(() => ({}))) as unknown;
  return { res, json };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const { res, json } = await rawFetch(path, init);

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

async function requestFull<T>(path: string, init?: RequestInit): Promise<T> {
  const { res, json } = await rawFetch(path, init);

  if (!res.ok) {
    const err = json as { error?: { code?: string; message?: string } };
    throw new ApiError(
      err.error?.code ?? 'FETCH_FAILED',
      err.error?.message ?? `HTTP ${res.status.toString()}`,
      res.status,
    );
  }

  return json as T;
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export async function getMe(): Promise<AuthUser> {
  return request<AuthUser>('/internal/auth/me');
}

export async function login(input: LoginInput): Promise<LoginResult> {
  const data = await request<{ mfaRequired?: boolean; requiresMfa?: boolean; user?: AuthUser | null }>(
    '/internal/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return {
    requiresMfa: data.mfaRequired ?? data.requiresMfa ?? false,
    user: data.user ?? undefined,
  };
}

export async function logout(): Promise<void> {
  try {
    await request<void>('/internal/auth/logout', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  } catch (err) {
    // Session may have already expired or network issue; client state should still be cleared
    console.warn('Logout API notice:', err);
  }
}

// ─── Listings (Internal) ─────────────────────────────────────────────────────

export async function getInternalListings(params: {
  status?: ListingStatus | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}): Promise<ListingListResponse> {
  const sp = new URLSearchParams();
  if (params.status !== undefined) sp.set('status', params.status);
  if (params.page !== undefined) sp.set('page', String(params.page));
  if (params.pageSize !== undefined) sp.set('pageSize', String(params.pageSize));

  const qs = sp.toString();
  return requestFull<ListingListResponse>(`/internal/listings${qs ? `?${qs}` : ''}`);
}

export async function getInternalListing(id: string): Promise<InternalListingDto> {
  return request<InternalListingDto>(`/internal/listings/${id}`);
}

// ─── Moderation ───────────────────────────────────────────────────────────────

export async function getModerationLogs(listingId: string): Promise<ModerationLogDto[]> {
  return request<ModerationLogDto[]>(`/internal/moderation/${listingId}/logs`);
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
  return requestFull<PartnerListResponse>(`/internal/partners${qs ? `?${qs}` : ''}`);
}

export async function createPartner(input: CreatePartnerInput): Promise<PartnerDto> {
  return request<PartnerDto>('/internal/partners', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// ─── Properties ───────────────────────────────────────────────────────────────

export async function checkPropertyDuplicate(
  input: PropertyDuplicateCheckInput,
): Promise<PropertyDuplicateCheckResult> {
  return request<PropertyDuplicateCheckResult>('/internal/properties/check-duplicate', {
    method: 'POST',
    body: JSON.stringify(input),
  });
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
}): Promise<{ data: PropertyDto[]; meta: { total: number; totalPages: number; page: number; pageSize: number } }> {
  const sp = new URLSearchParams();
  if (params.page !== undefined) sp.set('page', String(params.page));
  if (params.pageSize !== undefined) sp.set('pageSize', String(params.pageSize));
  if (params.search !== undefined) sp.set('search', params.search);

  const qs = sp.toString();
  return requestFull<{ data: PropertyDto[]; meta: { total: number; totalPages: number; page: number; pageSize: number } }>(
    `/internal/properties${qs ? `?${qs}` : ''}`,
  );
}

// ─── Property Units ───────────────────────────────────────────────────────────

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

  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const checksumSha256 = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

  await completeMedia(presign.mediaId, checksumSha256);
  return { mediaId: presign.mediaId };
}

// ─── Locations & Geo ──────────────────────────────────────────────────────────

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

export async function getAuditLogs(params: {
  page?: number | undefined;
  pageSize?: number | undefined;
  action?: string | undefined;
  actorId?: string | undefined;
  resourceType?: string | undefined;
}): Promise<{ data: AuditLogDto[]; meta: { total: number; totalPages: number; page: number; pageSize: number } }> {
  const sp = new URLSearchParams();
  if (params.page !== undefined) sp.set('page', String(params.page));
  if (params.pageSize !== undefined) sp.set('pageSize', String(params.pageSize));
  if (params.action !== undefined) sp.set('action', params.action);
  if (params.actorId !== undefined) sp.set('actorId', params.actorId);
  if (params.resourceType !== undefined) sp.set('resourceType', params.resourceType);

  const qs = sp.toString();
  return requestFull<{ data: AuditLogDto[]; meta: { total: number; totalPages: number; page: number; pageSize: number } }>(
    `/admin/audit-logs${qs ? `?${qs}` : ''}`,
  );
}

export async function verifyAuditChain(): Promise<AuditChainVerificationResult> {
  return request<AuditChainVerificationResult>('/admin/audit-logs/verify-chain', {
    method: 'POST',
  });
}

// ─── Leads & CRM ─────────────────────────────────────────────────────────────

export interface GetLeadsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  status?: string | undefined;
  claimedBy?: string | undefined;
  provinceId?: string | undefined;
  districtId?: string | undefined;
  search?: string | undefined;
}

export async function getLeads(params: GetLeadsParams): Promise<{
  data: LeadDto[];
  meta: { total: number; totalPages: number; page: number; pageSize: number };
}> {
  const sp = new URLSearchParams();
  if (params.page !== undefined) sp.set('page', String(params.page));
  if (params.pageSize !== undefined) sp.set('pageSize', String(params.pageSize));
  if (params.status) sp.set('status', params.status);
  if (params.claimedBy) sp.set('claimedBy', params.claimedBy);
  if (params.provinceId) sp.set('provinceId', params.provinceId);
  if (params.districtId) sp.set('districtId', params.districtId);
  if (params.search) sp.set('search', params.search);

  const qs = sp.toString();
  return requestFull<{ data: LeadDto[]; meta: { total: number; totalPages: number; page: number; pageSize: number } }>(
    `/internal/leads${qs ? `?${qs}` : ''}`,
  );
}

export async function getLead(id: string): Promise<LeadDetailDto> {
  return request<LeadDetailDto>(`/internal/leads/${id}`);
}

export async function claimLead(id: string): Promise<LeadDto> {
  return request<LeadDto>(`/internal/leads/${id}/claim`, {
    method: 'POST',
  });
}

export async function releaseLead(id: string): Promise<LeadDto> {
  return request<LeadDto>(`/internal/leads/${id}/release`, {
    method: 'POST',
  });
}

export async function revealContact(id: string, input: ContactRevealInput): Promise<ContactRevealResponseDto> {
  return request<ContactRevealResponseDto>(`/internal/leads/${id}/contact-reveal`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateLeadStatus(id: string, input: UpdateLeadStatusInput): Promise<LeadDto> {
  return request<LeadDto>(`/internal/leads/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function reverifyListing(id: string, input: ReverifyListingInput): Promise<InternalListingDto> {
  return request<InternalListingDto>(`/internal/listings/${id}/reverify`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function scanListingTtl(): Promise<TtlScanResult> {
  return request<TtlScanResult>('/internal/listings/scan-ttl', {
    method: 'POST',
  });
}
