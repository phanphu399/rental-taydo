import type { MediaKind } from '@rental-taydo/shared-types';

export const ALLOWED_MIME_BY_KIND: Readonly<Record<MediaKind, readonly string[]>> = {
  IMAGE: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'],
  VIDEO: ['video/mp4', 'video/quicktime'],
  DOCUMENT: ['application/pdf', 'image/jpeg', 'image/png'],
};

export const MAX_SIZE_BY_KIND: Readonly<Record<MediaKind, number>> = {
  IMAGE: 15 * 1024 * 1024,
  VIDEO: 150 * 1024 * 1024,
  DOCUMENT: 25 * 1024 * 1024,
};

/**
 * Nhận diện MIME type dựa trên magic bytes của buffer.
 * Không phụ thuộc thư viện bên ngoài để đảm bảo bảo mật và tốc độ.
 */
export function detectMimeTypeFromBuffer(buffer: Buffer | Uint8Array): string | null {
  if (buffer.length < 4) {
    return null;
  }

  const b0 = buffer[0];
  const b1 = buffer[1];
  const b2 = buffer[2];
  const b3 = buffer[3];

  // JPEG: FF D8 FF
  if (b0 === 0xff && b1 === 0xd8 && b2 === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    b0 === 0x89 &&
    b1 === 0x50 &&
    b2 === 0x4e &&
    b3 === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF (bytes 0-3) + WEBP (bytes 8-11)
  if (
    buffer.length >= 12 &&
    b0 === 0x52 &&
    b1 === 0x49 &&
    b2 === 0x46 &&
    b3 === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }

  // PDF: %PDF (25 50 44 46)
  if (b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46) {
    return 'application/pdf';
  }

  // MP4 / QuickTime MOV / HEIC: offset 4-7 là "ftyp" (66 74 79 70)
  if (
    buffer.length >= 12 &&
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    const brand = Buffer.from(buffer.slice(8, 12)).toString('ascii').toLowerCase();
    if (['heic', 'mif1', 'msf1', 'heix', 'hevc'].includes(brand)) {
      return 'image/heic';
    }
    if (brand.startsWith('qt')) {
      return 'video/quicktime';
    }
    return 'video/mp4';
  }

  return null;
}

/**
 * Kiểm tra buffer có đúng định dạng MIME đã khai báo không.
 */
export function validateMagicBytes(buffer: Buffer | Uint8Array, expectedMime: string): boolean {
  const detected = detectMimeTypeFromBuffer(buffer);
  if (detected === null) {
    return false;
  }
  const cleanExpected = expectedMime.toLowerCase().trim();
  if (detected === cleanExpected) {
    return true;
  }
  // Tương thích giữa MP4 và QuickTime MOV
  if (
    (cleanExpected === 'video/quicktime' || cleanExpected === 'video/mp4') &&
    (detected === 'video/mp4' || detected === 'video/quicktime')
  ) {
    return true;
  }
  return false;
}
