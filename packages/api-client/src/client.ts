import createClient, { type Client } from 'openapi-fetch';

import type { paths } from './openapi.js';

export interface ApiClientOptions {
  /** Ví dụ `http://localhost:3001/api/v1`. Không kèm dấu `/` cuối. */
  readonly baseUrl: string;
  /** Truyền `fetch` tùy biến (test, SSR cache, timeout). */
  readonly fetch?: typeof globalThis.fetch;
  /** Header cố định; cookie phiên do trình duyệt tự gửi khi `credentials = include`. */
  readonly headers?: Readonly<Record<string, string>>;
  /** Mặc định `include` để gửi HttpOnly cookie phiên nội bộ. */
  readonly credentials?: RequestCredentials;
}

export type ApiClient = Client<paths>;

/**
 * Tạo client HTTP cho API nội bộ.
 * Không cache token trong localStorage — phiên dùng HttpOnly cookie (AGENTS.md mục 7).
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  return createClient<paths>({
    baseUrl: options.baseUrl.replace(/\/+$/, ''),
    credentials: options.credentials ?? 'include',
    ...(options.fetch !== undefined ? { fetch: options.fetch } : {}),
    ...(options.headers !== undefined ? { headers: { ...options.headers } } : {}),
  });
}
