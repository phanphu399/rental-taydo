import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AuditAction } from '@rental-taydo/shared-types';
import type { Database } from '@rental-taydo/db';
import { encryptPii } from '@rental-taydo/db';

import type { AuditService } from '../../src/audit/audit.service.js';
import { DomainError } from '../../src/common/errors/domain-error.js';
import type { RequestContext, RequestUser } from '../../src/common/security/request-user.js';
import { getApiEnv, resetApiEnvCache } from '../../src/config/env.js';
import type { LeadsRepository } from '../../src/leads/leads.repository.js';
import { LeadsService } from '../../src/leads/leads.service.js';
import type { ListingsRepository } from '../../src/listings/listings.repository.js';

describe('Contact Reveal & Lead Security (Law 5, BR-17, BR-18)', () => {
  beforeAll(() => {
    const envPath = fileURLToPath(new URL('../../../../.env', import.meta.url));
    loadDotenv({ path: envPath, override: false, quiet: true });
    resetApiEnvCache();
  });

  const operatorUser: RequestUser = {
    id: '0193a1b2-1000-7000-8000-000000000001',
    email: 'operator@taydo.local',
    fullName: 'Contact Operator 1',
    status: 'ACTIVE',
    roles: ['CONTACT_OPERATOR'],
    permissions: ['lead:read:queue', 'lead:claim', 'lead:update:own', 'lead:contact:reveal'],
    provinceScopes: ['CT'],
    tokenVersion: 1,
    sessionId: '0193a1b2-1000-7000-8000-000000000002',
    twoFactorEnabled: false,
    mfaGraceExpired: false,
    mustChangePassword: false,
    createdAt: new Date(),
  };

  const otherUser: RequestUser = {
    id: '0193a1b2-2000-7000-8000-000000000001',
    email: 'other_operator@taydo.local',
    fullName: 'Contact Operator 2',
    status: 'ACTIVE',
    roles: ['CONTACT_OPERATOR'],
    permissions: ['lead:read:queue', 'lead:claim', 'lead:update:own', 'lead:contact:reveal'],
    provinceScopes: ['CT'],
    tokenVersion: 1,
    sessionId: '0193a1b2-2000-7000-8000-000000000002',
    twoFactorEnabled: false,
    mfaGraceExpired: false,
    mustChangePassword: false,
    createdAt: new Date(),
  };

  const requestCtx: RequestContext = {
    ip: '127.0.0.1',
    userAgent: 'Security-Audit-Runner/1.0',
    requestId: 'req-audit-test-lead-001',
  };

  const mockListing = {
    listing: {
      id: '0193a1b2-3000-7000-8000-000000000001',
      propertyId: '0193a1b2-4000-7000-8000-000000000001',
      unitId: null,
      provinceId: 'CT',
      districtId: 'NK',
      title: 'Phòng trọ cao cấp An Khánh Cần Thơ',
      slug: 'phong-tro-cao-cap-an-khanh-can-tho',
    },
  };

  it('1. Honeypot check: Khách gửi form có điền honeypot -> silent drop, không lưu DB', async () => {
    const insertLeadSpy = vi.fn();
    const mockRepo = {
      insertLead: insertLeadSpy,
      findDuplicate24h: vi.fn(),
    } as unknown as LeadsRepository;

    const service = new LeadsService(
      mockRepo,
      {} as unknown as ListingsRepository,
      {} as unknown as AuditService,
      {} as unknown as Database,
    );

    const result = await service.createPublicLead(
      {
        fullName: 'Bot Spammer',
        phone: '0912345678',
        honeypot: 'i-am-a-bot',
      },
      requestCtx,
    );

    expect(insertLeadSpy).not.toHaveBeenCalled();
    expect(result.code).toMatch(/^LD-\d{6}-[A-Z0-9]{4}$/);
  });

  it('2. Chống trùng lặp 24h: Cùng SĐT gửi lại cùng listing -> Trả lại mã lead cũ, không ghi DB mới', async () => {
    const existingDate = new Date('2026-11-17T10:00:00Z');
    const insertLeadSpy = vi.fn();
    const mockRepo = {
      findDuplicate24h: vi.fn().mockResolvedValue({
        id: 'existing-lead-id',
        code: 'LD-261117-AAAA',
        createdAt: existingDate,
      }),
      insertLead: insertLeadSpy,
    } as unknown as LeadsRepository;

    const mockListingsRepo = {
      findById: vi.fn().mockResolvedValue(mockListing),
    } as unknown as ListingsRepository;

    const service = new LeadsService(
      mockRepo,
      mockListingsRepo,
      {} as unknown as AuditService,
      {} as unknown as Database,
    );

    const result = await service.createPublicLead(
      {
        fullName: 'Nguyễn Văn A',
        phone: '0901234567',
        listingId: mockListing.listing.id,
      },
      requestCtx,
    );

    expect(insertLeadSpy).not.toHaveBeenCalled();
    expect(result.code).toBe('LD-261117-AAAA');
    expect(result.createdAt).toBe(existingDate.toISOString());
    expect(result.message).toContain('đã được ghi nhận');
  });

  it('3. LUẬT 5: Chưa claim lead mà gọi contact-reveal -> Trả 403 FORBIDDEN', async () => {
    const mockDb = {
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => cb({})),
    } as unknown as Database;

    const mockRepo = {
      findLeadByIdForUpdate: vi.fn().mockResolvedValue({
        id: 'lead-1',
        status: 'NEW',
        claimedBy: null,
        claimExpiresAt: null,
        provinceId: 'CT',
        propertyId: mockListing.listing.propertyId,
      }),
    } as unknown as LeadsRepository;

    const service = new LeadsService(
      mockRepo,
      {} as unknown as ListingsRepository,
      {} as unknown as AuditService,
      mockDb,
    );

    await expect(
      service.revealContact(
        operatorUser,
        'lead-1',
        { reason: 'Liên hệ chủ nhà để dẫn khách xem phòng' },
        requestCtx,
      ),
    ).rejects.toThrowError(DomainError);
  });

  it('4. LUẬT 5: Người khác gọi contact-reveal (không phải người đã claim) -> Trả 403 FORBIDDEN', async () => {
    const mockDb = {
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => cb({})),
    } as unknown as Database;

    const mockRepo = {
      findLeadByIdForUpdate: vi.fn().mockResolvedValue({
        id: 'lead-1',
        status: 'CLAIMED',
        claimedBy: operatorUser.id,
        claimExpiresAt: new Date(Date.now() + 10 * 60 * 1000), // còn 10 phút
        provinceId: 'CT',
        propertyId: mockListing.listing.propertyId,
      }),
    } as unknown as LeadsRepository;

    const service = new LeadsService(
      mockRepo,
      {} as unknown as ListingsRepository,
      {} as unknown as AuditService,
      mockDb,
    );

    // otherUser gọi reveal lead của operatorUser
    await expect(
      service.revealContact(
        otherUser,
        'lead-1',
        { reason: 'Liên hệ chủ nhà để dẫn khách xem phòng' },
        requestCtx,
      ),
    ).rejects.toThrowError(DomainError);
  });

  it('5. LUẬT 5: Claim đã hết hạn (> 24h) -> Trả 403 CLAIM_EXPIRED', async () => {
    const mockDb = {
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => cb({})),
    } as unknown as Database;

    const mockRepo = {
      findLeadByIdForUpdate: vi.fn().mockResolvedValue({
        id: 'lead-1',
        status: 'CLAIMED',
        claimedBy: operatorUser.id,
        claimExpiresAt: new Date(Date.now() - 60 * 1000), // đã hết hạn 1 phút trước
        provinceId: 'CT',
        propertyId: mockListing.listing.propertyId,
      }),
    } as unknown as LeadsRepository;

    const service = new LeadsService(
      mockRepo,
      {} as unknown as ListingsRepository,
      {} as unknown as AuditService,
      mockDb,
    );

    await expect(
      service.revealContact(
        operatorUser,
        'lead-1',
        { reason: 'Liên hệ chủ nhà để dẫn khách xem phòng' },
        requestCtx,
      ),
    ).rejects.toThrowError(DomainError);
  });

  it('6. LUẬT 5: Lý do mở khóa < 10 ký tự -> Trả lỗi 422 VALIDATION_FAILED', async () => {
    const mockDb = {
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => cb({})),
    } as unknown as Database;

    const mockRepo = {
      findLeadByIdForUpdate: vi.fn().mockResolvedValue({
        id: 'lead-1',
        status: 'CLAIMED',
        claimedBy: operatorUser.id,
        claimExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        provinceId: 'CT',
        propertyId: mockListing.listing.propertyId,
      }),
    } as unknown as LeadsRepository;

    const service = new LeadsService(
      mockRepo,
      {} as unknown as ListingsRepository,
      {} as unknown as AuditService,
      mockDb,
    );

    await expect(
      service.revealContact(
        operatorUser,
        'lead-1',
        { reason: 'Xem SĐT' }, // < 10 ký tự
        requestCtx,
      ),
    ).rejects.toThrowError(DomainError);
  });

  it('7. LUẬT 5: Mở khóa hợp lệ -> Giải mã SĐT + ghi audit_logs trong transaction + ghi contact_reveals', async () => {
    const env = getApiEnv();
    const rawOwnerPhone = '0908889999';
    const rawCustomerPhone = '0901112222';
    const encryptedOwnerPhone = encryptPii(rawOwnerPhone, env.PII_ENCRYPTION_KEY, 'phone');
    const encryptedCustomerPhone = encryptPii(rawCustomerPhone, env.PII_ENCRYPTION_KEY, 'phone');

    const mockDb = {
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => cb({})),
    } as unknown as Database;

    const mockAuditService = {
      record: vi.fn().mockResolvedValue(undefined),
    } as unknown as AuditService;

    const mockRepo = {
      findLeadByIdForUpdate: vi.fn().mockResolvedValue({
        id: 'lead-1',
        status: 'CLAIMED',
        claimedBy: operatorUser.id,
        claimExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        provinceId: 'CT',
        propertyId: mockListing.listing.propertyId,
        customerPhoneEncrypted: encryptedCustomerPhone,
      }),
      findPropertyWithPartner: vi.fn().mockResolvedValue({
        property: {
          id: mockListing.listing.propertyId,
          exactAddress: '123 Đường 3/2, Phường Xuân Khánh, Ninh Kiều, Cần Thơ',
        },
        partner: {
          id: 'partner-1',
          type: 'OWNER',
          phoneEncrypted: encryptedOwnerPhone,
          commissionType: 'FIXED_AMOUNT',
          commissionValue: 500000,
          commissionMinAmount: null,
          commissionNote: 'Chi trả sau khi ký hợp đồng',
        },
      }),
      insertContactReveal: vi.fn().mockResolvedValue({ id: 'reveal-1' }),
      insertActivity: vi.fn().mockResolvedValue({ id: 'act-1' }),
    } as unknown as LeadsRepository;

    const service = new LeadsService(
      mockRepo,
      {} as unknown as ListingsRepository,
      mockAuditService,
      mockDb,
    );

    const result = await service.revealContact(
      operatorUser,
      'lead-1',
      {
        reason: 'Khách hẹn xem phòng lúc 15h, cần gọi chủ nhà mở cửa',
        fields: ['OWNER_PHONE', 'EXACT_ADDRESS', 'COMMISSION'],
      },
      requestCtx,
    );

    // Kiểm tra kết quả trả về
    expect(result.leadId).toBe('lead-1');
    expect(result.partnerId).toBe('partner-1');
    expect(result.ownerPhone).toBe(rawOwnerPhone);
    expect(result.customerPhone).toBe(rawCustomerPhone);
    expect(result.exactAddress).toBe('123 Đường 3/2, Phường Xuân Khánh, Ninh Kiều, Cần Thơ');
    expect(result.commission?.commissionValue).toBe(500000);

    // Bắt buộc ghi audit_logs với AuditAction.CONTACT_REVEAL trong transaction
    expect(mockAuditService.record).toHaveBeenCalledTimes(1);
    expect(mockAuditService.record).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        actorId: operatorUser.id,
        action: AuditAction.CONTACT_REVEAL,
        resourceType: 'LEAD',
        resourceId: 'lead-1',
      }),
    );

    // Bắt buộc ghi contact_reveals và lead_activities
    expect(mockRepo.insertContactReveal).toHaveBeenCalledTimes(1);
    expect(mockRepo.insertActivity).toHaveBeenCalledTimes(1);
  });

  it('8. LUẬT 5: Nếu ghi audit_logs thất bại -> ném Exception, rollback toàn bộ và KHÔNG trả số', async () => {
    const env = getApiEnv();
    const rawOwnerPhone = '0908889999';
    const encryptedOwnerPhone = encryptPii(rawOwnerPhone, env.PII_ENCRYPTION_KEY, 'phone');

    const mockDb = {
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
        return cb({});
      }),
    } as unknown as Database;

    const mockAuditService = {
      record: vi.fn().mockRejectedValue(new Error('DB_DISK_FULL: Audit log insert failed')),
    } as unknown as AuditService;

    const mockRepo = {
      findLeadByIdForUpdate: vi.fn().mockResolvedValue({
        id: 'lead-1',
        status: 'CLAIMED',
        claimedBy: operatorUser.id,
        claimExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        provinceId: 'CT',
        propertyId: mockListing.listing.propertyId,
        customerPhoneEncrypted: null,
      }),
      findPropertyWithPartner: vi.fn().mockResolvedValue({
        property: {
          id: mockListing.listing.propertyId,
          exactAddress: '123 Đường 3/2',
        },
        partner: {
          id: 'partner-1',
          type: 'OWNER',
          phoneEncrypted: encryptedOwnerPhone,
        },
      }),
      insertContactReveal: vi.fn(),
      insertActivity: vi.fn(),
    } as unknown as LeadsRepository;

    const service = new LeadsService(
      mockRepo,
      {} as unknown as ListingsRepository,
      mockAuditService,
      mockDb,
    );

    // Khi audit log ghi thất bại, toàn bộ lời gọi revealContact phải thất bại
    await expect(
      service.revealContact(
        operatorUser,
        'lead-1',
        { reason: 'Khách hẹn xem phòng lúc 15h, cần gọi chủ nhà mở cửa' },
        requestCtx,
      ),
    ).rejects.toThrowError('DB_DISK_FULL: Audit log insert failed');
  });

  it('9. Tra cứu công khai (Lead Lookup): Tuyệt đối không trả PII, chỉ trả status và slug', async () => {
    const mockRepo = {
      findLeadByCodeAndLast4: vi.fn().mockResolvedValue({
        lead: {
          id: 'lead-1',
          code: 'LD-261117-9XYZ',
          status: 'VIEWING_SCHEDULED',
          createdAt: new Date('2026-11-17T10:00:00Z'),
          desiredViewingAt: new Date('2026-11-18T09:00:00Z'),
        },
        listingTitle: 'Phòng trọ An Khánh giá rẻ',
        listingSlug: 'phong-tro-an-khanh-gia-re',
      }),
    } as unknown as LeadsRepository;

    const service = new LeadsService(
      mockRepo,
      {} as unknown as ListingsRepository,
      {} as unknown as AuditService,
      {} as unknown as Database,
    );

    const lookupRes = await service.lookupPublicLead({
      code: 'LD-261117-9XYZ',
      phoneLast4: '1234',
    });

    expect(lookupRes.code).toBe('LD-261117-9XYZ');
    expect(lookupRes.status).toBe('VIEWING_SCHEDULED');
    expect(lookupRes.listingTitle).toBe('Phòng trọ An Khánh giá rẻ');
    expect(lookupRes.listingSlug).toBe('phong-tro-an-khanh-gia-re');
    // Không chứa PII
    expect((lookupRes as Record<string, unknown>).customerPhone).toBeUndefined();
    expect((lookupRes as Record<string, unknown>).exactAddress).toBeUndefined();
  });
});
