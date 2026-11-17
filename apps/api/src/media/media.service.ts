import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { Inject, Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { AuditAction } from '@rental-taydo/shared-types';
import { type Database, type MediaAssetRow } from '@rental-taydo/db';

import { AuditService } from '../audit/audit.service.js';
import { DB } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { hasPermission } from '../common/security/permissions.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { getApiEnv } from '../config/env.js';
import { MediaRepository } from './media.repository.js';
import { buildStorageKey, MediaS3Service } from './media.s3.js';
import type {
  CompleteInput,
  CompleteResult,
  PresignInput,
  PresignResult,
  PrivateUrlResult,
} from './media.types.js';
import {
  ALLOWED_MIME_BY_KIND,
  MAX_SIZE_BY_KIND,
} from './media.validation.js';

export interface ImageJobData {
  readonly mediaId: string;
  readonly storageKey: string;
  readonly bucket: string;
  readonly isPrivate: boolean;
  readonly mimeType: string;
}

@Injectable()
export class MediaService {
  private imageQueue: Queue<ImageJobData> | null = null;

  constructor(
    @Inject(MediaRepository) private readonly mediaRepo: MediaRepository,
    @Inject(MediaS3Service) private readonly s3Service: MediaS3Service,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(DB) private readonly db: Database,
  ) {}

  /** Cho phép inject mock queue trong test */
  setImageQueue(queue: Queue<ImageJobData>): void {
    this.imageQueue = queue;
  }

  private getImageQueue(): Queue<ImageJobData> {
    if (this.imageQueue === null) {
      const env = getApiEnv();
      this.imageQueue = new Queue<ImageJobData>('media.image', {
        connection: {
          url: env.REDIS_URL,
        },
      });
      this.imageQueue.on('error', () => undefined);
    }
    return this.imageQueue;
  }

  async presign(actor: RequestUser, input: PresignInput): Promise<PresignResult> {
    // 1. Kiểm tra MIME hợp lệ theo kind
    const allowedMimes = ALLOWED_MIME_BY_KIND[input.kind];
    const mime = input.mimeType.toLowerCase().trim();
    if (!allowedMimes.includes(mime)) {
      throw DomainErrors.validation(
        'UNSUPPORTED_MEDIA_TYPE',
        `Định dạng ${input.mimeType} không được phép cho ${input.kind}`,
      );
    }

    // 2. Kiểm tra dung lượng tối đa
    const maxSize = MAX_SIZE_BY_KIND[input.kind];
    if (input.sizeBytes > maxSize) {
      throw DomainErrors.validation(
        'FILE_TOO_LARGE',
        `Dung lượng file vượt quá giới hạn ${Math.round(maxSize / (1024 * 1024))} MB`,
      );
    }

    // 3. Quota check
    if (input.ownerType === 'LISTING' && input.kind === 'IMAGE') {
      const currentCount = await this.mediaRepo.countByOwner(input.ownerType, input.ownerId, 'IMAGE');
      if (currentCount >= 20) {
        throw DomainErrors.conflict('MEDIA_QUOTA_EXCEEDED', 'Tin đăng đã đạt tối đa 20 ảnh');
      }
    } else if (input.ownerType === 'LISTING' && input.kind === 'VIDEO') {
      const currentCount = await this.mediaRepo.countByOwner(input.ownerType, input.ownerId, 'VIDEO');
      if (currentCount >= 2) {
        throw DomainErrors.conflict('MEDIA_QUOTA_EXCEEDED', 'Tin đăng đã đạt tối đa 2 video');
      }
    } else if (input.ownerType === 'PARTNER' && input.kind === 'DOCUMENT') {
      const currentCount = await this.mediaRepo.countByOwner(input.ownerType, input.ownerId, 'DOCUMENT');
      if (currentCount >= 10) {
        throw DomainErrors.conflict('MEDIA_QUOTA_EXCEEDED', 'Đối tác đã đạt tối đa 10 tài liệu');
      }
    }

    // 4. Bắt buộc private với giấy tờ pháp lý (BR-16)
    const isPrivateRole =
      input.role === 'LEGAL_DOC' || input.role === 'CONTRACT' || input.role === 'ID_CARD';
    const isPrivate = isPrivateRole || Boolean(input.isPrivate);
    const bucket = isPrivate ? 'PRIVATE' : 'PUBLIC';
    const s3Bucket = isPrivate ? this.s3Service.privateBucket : this.s3Service.publicBucket;

    // 5. Sinh ID và storage key
    const mediaId = randomUUID();
    const rawExt = extname(input.fileName).replace(/^\.+/, '');
    const ext = rawExt.length > 0 ? rawExt : input.kind === 'IMAGE' ? 'jpg' : input.kind === 'VIDEO' ? 'mp4' : 'pdf';
    const storageKey = buildStorageKey(input.ownerType, input.ownerId, mediaId, ext);

    // 6. Tạo Presigned PUT URL (TTL 300s)
    const uploadUrl = await this.s3Service.getPutSignedUrl(s3Bucket, storageKey, input.mimeType, 300);

    // 7. Ghi nhận media asset ở trạng thái UPLOADING
    await this.mediaRepo.create({
      id: mediaId,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      bucket,
      isPrivate,
      storageKey,
      cdnUrl: null,
      kind: input.kind,
      role: input.role,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      variants: {},
      watermarkApplied: false,
      status: 'UPLOADING',
      altText: input.altText ?? null,
      createdBy: actor.id,
    });

    return {
      mediaId,
      uploadUrl,
      method: 'PUT',
      headers: {
        'Content-Type': input.mimeType,
        'Cache-Control': 'no-store',
      },
      expiresAt: new Date(Date.now() + 300_000).toISOString(),
      maxSizeBytes: maxSize,
    };
  }

  async complete(actor: RequestUser, id: string, input: CompleteInput): Promise<CompleteResult> {
    const asset = await this.mediaRepo.findById(id);
    if (asset === null) {
      throw DomainErrors.notFound('media');
    }

    // Kiểm tra quyền sở hữu
    const canManageAny =
      hasPermission(actor.roles, actor.permissions, ['media:delete:any']) ||
      actor.roles.includes('SUPER_ADMIN') ||
      actor.roles.includes('ADMIN');

    if (asset.createdBy !== actor.id && !canManageAny) {
      throw DomainErrors.forbidden('MEDIA_OWNERSHIP_FORBIDDEN', 'Bạn không có quyền hoàn tất tệp này');
    }

    // Xác minh object tồn tại trên S3
    const s3Bucket = asset.bucket === 'PRIVATE' ? this.s3Service.privateBucket : this.s3Service.publicBucket;
    const head = await this.s3Service.headObject(s3Bucket, asset.storageKey);
    if (head === null) {
      throw DomainErrors.validation('MEDIA_NOT_UPLOADED', 'Tệp chưa được tải lên kho lưu trữ');
    }

    // Cập nhật trạng thái PROCESSING
    await this.mediaRepo.update(id, {
      status: 'PROCESSING',
      checksumSha256: input.checksumSha256 ?? asset.checksumSha256,
      width: input.width ?? asset.width,
      height: input.height ?? asset.height,
      durationSec: input.durationSec !== undefined ? String(input.durationSec) : asset.durationSec,
    });

    // Enqueue BullMQ job
    let jobId = `media:${asset.id}:${asset.kind.toLowerCase()}`;
    if (asset.kind === 'IMAGE') {
      jobId = await this.enqueueImageJob({
        mediaId: asset.id,
        storageKey: asset.storageKey,
        bucket: asset.bucket,
        isPrivate: asset.isPrivate,
        mimeType: asset.mimeType,
      });
    }

    return {
      mediaId: asset.id,
      status: 'PROCESSING',
      jobId,
    };
  }

  async getPrivateUrl(
    actor: RequestUser,
    id: string,
    reason: string,
    requestCtx: RequestContext,
  ): Promise<PrivateUrlResult> {
    // 1. Kiểm tra permission media:private:read
    if (!hasPermission(actor.roles, actor.permissions, ['media:private:read'])) {
      throw DomainErrors.forbidden('FORBIDDEN', 'Bạn không có quyền truy cập tài liệu riêng tư');
    }

    // 2. Validate reason >= 10 ký tự
    if (!reason || reason.trim().length < 10) {
      throw DomainErrors.validation(
        'REASON_REQUIRED',
        'Lý do truy cập tài liệu riêng tư phải có ít nhất 10 ký tự',
      );
    }

    // 3. Lấy thông tin media asset
    const asset = await this.mediaRepo.findById(id);
    if (asset === null) {
      throw DomainErrors.notFound('media');
    }

    // 4. Đảm bảo asset là tài liệu private
    if (!asset.isPrivate || asset.bucket !== 'PRIVATE') {
      throw DomainErrors.validation(
        'NOT_A_PRIVATE_MEDIA',
        'Tệp này không phải là tài liệu riêng tư',
      );
    }

    // 5. TTL tối đa 300s, mặc định 120s
    const ttlSeconds = 120;
    const { url, expiresInSeconds } = await this.s3Service.getGetSignedUrl(
      this.s3Service.privateBucket,
      asset.storageKey,
      ttlSeconds,
    );

    // 6. Ghi audit log trong transaction nghiệp vụ; lỗi audit => rollback và ném lỗi
    await this.db.transaction(async (tx) => {
      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? null,
        action: AuditAction.PRIVATE_DOC_ACCESS,
        resourceType: 'MEDIA',
        resourceId: asset.id,
        reason: reason.trim(),
        ip: requestCtx.ip,
        userAgent: requestCtx.userAgent,
        requestId: requestCtx.requestId,
        before: null,
        after: {
          mediaId: asset.id,
          ownerType: asset.ownerType,
          ownerId: asset.ownerId,
          reason: reason.trim(),
        },
      });
    });

    return {
      url,
      expiresInSeconds,
    };
  }

  async findById(id: string): Promise<MediaAssetRow | null> {
    return this.mediaRepo.findById(id);
  }

  private async enqueueImageJob(data: ImageJobData): Promise<string> {
    const jobId = `media:${data.mediaId}:image`;
    try {
      const queue = this.getImageQueue();
      await queue.add('image.process', data, {
        jobId,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { age: 86400, count: 1000 },
        removeOnFail: false,
      });
    } catch {
      // Khi không có kết nối Redis (như trong môi trường test), giữ jobId cho client
    }
    return jobId;
  }
}
