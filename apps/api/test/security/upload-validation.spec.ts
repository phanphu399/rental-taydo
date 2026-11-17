import { describe, expect, it } from 'vitest';
import { presignMediaSchema } from '@rental-taydo/validation';

import {
  ALLOWED_MIME_BY_KIND,
  detectMimeTypeFromBuffer,
  MAX_SIZE_BY_KIND,
  validateMagicBytes,
} from '../../src/media/media.validation.js';

describe('Upload Validation & Magic Bytes Security', () => {
  describe('Magic Bytes Detection', () => {
    it('nhận diện chính xác JPEG qua magic bytes (FF D8 FF)', () => {
      const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
      expect(detectMimeTypeFromBuffer(jpegBuffer)).toBe('image/jpeg');
      expect(validateMagicBytes(jpegBuffer, 'image/jpeg')).toBe(true);
    });

    it('nhận diện chính xác PNG qua magic bytes (89 50 4E 47 0D 0A 1A 0A)', () => {
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
      expect(detectMimeTypeFromBuffer(pngBuffer)).toBe('image/png');
      expect(validateMagicBytes(pngBuffer, 'image/png')).toBe(true);
    });

    it('nhận diện chính xác WebP qua header RIFF và tag WEBP', () => {
      const webpBuffer = Buffer.concat([
        Buffer.from('RIFF', 'ascii'),
        Buffer.from([0x24, 0x00, 0x00, 0x00]),
        Buffer.from('WEBP', 'ascii'),
        Buffer.from('VP8 ', 'ascii'),
      ]);
      expect(detectMimeTypeFromBuffer(webpBuffer)).toBe('image/webp');
      expect(validateMagicBytes(webpBuffer, 'image/webp')).toBe(true);
    });

    it('nhận diện chính xác PDF qua header %PDF (25 50 44 46)', () => {
      const pdfBuffer = Buffer.from('%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<>>\nendobj', 'binary');
      expect(detectMimeTypeFromBuffer(pdfBuffer)).toBe('application/pdf');
      expect(validateMagicBytes(pdfBuffer, 'application/pdf')).toBe(true);
    });

    it('nhận diện chính xác MP4 / ISO Base Media qua ftyp tag', () => {
      const mp4Buffer = Buffer.concat([
        Buffer.from([0x00, 0x00, 0x00, 0x20]),
        Buffer.from('ftyp', 'ascii'),
        Buffer.from('isom', 'ascii'),
        Buffer.from([0x00, 0x00, 0x02, 0x00]),
      ]);
      expect(detectMimeTypeFromBuffer(mp4Buffer)).toBe('video/mp4');
      expect(validateMagicBytes(mp4Buffer, 'video/mp4')).toBe(true);
    });

    it('nhận diện chính xác HEIC qua ftypheic', () => {
      const heicBuffer = Buffer.concat([
        Buffer.from([0x00, 0x00, 0x00, 0x18]),
        Buffer.from('ftyp', 'ascii'),
        Buffer.from('heic', 'ascii'),
        Buffer.from([0x00, 0x00, 0x00, 0x00]),
      ]);
      expect(detectMimeTypeFromBuffer(heicBuffer)).toBe('image/heic');
      expect(validateMagicBytes(heicBuffer, 'image/heic')).toBe(true);
    });
  });

  describe('Anti-Spoofing & Content-Type Mismatch', () => {
    it('chặn file HTML/JS độc hại giả mạo làm ảnh JPEG', () => {
      const fakeJpeg = Buffer.from('<html><script>alert("hack")</script></html>', 'utf-8');
      expect(detectMimeTypeFromBuffer(fakeJpeg)).toBeNull();
      expect(validateMagicBytes(fakeJpeg, 'image/jpeg')).toBe(false);
    });

    it('chặn file script shell giả mạo làm PDF', () => {
      const fakePdf = Buffer.from('#!/bin/bash\nrm -rf /', 'utf-8');
      expect(detectMimeTypeFromBuffer(fakePdf)).toBeNull();
      expect(validateMagicBytes(fakePdf, 'application/pdf')).toBe(false);
    });

    it('chặn file rác hoặc quá ngắn (< 4 bytes)', () => {
      const tinyBuffer = Buffer.from([0x01, 0x02]);
      expect(detectMimeTypeFromBuffer(tinyBuffer)).toBeNull();
      expect(validateMagicBytes(tinyBuffer, 'image/jpeg')).toBe(false);
    });

    it('chặn tệp PNG được đổi tên thành đuôi .jpg khai báo image/jpeg', () => {
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect(validateMagicBytes(pngBuffer, 'image/jpeg')).toBe(false);
    });
  });

  describe('Presign Schema Validation & Business Rules', () => {
    const validListingId = '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';

    it('chấp nhận input presign ảnh hợp lệ', () => {
      const result = presignMediaSchema.safeParse({
        fileName: 'phong-tro.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 5 * 1024 * 1024,
        kind: 'IMAGE',
        role: 'GALLERY',
        ownerType: 'LISTING',
        ownerId: validListingId,
        isPrivate: false,
      });
      expect(result.success).toBe(true);
    });

    it('chặn ảnh vượt quá 15 MB', () => {
      const result = presignMediaSchema.safeParse({
        fileName: 'phong-tro-khung.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 16 * 1024 * 1024, // 16 MB > 15 MB
        kind: 'IMAGE',
        role: 'GALLERY',
        ownerType: 'LISTING',
        ownerId: validListingId,
        isPrivate: false,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('15 MB');
      }
    });

    it('chặn video vượt quá 150 MB', () => {
      const result = presignMediaSchema.safeParse({
        fileName: 'review.mp4',
        mimeType: 'video/mp4',
        sizeBytes: 160 * 1024 * 1024,
        kind: 'VIDEO',
        role: 'VIDEO_REVIEW',
        ownerType: 'LISTING',
        ownerId: validListingId,
        isPrivate: false,
      });
      expect(result.success).toBe(false);
    });

    it('chặn định dạng MIME không được phép cho IMAGE (như image/gif, text/html)', () => {
      const result = presignMediaSchema.safeParse({
        fileName: 'anim.gif',
        mimeType: 'image/gif',
        sizeBytes: 1024 * 1024,
        kind: 'IMAGE',
        role: 'GALLERY',
        ownerType: 'LISTING',
        ownerId: validListingId,
        isPrivate: false,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('không được phép cho IMAGE');
      }
    });

    it('bắt buộc isPrivate = true cho giấy tờ pháp lý (BR-16)', () => {
      const result = presignMediaSchema.safeParse({
        fileName: 'so-hong.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 2 * 1024 * 1024,
        kind: 'DOCUMENT',
        role: 'LEGAL_DOC',
        ownerType: 'PARTNER',
        ownerId: validListingId,
        isPrivate: false, // vi phạm BR-16
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('BR-16');
      }
    });

    it('bắt buộc ảnh bìa COVER phải là kind IMAGE', () => {
      const result = presignMediaSchema.safeParse({
        fileName: 'clip.mp4',
        mimeType: 'video/mp4',
        sizeBytes: 10 * 1024 * 1024,
        kind: 'VIDEO',
        role: 'COVER',
        ownerType: 'LISTING',
        ownerId: validListingId,
        isPrivate: false,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('Ảnh bìa phải là IMAGE');
      }
    });

    it('khớp danh mục cấu hình MIME và dung lượng', () => {
      expect(ALLOWED_MIME_BY_KIND.IMAGE).toEqual([
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/heic',
      ]);
      expect(ALLOWED_MIME_BY_KIND.VIDEO).toEqual(['video/mp4', 'video/quicktime']);
      expect(ALLOWED_MIME_BY_KIND.DOCUMENT).toEqual([
        'application/pdf',
        'image/jpeg',
        'image/png',
      ]);
      expect(MAX_SIZE_BY_KIND.IMAGE).toBe(15 * 1024 * 1024);
      expect(MAX_SIZE_BY_KIND.VIDEO).toBe(150 * 1024 * 1024);
      expect(MAX_SIZE_BY_KIND.DOCUMENT).toBe(25 * 1024 * 1024);
    });
  });
});
