import { parseApiEnv, type ApiEnv } from '@rental-taydo/validation';

let cached: ApiEnv | null = null;

/**
 * Validate biến môi trường đúng một lần cho toàn tiến trình.
 * Ném lỗi gộp mọi vấn đề để người vận hành sửa một lượt.
 */
export function getApiEnv(): ApiEnv {
  if (cached === null) {
    cached = parseApiEnv(process.env);
  }
  return cached;
}

/** Chỉ dùng trong test để nạp lại env sau khi đổi biến. */
export function resetApiEnvCache(): void {
  cached = null;
}
