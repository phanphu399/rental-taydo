import type { ApiResponse, HealthReport } from '@rental-taydo/shared-types';

/**
 * Hợp đồng API dùng cho `openapi-fetch`.
 *
 * Ở Phase 1 đây là bản viết tay tối thiểu phản chiếu `apps/api` (chỉ endpoint health).
 * Từ Phase 2 trở đi, tệp này được sinh tự động:
 *
 *   pnpm openapi:generate                              # xuất apps/api/openapi.json
 *   pnpm --filter @rental-taydo/api-client generate    # sinh src/openapi.generated.ts
 *
 * Không sửa tay sau khi đã bật sinh tự động — mọi thay đổi hợp đồng phải đi qua
 * `docs/03-database-and-api-design.md` và mã nguồn API (AGENTS.md mục 7).
 */

/** Phong bì thành công: `{ data, meta }` (docs/03 mục 19). */
export type HealthEnvelope = ApiResponse<HealthReport, null>;

export type ReadyEnvelope = ApiResponse<{ ready: boolean }, null>;

export interface paths {
  '/health': {
    get: {
      responses: {
        200: { content: { 'application/json': HealthEnvelope } };
        503: { content: { 'application/json': HealthEnvelope } };
      };
    };
  };
  '/health/ready': {
    get: {
      responses: {
        200: { content: { 'application/json': ReadyEnvelope } };
        503: { content: { 'application/json': ReadyEnvelope } };
      };
    };
  };
}
