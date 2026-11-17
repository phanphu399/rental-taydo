import type { RoleCode } from './enums.js';

/** Người dùng đã xác thực, được gắn vào request nội bộ. */
export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roles: RoleCode[];
  provinceScopes: string[];
  tokenVersion: number;
  sessionId: string;
}

/** Metadata phân trang thống nhất toàn hệ thống. */
export interface PaginationMeta {
  total: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

/** Phong bì phản hồi thành công: `{ data, meta? }`. */
export interface ApiResponse<TData, TMeta = PaginationMeta | null> {
  data: TData;
  meta: TMeta;
}

/** Phong bì lỗi: `{ error: { code, message, details, requestId } }`. */
export interface ApiErrorBody {
  code: string;
  message: string;
  details: Record<string, unknown> | null;
  requestId: string;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}

/** Kết quả kiểm tra sức khỏe từng phụ thuộc. */
export type HealthState = 'up' | 'down';

export interface DependencyHealth {
  name: string;
  status: HealthState;
  latencyMs: number | null;
  detail: string | null;
}

export interface HealthReport {
  status: HealthState;
  version: string;
  uptimeSeconds: number;
  checks: DependencyHealth[];
  checkedAt: string;
}
