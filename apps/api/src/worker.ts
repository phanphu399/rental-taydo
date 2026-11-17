import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { Worker, type Job } from 'bullmq';
import { eq } from 'drizzle-orm';
import { getDbClient, mediaAssets } from '@rental-taydo/db';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
loadDotenv({ path: join(here, '..', '..', '..', '.env'), override: false, quiet: true });

import { getApiEnv } from './config/env.js';
import { buildStorageKey, MediaS3Service } from './media/media.s3.js';
import type { ImageJobData } from './media/media.service.js';
import { validateMagicBytes } from './media/media.validation.js';

export interface ProcessedVariant {
  readonly buffer: Buffer;
  readonly width: number;
  readonly height: number;
  readonly format: 'webp' | 'jpeg';
  readonly bytes: number;
}

export interface ProcessedImageResult {
  readonly thumb: ProcessedVariant;
  readonly detail: ProcessedVariant;
  readonly og: ProcessedVariant;
  readonly originalWidth: number;
  readonly originalHeight: number;
}

export interface ProcessImageOptions {
  readonly watermarkText?: string | undefined;
}

/**
 * Tạo SVG Watermark góc dưới phải, opacity 0.55, sans-serif.
 */
export function createWatermarkSvg(
  width: number,
  height: number,
  text = 'TayDo Rental',
): Buffer {
  const fontSize = Math.max(14, Math.round(width * 0.035));
  const paddingX = Math.max(12, Math.round(width * 0.025));
  const paddingY = Math.max(12, Math.round(height * 0.035));

  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .wm {
      font-family: sans-serif;
      font-size: ${fontSize}px;
      font-weight: bold;
      fill: rgba(255, 255, 255, 0.55);
      stroke: rgba(0, 0, 0, 0.35);
      stroke-width: 1px;
    }
  </style>
  <text x="${width - paddingX}" y="${height - paddingY}" text-anchor="end" class="wm">${text}</text>
</svg>`;
  return Buffer.from(svg);
}

/**
 * Xử lý hình ảnh với Sharp:
 * 1. .rotate() xoay theo EXIF
 * 2. Tước bỏ toàn bộ EXIF/GPS metadata (Sharp mặc định không lưu metadata khi output)
 * 3. Tạo 3 variant: thumb (400px webp), detail (1200px webp), og (1200x630 jpeg)
 * 4. Composite SVG watermark "TayDo Rental" góc dưới phải, opacity 0.55 sans-serif
 */
export async function processImage(
  inputBuffer: Buffer,
  options?: ProcessImageOptions | undefined,
): Promise<ProcessedImageResult> {
  const watermarkText = options?.watermarkText ?? 'TayDo Rental';

  // 1. .rotate() tự động xoay theo EXIF
  // Mặc định Sharp tước bỏ toàn bộ EXIF/GPS metadata khi export sang buffer mới mà không gọi .withMetadata()
  const oriented = await sharp(inputBuffer).rotate().toBuffer();
  const originalMeta = await sharp(oriented).metadata();
  const originalWidth = originalMeta.width ?? 1200;
  const originalHeight = originalMeta.height ?? 800;

  // 2. Variant thumb: 400px webp (fit: inside)
  const thumbResized = await sharp(oriented)
    .resize({ width: 400, withoutEnlargement: true, fit: 'inside' })
    .toBuffer();
  const thumbMeta = await sharp(thumbResized).metadata();
  const thumbWidth = thumbMeta.width ?? 400;
  const thumbHeight = thumbMeta.height ?? 300;
  const thumbWm = createWatermarkSvg(thumbWidth, thumbHeight, watermarkText);
  const thumbFinal = await sharp(thumbResized)
    .composite([{ input: thumbWm }])
    .webp({ quality: 75 })
    .toBuffer();

  // 3. Variant detail: 1200px webp (fit: inside)
  const detailResized = await sharp(oriented)
    .resize({ width: 1200, withoutEnlargement: true, fit: 'inside' })
    .toBuffer();
  const detailMeta = await sharp(detailResized).metadata();
  const detailWidth = detailMeta.width ?? 1200;
  const detailHeight = detailMeta.height ?? 900;
  const detailWm = createWatermarkSvg(detailWidth, detailHeight, watermarkText);
  const detailFinal = await sharp(detailResized)
    .composite([{ input: detailWm }])
    .webp({ quality: 80 })
    .toBuffer();

  // 4. Variant og: 1200x630 jpeg (fit: cover)
  const ogResized = await sharp(oriented)
    .resize({ width: 1200, height: 630, fit: 'cover' })
    .toBuffer();
  const ogWm = createWatermarkSvg(1200, 630, watermarkText);
  const ogFinal = await sharp(ogResized)
    .composite([{ input: ogWm }])
    .jpeg({ quality: 80 })
    .toBuffer();

  return {
    thumb: {
      buffer: thumbFinal,
      width: thumbWidth,
      height: thumbHeight,
      format: 'webp',
      bytes: thumbFinal.length,
    },
    detail: {
      buffer: detailFinal,
      width: detailWidth,
      height: detailHeight,
      format: 'webp',
      bytes: detailFinal.length,
    },
    og: {
      buffer: ogFinal,
      width: 1200,
      height: 630,
      format: 'jpeg',
      bytes: ogFinal.length,
    },
    originalWidth,
    originalHeight,
  };
}

/**
 * Khởi tạo BullMQ Worker lắng nghe queue `media.image`.
 */
export function createMediaWorker(): Worker<ImageJobData> {
  const env = getApiEnv();
  const s3Service = new MediaS3Service();

  const worker = new Worker<ImageJobData>(
    'media.image',
    async (job: Job<ImageJobData>) => {
      const { mediaId, storageKey, isPrivate, mimeType } = job.data;
      const dbClient = getDbClient();
      const db = dbClient.db;

      // 1. Tải bản ghi media asset
      const rows = await db
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.id, mediaId))
        .limit(1);
      const asset = rows[0];
      if (!asset) {
        throw new Error(`Media asset không tồn tại: ${mediaId}`);
      }

      // Đã sẵn sàng => bỏ qua idempotent
      if (asset.status === 'READY') {
        return;
      }

      // 2. Tải tệp từ S3
      const s3Bucket = isPrivate ? env.S3_PRIVATE_BUCKET : env.S3_PUBLIC_BUCKET;
      const buffer = await s3Service.getObject(s3Bucket, storageKey);

      // 3. Kiểm tra magic bytes
      if (!validateMagicBytes(buffer, mimeType)) {
        await db
          .update(mediaAssets)
          .set({
            status: 'FAILED',
            processingError: 'Định dạng tệp không khớp magic bytes',
            updatedAt: new Date(),
          })
          .where(eq(mediaAssets.id, mediaId));
        throw new Error(`Magic bytes không khớp MIME type: ${mimeType}`);
      }

      // 4. Xử lý ảnh (rotate, strip metadata, resize, watermark)
      const processed = await processImage(buffer, {
        watermarkText: env.MEDIA_WATERMARK_TEXT,
      });

      // 5. Upload các variant lên S3 public bucket
      const thumbKey = buildStorageKey(asset.ownerType, asset.ownerId, mediaId, 'webp', 'thumb');
      const detailKey = buildStorageKey(asset.ownerType, asset.ownerId, mediaId, 'webp', 'detail');
      const ogKey = buildStorageKey(asset.ownerType, asset.ownerId, mediaId, 'jpg', 'og');

      await Promise.all([
        s3Service.putObject(env.S3_PUBLIC_BUCKET, thumbKey, processed.thumb.buffer, 'image/webp', true),
        s3Service.putObject(env.S3_PUBLIC_BUCKET, detailKey, processed.detail.buffer, 'image/webp', true),
        s3Service.putObject(env.S3_PUBLIC_BUCKET, ogKey, processed.og.buffer, 'image/jpeg', true),
      ]);

      const publicBaseUrl = env.S3_PUBLIC_BASE_URL.replace(/\/+$/, '');
      const detailUrl = `${publicBaseUrl}/${detailKey}`;

      const variantsMap = {
        thumb: {
          url: `${publicBaseUrl}/${thumbKey}`,
          width: processed.thumb.width,
          height: processed.thumb.height,
          format: 'webp',
          bytes: processed.thumb.bytes,
        },
        detail: {
          url: detailUrl,
          width: processed.detail.width,
          height: processed.detail.height,
          format: 'webp',
          bytes: processed.detail.bytes,
        },
        og: {
          url: `${publicBaseUrl}/${ogKey}`,
          width: processed.og.width,
          height: processed.og.height,
          format: 'jpeg',
          bytes: processed.og.bytes,
        },
      };

      // 6. Cập nhật trạng thái READY
      await db
        .update(mediaAssets)
        .set({
          status: 'READY',
          cdnUrl: detailUrl,
          watermarkApplied: true,
          variants: variantsMap,
          width: processed.detail.width,
          height: processed.detail.height,
          updatedAt: new Date(),
        })
        .where(eq(mediaAssets.id, mediaId));
    },
    {
      connection: {
        url: env.REDIS_URL,
      },
      concurrency: 4,
    },
  );

  return worker;
}

// Chạy trực tiếp nếu là file entrypoint
const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const worker = createMediaWorker();
  console.info('Media worker đã khởi động, đang lắng nghe queue media.image...');

  const shutdown = async (): Promise<void> => {
    console.info('Đang dừng media worker...');
    await worker.close();
    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown());
  process.on('SIGINT', () => void shutdown());
}
