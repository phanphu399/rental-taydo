import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { createWatermarkSvg, processImage } from '../../src/worker.js';

describe('Media Watermark & EXIF/GPS Stripping Security', () => {
  it('tạo SVG watermark đúng quy cách (bottom-right, opacity 0.55, sans-serif)', () => {
    const width = 1200;
    const height = 900;
    const watermarkText = 'TayDo Rental';
    const svgBuffer = createWatermarkSvg(width, height, watermarkText);
    const svgContent = svgBuffer.toString('utf-8');

    // 1. Chứa đúng nội dung thương hiệu
    expect(svgContent).toContain('TayDo Rental');

    // 2. Định dạng font sans-serif
    expect(svgContent).toContain('font-family: sans-serif');

    // 3. Opacity 0.55
    expect(svgContent).toContain('0.55');

    // 4. Vị trí góc dưới phải (text-anchor="end")
    expect(svgContent).toContain('text-anchor="end"');
  });

  it('tước bỏ 100% EXIF và GPS metadata khỏi mọi variant', async () => {
    // Tạo ảnh JPEG gốc có EXIF metadata (Make, Model, IFD0)
    const rawImageWithExif = await sharp({
      create: {
        width: 1600,
        height: 1200,
        channels: 3,
        background: { r: 120, g: 150, b: 200 },
      },
    })
      .withMetadata({
        exif: {
          IFD0: {
            Make: 'Apple',
            Model: 'iPhone 15 Pro',
            Software: 'Camera App',
          },
        },
      })
      .jpeg()
      .toBuffer();

    // Xác nhận ảnh đầu vào CÓ chứa EXIF
    const inputMeta = await sharp(rawImageWithExif).metadata();
    expect(inputMeta.exif).toBeDefined();

    // Chạy qua pipeline xử lý ảnh
    const result = await processImage(rawImageWithExif, { watermarkText: 'TayDo Rental' });

    // 1. Kiểm tra variant thumb (WebP, <= 400px, EXIF bị tước bỏ)
    const thumbMeta = await sharp(result.thumb.buffer).metadata();
    expect(thumbMeta.format).toBe('webp');
    expect(thumbMeta.width).toBeLessThanOrEqual(400);
    expect(thumbMeta.exif).toBeUndefined(); // EXIF GPS ĐÃ BỊ TƯỚC HOÀN TOÀN
    expect(result.thumb.format).toBe('webp');
    expect(result.thumb.bytes).toBeGreaterThan(0);

    // 2. Kiểm tra variant detail (WebP, <= 1200px, EXIF bị tước bỏ)
    const detailMeta = await sharp(result.detail.buffer).metadata();
    expect(detailMeta.format).toBe('webp');
    expect(detailMeta.width).toBeLessThanOrEqual(1200);
    expect(detailMeta.exif).toBeUndefined(); // EXIF GPS ĐÃ BỊ TƯỚC HOÀN TOÀN
    expect(result.detail.format).toBe('webp');
    expect(result.detail.bytes).toBeGreaterThan(0);

    // 3. Kiểm tra variant og (JPEG, 1200x630, EXIF bị tước bỏ)
    const ogMeta = await sharp(result.og.buffer).metadata();
    expect(ogMeta.format).toBe('jpeg');
    expect(ogMeta.width).toBe(1200);
    expect(ogMeta.height).toBe(630);
    expect(ogMeta.exif).toBeUndefined(); // EXIF GPS ĐÃ BỊ TƯỚC HOÀN TOÀN
    expect(result.og.format).toBe('jpeg');
    expect(result.og.bytes).toBeGreaterThan(0);
  });

  it('xử lý ảnh dọc đúng tỉ lệ và không vỡ kích thước', async () => {
    // Ảnh dọc 1200x1600
    const portraitImage = await sharp({
      create: {
        width: 1200,
        height: 1600,
        channels: 3,
        background: { r: 50, g: 80, b: 120 },
      },
    })
      .jpeg()
      .toBuffer();

    const result = await processImage(portraitImage);

    // Thumb không bị kéo méo (width <= 400)
    expect(result.thumb.width).toBeLessThanOrEqual(400);
    expect(result.thumb.height).toBeGreaterThan(result.thumb.width);

    // Detail width <= 1200
    expect(result.detail.width).toBeLessThanOrEqual(1200);

    // OG cố định chuẩn 1200x630 cho preview mạng xã hội
    expect(result.og.width).toBe(1200);
    expect(result.og.height).toBe(630);
  });
});
