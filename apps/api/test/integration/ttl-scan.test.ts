import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Database } from '@rental-taydo/db';

import type { AuditService } from '../../src/audit/audit.service.js';
import type { RequestContext, RequestUser } from '../../src/common/security/request-user.js';
import { resetApiEnvCache } from '../../src/config/env.js';
import { ListingsTtlService } from '../../src/listings/listings-ttl.service.js';
import type { ListingsRepository } from '../../src/listings/listings.repository.js';
import type { ListingsService } from '../../src/listings/listings.service.js';

describe('Listing TTL Scanner & Lifecycle (BR-07, BR-08)', () => {
  beforeAll(() => {
    const envPath = fileURLToPath(new URL('../../../../../.env', import.meta.url));
    loadDotenv({ path: envPath, override: false, quiet: true });
    resetApiEnvCache();
  });

  const moderatorUser: RequestUser = {
    id: '0193a1b2-1000-7000-8000-000000000001',
    email: 'mod@taydo.local',
    fullName: 'Moderator 1',
    status: 'ACTIVE',
    roles: ['MODERATOR'],
    permissions: ['listing:approve', 'listing:verify', 'listing:read:internal'],
    provinceScopes: ['CT'],
    tokenVersion: 1,
    sessionId: '0193a1b2-1000-7000-8000-000000000002',
    twoFactorEnabled: true,
    mfaGraceExpired: false,
    mustChangePassword: false,
    createdAt: new Date(),
  };

  const requestCtx: RequestContext = {
    ip: '127.0.0.1',
    userAgent: 'TTL-Scanner-Runner/1.0',
    requestId: 'req-ttl-scan-001',
  };

  it('1. scanTtl: Chuyển tin hết hạn sang NEEDS_VERIFICATION và tin quá 72h sang ARCHIVED', async () => {
    const updateStatusSpy = vi.fn().mockResolvedValue({});
    const auditRecordSpy = vi.fn().mockResolvedValue(undefined);
    const txInsertSpy = vi.fn().mockReturnValue({ values: vi.fn().mockResolvedValue({}) });

    const mockDb = {
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
        return cb({ insert: txInsertSpy });
      }),
    } as unknown as Database;

    const mockRepo = {
      findExpiredPublished: vi.fn().mockResolvedValueOnce([
        {
          id: 'listing-expired-1',
          status: 'PUBLISHED',
          expiresAt: new Date(Date.now() - 3600 * 1000), // hết hạn 1 tiếng trước
        },
      ]),
      findStaleNeedsVerification: vi.fn().mockResolvedValueOnce([
        {
          id: 'listing-stale-1',
          status: 'NEEDS_VERIFICATION',
          needsVerificationSince: new Date(Date.now() - 80 * 3600 * 1000), // đã 80h
        },
      ]),
      updateStatus: updateStatusSpy,
    } as unknown as ListingsRepository;

    const service = new ListingsTtlService(
      mockRepo,
      {} as unknown as ListingsService,
      { record: auditRecordSpy } as unknown as AuditService,
      mockDb,
    );

    const result = await service.scanTtl(requestCtx);

    expect(result.expiredCount).toBe(1);
    expect(result.archivedCount).toBe(1);
    expect(result.details.expiredListingIds).toEqual(['listing-expired-1']);
    expect(result.details.archivedListingIds).toEqual(['listing-stale-1']);

    // Kiểm tra updateStatus được gọi với trạng thái đúng
    expect(updateStatusSpy).toHaveBeenCalledWith(
      'listing-expired-1',
      'NEEDS_VERIFICATION',
      expect.objectContaining({ needsVerificationSince: expect.any(Date) }),
      expect.anything(),
    );
    expect(updateStatusSpy).toHaveBeenCalledWith(
      'listing-stale-1',
      'ARCHIVED',
      expect.objectContaining({ archivedReason: 'TTL_EXPIRED' }),
      expect.anything(),
    );

    // Kiểm tra audit_logs và moderation_logs được ghi
    expect(auditRecordSpy).toHaveBeenCalledTimes(2);
    expect(txInsertSpy).toHaveBeenCalledTimes(2);
  });

  it('2. scanTtl: Tính IDEMPOTENT - Quét lần 2 ngay sau đó không sinh log hay cập nhật trùng', async () => {
    const updateStatusSpy = vi.fn();
    const auditRecordSpy = vi.fn();
    const mockDb = {
      transaction: vi.fn(),
    } as unknown as Database;

    const mockRepo = {
      // Lần 2 quét thì không còn tin nào hết hạn
      findExpiredPublished: vi.fn().mockResolvedValue([]),
      findStaleNeedsVerification: vi.fn().mockResolvedValue([]),
      updateStatus: updateStatusSpy,
    } as unknown as ListingsRepository;

    const service = new ListingsTtlService(
      mockRepo,
      {} as unknown as ListingsService,
      { record: auditRecordSpy } as unknown as AuditService,
      mockDb,
    );

    const result = await service.scanTtl(requestCtx);

    expect(result.expiredCount).toBe(0);
    expect(result.archivedCount).toBe(0);
    expect(updateStatusSpy).not.toHaveBeenCalled();
    expect(auditRecordSpy).not.toHaveBeenCalled();
  });

  it('3. reverify: Xác minh lại tin đăng thành công, reset TTL 7 ngày cho phòng trọ', async () => {
    const reverifySpy = vi.fn().mockResolvedValue({});
    const auditRecordSpy = vi.fn().mockResolvedValue(undefined);
    const txInsertSpy = vi.fn().mockReturnValue({ values: vi.fn().mockResolvedValue({}) });

    const mockDb = {
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
        return cb({ insert: txInsertSpy });
      }),
    } as unknown as Database;

    const mockListing = {
      listing: {
        id: 'listing-1',
        title: 'Phòng trọ sinh viên gần ĐH Cần Thơ',
        provinceId: 'CT',
        propertyCategory: 'BOARDING_ROOM',
        status: 'NEEDS_VERIFICATION',
        expiresAt: new Date(Date.now() - 3600 * 1000),
      },
    };

    const mockRepo = {
      findById: vi.fn().mockResolvedValue(mockListing),
      reverifyListing: reverifySpy,
    } as unknown as ListingsRepository;

    const mockListingsService = {
      getInternalById: vi.fn().mockResolvedValue({
        id: 'listing-1',
        status: 'PUBLISHED',
        title: 'Phòng trọ sinh viên gần ĐH Cần Thơ',
      }),
    } as unknown as ListingsService;

    const service = new ListingsTtlService(
      mockRepo,
      mockListingsService,
      { record: auditRecordSpy } as unknown as AuditService,
      mockDb,
    );

    const result = await service.reverify(
      moderatorUser,
      'listing-1',
      {
        evidenceType: 'PHONE_CALL',
        note: 'Đã gọi cho chủ nhà xác nhận phòng vẫn còn trống 2 phòng',
      },
      requestCtx,
    );

    expect(result.status).toBe('PUBLISHED');
    expect(reverifySpy).toHaveBeenCalledTimes(1);

    // Kiểm tra TTL được cộng 7 ngày (BOARDING_ROOM có TTL 7 ngày)
    const callArgs = reverifySpy.mock.calls[0] as [string, Date, string, unknown];
    const newExpiresAt = callArgs[1];
    const diffDays = Math.round((newExpiresAt.getTime() - Date.now()) / (24 * 3600 * 1000));
    expect(diffDays).toBe(7);

    // Kiểm tra audit record
    expect(auditRecordSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        actorId: moderatorUser.id,
        action: 'LISTING_REVERIFIED',
        resourceType: 'LISTING',
      }),
    );
  });
});
