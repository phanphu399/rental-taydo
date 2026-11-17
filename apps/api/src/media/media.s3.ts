import { Injectable, Optional } from '@nestjs/common';
import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { getApiEnv } from '../config/env.js';

export interface HeadObjectResult {
  readonly contentLength?: number | undefined;
  readonly contentType?: string | undefined;
  readonly eTag?: string | undefined;
}

export function buildStorageKey(
  ownerType: string,
  ownerId: string,
  mediaId: string,
  ext: string,
  variant?: string | undefined,
): string {
  const shortOwner = ownerId.replace(/-/g, '').slice(0, 8);
  const cleanExt = ext.replace(/^\.+/, '');
  if (variant !== undefined && variant !== null && variant.length > 0) {
    return `${ownerType.toLowerCase()}s/${shortOwner}/variants/${mediaId}_${variant}.${cleanExt}`;
  }
  return `${ownerType.toLowerCase()}s/${shortOwner}/original/${mediaId}.${cleanExt}`;
}

export interface MediaS3Options {
  readonly endpoint?: string | undefined;
  readonly region?: string | undefined;
  readonly accessKey?: string | undefined;
  readonly secretKey?: string | undefined;
  readonly publicBucket?: string | undefined;
  readonly privateBucket?: string | undefined;
  readonly publicBaseUrl?: string | undefined;
  readonly forcePathStyle?: boolean | undefined;
}

@Injectable()
export class MediaS3Service {
  private readonly s3: S3Client;
  public readonly publicBucket: string;
  public readonly privateBucket: string;
  public readonly publicBaseUrl: string;

  constructor(@Optional() options?: MediaS3Options | undefined) {
    let endpoint = options?.endpoint;
    let region = options?.region ?? 'us-east-1';
    let accessKey = options?.accessKey;
    let secretKey = options?.secretKey;
    let publicBucket = options?.publicBucket;
    let privateBucket = options?.privateBucket;
    let publicBaseUrl = options?.publicBaseUrl;
    let forcePathStyle = options?.forcePathStyle ?? true;

    if (!endpoint || !accessKey || !secretKey || !publicBucket || !privateBucket || !publicBaseUrl) {
      try {
        const env = getApiEnv();
        endpoint = endpoint ?? env.S3_ENDPOINT;
        region = options?.region ?? env.S3_REGION;
        accessKey = accessKey ?? env.S3_ACCESS_KEY;
        secretKey = secretKey ?? env.S3_SECRET_KEY;
        publicBucket = publicBucket ?? env.S3_PUBLIC_BUCKET;
        privateBucket = privateBucket ?? env.S3_PRIVATE_BUCKET;
        publicBaseUrl = publicBaseUrl ?? env.S3_PUBLIC_BASE_URL;
        forcePathStyle = options?.forcePathStyle ?? env.S3_FORCE_PATH_STYLE;
      } catch {
        // Fallback cho môi trường test khi chưa nạp env
        endpoint = endpoint ?? 'http://localhost:9000';
        accessKey = accessKey ?? 'test_key';
        secretKey = secretKey ?? 'test_secret';
        publicBucket = publicBucket ?? 'taydo-public-media';
        privateBucket = privateBucket ?? 'taydo-private-docs';
        publicBaseUrl = publicBaseUrl ?? 'http://localhost:9000/taydo-public-media';
      }
    }

    this.publicBucket = publicBucket;
    this.privateBucket = privateBucket;
    this.publicBaseUrl = publicBaseUrl.replace(/\/+$/, '');

    this.s3 = new S3Client({
      endpoint,
      region,
      credentials: {
        accessKeyId: accessKey,
        secretAccessKey: secretKey,
      },
      forcePathStyle,
    });
  }

  /**
   * Tạo presigned PUT URL với TTL tối đa 300 giây (5 phút).
   */
  async getPutSignedUrl(
    bucket: string,
    key: string,
    contentType: string,
    expiresInSeconds = 300,
  ): Promise<string> {
    const ttl = Math.min(Math.max(1, expiresInSeconds), 300);
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      CacheControl: 'no-store',
    });
    return getSignedUrl(this.s3, command, { expiresIn: ttl });
  }

  /**
   * Tạo presigned GET URL cho tài liệu private với TTL <= 300 giây.
   */
  async getGetSignedUrl(
    bucket: string,
    key: string,
    expiresInSeconds = 120,
  ): Promise<{ url: string; expiresInSeconds: number }> {
    const ttl = Math.min(Math.max(1, expiresInSeconds), 300);
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    const url = await getSignedUrl(this.s3, command, { expiresIn: ttl });
    return { url, expiresInSeconds: ttl };
  }

  /**
   * Kiểm tra thông tin tệp trên S3. Trả về null nếu không tồn tại.
   */
  async headObject(bucket: string, key: string): Promise<HeadObjectResult | null> {
    try {
      const command = new HeadObjectCommand({ Bucket: bucket, Key: key });
      const response = await this.s3.send(command);
      return {
        contentLength: response.ContentLength,
        contentType: response.ContentType,
        eTag: response.ETag,
      };
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'name' in err) {
        const name = (err as { name?: string }).name;
        if (name === 'NotFound' || name === 'NoSuchKey' || name === '404') {
          return null;
        }
      }
      return null;
    }
  }

  /**
   * Tải tệp từ S3 dưới dạng Buffer.
   */
  async getObject(bucket: string, key: string): Promise<Buffer> {
    const command = new GetObjectCommand({ Bucket: bucket, Key: key });
    const response = await this.s3.send(command);
    if (!response.Body) {
      throw new Error(`S3 object rỗng: ${bucket}/${key}`);
    }
    const bytes = await response.Body.transformToByteArray();
    return Buffer.from(bytes);
  }

  /**
   * Lưu tệp lên S3.
   */
  async putObject(
    bucket: string,
    key: string,
    body: Buffer | Uint8Array,
    contentType: string,
    isPublic = true,
  ): Promise<void> {
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: isPublic ? 'public, max-age=31536000, immutable' : 'no-store',
    });
    await this.s3.send(command);
  }
}
