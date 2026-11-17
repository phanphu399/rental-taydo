import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AuditAction } from '@rental-taydo/shared-types';
import type { Database, MediaAssetRow } from '@rental-taydo/db';

import type { AuditService } from '../../src/audit/audit.service.js';
import { DomainError } from '../../src/common/errors/domain-error.js';
import type { RequestContext, RequestUser } from '../../src/common/security/request-user.js';
import { resetApiEnvCache } from '../../src/config/env.js';
import type { MediaRepository } from '../../src/media/media.repository.js';
import { MediaS3Service } from '../../src/media/media.s3.js';
import { MediaService } from '../../src/media/media.service.js';

describe('Private Media & Signed URL Security (BR-16)', () => {
  beforeAll(() => {
    const envPath = fileURLToPath(new URL('../../../../../.env', import.meta.url));
    loadDotenv({ path: envPath, override: false, quiet: true });
    resetApiEnvCache();
  });
  const moderatorActor: RequestUser = {
    id: '0193a1b2-0000-7000-8000-000000000001',
    email: 'moderator@taydo.local',
    fullName: 'Moderator Fixture',
    status: 'ACTIVE',
    roles: ['MODERATOR'],
    permissions: ['media:private:read', 'listing:approve'],
    provinceScopes: ['CT'],
    tokenVersion: 1,
    sessionId: '0193a1b2-0000-7000-8000-000000000002',
    twoFactorEnabled: true,
    mfaGraceExpired: false,
    mustChangePassword: false,
    createdAt: new Date(),
  };

  const collectorActor: RequestUser = {
    id: '0193a1b2-0000-7000-8000-000000000003',
    email: 'collector@taydo.local',
    fullName: 'Collector Fixture',
    status: 'ACTIVE',
    roles: ['SUPPLY_COLLECTOR'],
    permissions: ['media:upload', 'media:delete:own'],
    provinceScopes: ['CT'],
    tokenVersion: 1,
    sessionId: '0193a1b2-0000-7000-8000-000000000004',
    twoFactorEnabled: false,
    mfaGraceExpired: false,
    mustChangePassword: false,
    createdAt: new Date(),
  };

  const requestCtx: RequestContext = {
    ip: '127.0.0.1',
    userAgent: 'Security-Audit-Runner/1.0',
    requestId: 'req-audit-test-001',
  };

  const privateAsset: MediaAssetRow = {
    id: '0193a1b2-1111-7000-8000-000000000001',
    ownerType: 'PARTNER',
    ownerId: '0193a1b2-2222-7000-8000-000000000002',
    bucket: 'PRIVATE',
    isPrivate: true,
    storageKey: 'partners/0193a1b2/original/0193a1b2-1111-7000-8000-000000000001.pdf',
    cdnUrl: null,
    kind: 'DOCUMENT',
    role: 'LEGAL_DOC',
    mimeType: 'application/pdf',
    sizeBytes: 1024 * 1024,
    width: null,
    height: null,
    durationSec: null,
    checksumSha256: null,
    variants: {},
    watermarkApplied: false,
    status: 'READY',
    processingError: null,
    sortOrder: 0,
    altText: 'Sổ hồng',
    createdBy: collectorActor.id,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  const publicAsset: MediaAssetRow = {
    ...privateAsset,
    id: '0193a1b2-3333-7000-8000-000000000003',
    bucket: 'PUBLIC',
    isPrivate: false,
    role: 'GALLERY',
    kind: 'IMAGE',
  };

  describe('S3 Client Signed URL Constraints', () => {
    it('áp đặt cứng thời hạn TTL tối đa không quá 300 giây (5 phút)', async () => {
      const s3Service = new MediaS3Service();

      // Thử yêu cầu TTL 600 giây (10 phút)
      const res600 = await s3Service.getGetSignedUrl(
        s3Service.privateBucket,
        privateAsset.storageKey,
        600,
      );
      expect(res600.expiresInSeconds).toBeLessThanOrEqual(300);
      expect(res600.url).toContain('X-Amz-Expires=300');

      // Yêu cầu TTL 120 giây
      const res120 = await s3Service.getGetSignedUrl(
        s3Service.privateBucket,
        privateAsset.storageKey,
        120,
      );
      expect(res120.expiresInSeconds).toBe(120);
      expect(res120.url).toContain('X-Amz-Expires=120');
    });

    it('PutSignedUrl cũng áp đặt TTL tối đa 300s', async () => {
      const s3Service = new MediaS3Service();
      const url = await s3Service.getPutSignedUrl(
        s3Service.publicBucket,
        'listings/123/original/test.jpg',
        'image/jpeg',
        500,
      );
      expect(url).toContain('X-Amz-Expires=300');
    });
  });

  describe('MediaService.getPrivateUrl Access Control & Mandatory Audit Log', () => {
    it('chặn người dùng không có permission media:private:read (403 Forbidden)', async () => {
      const mediaRepo = { findById: vi.fn() } as unknown as MediaRepository;
      const s3Service = { getGetSignedUrl: vi.fn() } as unknown as MediaS3Service;
      const auditService = { record: vi.fn() } as unknown as AuditService;
      const db = { transaction: vi.fn() } as unknown as Database;

      const service = new MediaService(mediaRepo, s3Service, auditService, db);

      await expect(
        service.getPrivateUrl(collectorActor, privateAsset.id, 'Kiểm tra giấy tờ pháp lý', requestCtx),
      ).rejects.toMatchObject({
        status: 403,
        code: 'FORBIDDEN',
      });
    });

    it('từ chối cấp URL nếu lý do < 10 ký tự', async () => {
      const mediaRepo = { findById: vi.fn().mockResolvedValue(privateAsset) } as unknown as MediaRepository;
      const s3Service = { getGetSignedUrl: vi.fn() } as unknown as MediaS3Service;
      const auditService = { record: vi.fn() } as unknown as AuditService;
      const db = { transaction: vi.fn() } as unknown as Database;

      const service = new MediaService(mediaRepo, s3Service, auditService, db);

      await expect(
        service.getPrivateUrl(moderatorActor, privateAsset.id, 'xem', requestCtx),
      ).rejects.toMatchObject({
        status: 422,
        code: 'REASON_REQUIRED',
      });
    });

    it('từ chối nếu media không phải là tài liệu riêng tư (isPrivate = false)', async () => {
      const mediaRepo = { findById: vi.fn().mockResolvedValue(publicAsset) } as unknown as MediaRepository;
      const s3Service = { getGetSignedUrl: vi.fn() } as unknown as MediaS3Service;
      const auditService = { record: vi.fn() } as unknown as AuditService;
      const db = { transaction: vi.fn() } as unknown as Database;

      const service = new MediaService(mediaRepo, s3Service, auditService, db);

      await expect(
        service.getPrivateUrl(
          moderatorActor,
          publicAsset.id,
          'Lý do hợp lệ để xem ảnh công khai',
          requestCtx,
        ),
      ).rejects.toMatchObject({
        status: 422,
        code: 'NOT_A_PRIVATE_MEDIA',
      });
    });

    it('ghi nhận audit log bắt buộc trong CÙNG transaction khi truy cập tài liệu riêng tư', async () => {
      const mediaRepo = { findById: vi.fn().mockResolvedValue(privateAsset) } as unknown as MediaRepository;
      const fakeSignedUrl = 'https://s3.local/private/doc.pdf?X-Amz-Expires=120';
      const s3Service = {
        privateBucket: 'taydo-private-docs',
        getGetSignedUrl: vi.fn().mockResolvedValue({ url: fakeSignedUrl, expiresInSeconds: 120 }),
      } as unknown as MediaS3Service;

      const recordedEntries: unknown[] = [];
      const auditService = {
        record: vi.fn().mockImplementation(async (_tx, entry) => {
          recordedEntries.push(entry);
        }),
      } as unknown as AuditService;

      let transactionCalled = false;
      const mockTx = { isTx: true };
      const db = {
        transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
          transactionCalled = true;
          return cb(mockTx);
        }),
      } as unknown as Database;

      const service = new MediaService(mediaRepo, s3Service, auditService, db);
      const reason = 'Đối soát pháp lý trước khi phê duyệt tin đăng';

      const result = await service.getPrivateUrl(moderatorActor, privateAsset.id, reason, requestCtx);

      // 1. Trả về signed URL hợp lệ và TTL <= 300s
      expect(result.url).toBe(fakeSignedUrl);
      expect(result.expiresInSeconds).toBeLessThanOrEqual(300);

      // 2. Bắt buộc mở transaction
      expect(transactionCalled).toBe(true);

      // 3. Ghi đúng bản ghi audit_logs
      expect(auditService.record).toHaveBeenCalledTimes(1);
      const entry = recordedEntries[0] as Record<string, unknown>;
      expect(entry['action']).toBe(AuditAction.PRIVATE_DOC_ACCESS);
      expect(entry['resourceType']).toBe('MEDIA');
      expect(entry['resourceId']).toBe(privateAsset.id);
      expect(entry['actorId']).toBe(moderatorActor.id);
      expect(entry['reason']).toBe(reason);
      expect(entry['ip']).toBe(requestCtx.ip);
      expect(entry['requestId']).toBe(requestCtx.requestId);
    });

    it('nếu ghi audit log thất bại, transaction bị rollback và KHÔNG trả về signed URL', async () => {
      const mediaRepo = { findById: vi.fn().mockResolvedValue(privateAsset) } as unknown as MediaRepository;
      const s3Service = {
        privateBucket: 'taydo-private-docs',
        getGetSignedUrl: vi.fn().mockResolvedValue({
          url: 'https://s3.local/should-not-be-returned',
          expiresInSeconds: 120,
        }),
      } as unknown as MediaS3Service;

      // Giả lập lỗi ghi audit log (ví dụ trigger tính hash thất bại hoặc DB constraint)
      const auditService = {
        record: vi.fn().mockRejectedValue(new DomainError('AUDIT_WRITE_FAILED', 'Ghi audit thất bại', 500)),
      } as unknown as AuditService;

      let transactionRolledBack = false;
      const db = {
        transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
          try {
            return await cb({});
          } catch (err) {
            transactionRolledBack = true;
            throw err;
          }
        }),
      } as unknown as Database;

      const service = new MediaService(mediaRepo, s3Service, auditService, db);
      const reason = 'Đối soát pháp lý trước khi phê duyệt tin đăng';

      await expect(
        service.getPrivateUrl(moderatorActor, privateAsset.id, reason, requestCtx),
      ).rejects.toThrow('Ghi audit thất bại');

      expect(transactionRolledBack).toBe(true);
    });
  });
});
