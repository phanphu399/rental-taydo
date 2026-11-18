import { z } from 'zod';

/** Mã hoá base64 của đúng 32 byte (AES-256). */
const encryptionKeySchema = z
  .string()
  .min(44)
  .refine((value) => {
    try {
      return Buffer.from(value, 'base64').length === 32;
    } catch {
      return false;
    }
  }, 'PII_ENCRYPTION_KEY phải là base64 của 32 byte');

export const apiEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  API_PREFIX: z.string().startsWith('/').default('/api/v1'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  APP_VERSION: z.string().min(1).default('0.1.0'),
  /** Danh sách origin được phép CORS, phân tách bằng dấu phẩy. Không dùng `*`. */
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3002,http://localhost:5173')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    )
    .refine((origins) => origins.length > 0, 'CORS_ORIGINS phải có ít nhất một origin'),

  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL là bắt buộc')
    .refine(
      (value) => value.startsWith('postgres://') || value.startsWith('postgresql://'),
      'DATABASE_URL phải là chuỗi kết nối PostgreSQL',
    ),
  DATABASE_MAX_CONNECTIONS: z.coerce.number().int().min(1).max(100).default(10),
  REDIS_URL: z
    .string()
    .min(1, 'REDIS_URL là bắt buộc')
    .refine(
      (value) => value.startsWith('redis://') || value.startsWith('rediss://'),
      'REDIS_URL không hợp lệ',
    ),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET tối thiểu 32 ký tự'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET tối thiểu 32 ký tự'),
  JWT_ISSUER: z.string().min(1).default('rental-taydo-api'),
  JWT_AUDIENCE: z.string().min(1).default('rental-taydo-admin'),
  /** Thời hạn access/refresh; hỗ trợ dạng `900`, `15m`, `7d` (xem `parseDurationSeconds`). */
  JWT_ACCESS_TTL: z.string().min(1).default('15m'),
  JWT_REFRESH_TTL: z.string().min(1).default('7d'),
  /** Giới hạn số phiên hoạt động trên mỗi user (docs/02 mục 4.3.2). */
  SESSION_MAX_PER_USER: z.coerce.number().int().min(1).max(50).default(5),

  PHONE_HASH_PEPPER: z.string().min(32, 'PHONE_HASH_PEPPER tối thiểu 32 ký tự'),
  PII_ENCRYPTION_KEY: encryptionKeySchema,
  PII_KEY_VERSION: z.coerce.number().int().min(1).default(1),
  OBFUSCATION_SALT: z.string().min(32, 'OBFUSCATION_SALT tối thiểu 32 ký tự'),

  S3_ENDPOINT: z.string().url(),
  S3_REGION: z.string().min(1).default('us-east-1'),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_FORCE_PATH_STYLE: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  S3_PUBLIC_BUCKET: z.string().min(1).default('taydo-public-media'),
  S3_PRIVATE_BUCKET: z.string().min(1).default('taydo-private-docs'),
  S3_PUBLIC_BASE_URL: z.string().url(),

  MEDIA_MAX_IMAGE_MB: z.coerce.number().int().min(1).max(100).default(15),
  MEDIA_MAX_VIDEO_MB: z.coerce.number().int().min(1).max(1000).default(150),
  MEDIA_WATERMARK_TEXT: z.string().min(1).default('TayDo Rental'),

  /**
   * Chu kỳ quét TTL tin đăng trong tiến trình API (mili-giây).
   * `0` = tắt bộ quét tự động (dùng endpoint admin thủ công).
   */
  TTL_SCAN_INTERVAL_MS: z.coerce.number().int().min(0).max(86_400_000).default(900_000),
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;

/** Nguồn biến môi trường thô — tương thích `process.env` mà không phụ thuộc kiểu Node. */
export type RawEnv = Readonly<Record<string, string | undefined>>;

/**
 * Parse và validate biến môi trường. Ném lỗi gộp mọi vấn đề để người vận hành
 * sửa một lần thay vì sửa từng biến.
 */
export function parseApiEnv(raw: RawEnv): ApiEnv {
  const result = apiEnvSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Biến môi trường không hợp lệ:\n${details}`);
  }
  return result.data;
}
