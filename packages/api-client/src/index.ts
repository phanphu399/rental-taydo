/**
 * @rental-taydo/api-client — client HTTP dùng chung cho `apps/web` và `apps/admin`.
 * Frontend chỉ giao tiếp với backend qua HTTP, không import từ `apps/api` (AGENTS.md mục 4.1).
 */
export * from './openapi.js';
export * from './typed-client.js';
export { createApiClient, type ApiClient, type ApiClientOptions } from './client.js';
