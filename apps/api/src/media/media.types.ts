import type {
  MediaBucket,
  MediaKind,
  MediaRole,
  MediaStatus,
} from '@rental-taydo/shared-types';

export type MediaOwnerType = 'LISTING' | 'PROPERTY' | 'UNIT' | 'PARTNER' | 'USER';

export interface PresignInput {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly kind: MediaKind;
  readonly role: MediaRole;
  readonly ownerType: MediaOwnerType;
  readonly ownerId: string;
  readonly isPrivate?: boolean | undefined;
  readonly altText?: string | null | undefined;
}

export interface PresignResult {
  readonly mediaId: string;
  readonly uploadUrl: string;
  readonly method: 'PUT';
  readonly headers: Record<string, string>;
  readonly expiresAt: string;
  readonly maxSizeBytes: number;
}

export interface CompleteInput {
  readonly checksumSha256?: string | undefined;
  readonly width?: number | undefined;
  readonly height?: number | undefined;
  readonly durationSec?: number | undefined;
}

export interface CompleteResult {
  readonly mediaId: string;
  readonly status: MediaStatus;
  readonly jobId: string;
}

export interface PrivateUrlInput {
  readonly reason: string;
}

export interface PrivateUrlResult {
  readonly url: string;
  readonly expiresInSeconds: number;
}

export interface MediaVariantInfo {
  readonly url: string;
  readonly width: number;
  readonly height: number;
  readonly format: string;
  readonly bytes: number;
}

export interface MediaVariantsMap {
  readonly thumb?: MediaVariantInfo | undefined;
  readonly detail?: MediaVariantInfo | undefined;
  readonly og?: MediaVariantInfo | undefined;
  readonly [key: string]: MediaVariantInfo | undefined;
}

export interface InternalMediaDto {
  readonly id: string;
  readonly ownerType: MediaOwnerType;
  readonly ownerId: string;
  readonly bucket: MediaBucket;
  readonly isPrivate: boolean;
  readonly cdnUrl: string | null;
  readonly kind: MediaKind;
  readonly role: MediaRole;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly width: number | null;
  readonly height: number | null;
  readonly durationSec: number | null;
  readonly checksumSha256: string | null;
  readonly variants: MediaVariantsMap;
  readonly watermarkApplied: boolean;
  readonly status: MediaStatus;
  readonly processingError: string | null;
  readonly sortOrder: number;
  readonly altText: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}
