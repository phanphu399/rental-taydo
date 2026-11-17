import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Database } from '@rental-taydo/db';
import { encryptPii } from '@rental-taydo/db';
import type { LeadLostReason } from '@rental-taydo/shared-types';

import type { AuditService } from '../../src/audit/audit.service.js';
import { DomainError } from '../../src/common/errors/domain-error.js';
import type { RequestContext, RequestUser } from '../../src/common/security/request-user.js';
import { getApiEnv, resetApiEnvCache } from '../../src/config/env.js';
import type { LeadsRepository } from '../../src/leads/leads.repository.js';
import { LeadsService } from '../../src/leads/leads.service.js';
import type { ListingsRepository } from '../../src/listings/listings.repository.js';

describe('End-to-End Leads Flow (BR-17, BR-18, BR-19, Law 5)', () => {
  beforeAll(() => {
    const envPath = fileURLToPath(new URL('../../../../.env', import.meta.url));
    loadDotenv({ path: envPath, override: false, quiet: true });
    resetApiEnvCache();
  });

  const saleAgent1: RequestUser = {
    id: '0193a1b2-1111-7000-8000-000000000001',
    email: 'sale1@taydo.local',
    fullName: 'Sale Nhân Viên 1',
    status: 'ACTIVE',
    roles: ['CONTACT_OPERATOR'],
    permissions: ['lead:read:queue', 'lead:claim', 'lead:update:own', 'lead:contact:reveal'],
    provinceScopes: ['CT'],
    tokenVersion: 1,
    sessionId: '0193a1b2-1111-7000-8000-000000000002',
    twoFactorEnabled: false,
    mfaGraceExpired: false,
    mustChangePassword: false,
    createdAt: new Date(),
  };

  const saleAgent2: RequestUser = {
    id: '0193a1b2-2222-7000-8000-000000000001',
    email: 'sale2@taydo.local',
    fullName: 'Sale Nhân Viên 2',
    status: 'ACTIVE',
    roles: ['CONTACT_OPERATOR'],
    permissions: ['lead:read:queue', 'lead:claim', 'lead:update:own', 'lead:contact:reveal'],
    provinceScopes: ['CT'],
    tokenVersion: 1,
    sessionId: '0193a1b2-2222-7000-8000-000000000002',
    twoFactorEnabled: false,
    mfaGraceExpired: false,
    mustChangePassword: false,
    createdAt: new Date(),
  };

  const requestCtx: RequestContext = {
    ip: '127.0.0.1',
    userAgent: 'Leads-Flow-Test-Runner/1.0',
    requestId: 'req-e2e-leads-001',
  };

  it('Luồng E2E: Tạo lead -> Mask SĐT -> Claim 24h -> Chặn tranh claim -> Reveal có Audit -> Update Status -> Chốt giao dịch -> Lookup công khai', async () => {
    const env = getApiEnv();
    const rawCustomerPhone = '0901234567';
    const rawOwnerPhone = '0987654321';
    const encryptedCustomerPhone = encryptPii(rawCustomerPhone, env.PII_ENCRYPTION_KEY, 'phone');
    const encryptedOwnerPhone = encryptPii(rawOwnerPhone, env.PII_ENCRYPTION_KEY, 'phone');

    // Bộ nhớ giả lập DB cho 1 lead
    let leadState = {
      id: '0193a1b2-9999-7000-8000-000000000001',
      code: 'LD-261117-K8MN',
      listingId: '0193a1b2-3333-7000-8000-000000000001',
      propertyId: '0193a1b2-4444-7000-8000-000000000001',
      unitId: null as string | null,
      customerName: 'Trần Thị Thu Thảo',
      customerPhoneHash: 'hash123',
      customerPhoneEncrypted: encryptedCustomerPhone,
      customerPhoneLast4: '4567',
      preferredContactChannel: 'ZALO' as const,
      message: 'Tôi muốn xem phòng vào chiều mai lúc 15h.',
      desiredViewingAt: new Date(Date.now() + 24 * 3600 * 1000),
      status: 'NEW' as const,
      source: 'WEBSITE' as const,
      provinceId: 'CT',
      districtId: 'NK',
      claimedBy: null as string | null,
      claimedAt: null as Date | null,
      claimExpiresAt: null as Date | null,
      firstContactedAt: null as Date | null,
      viewingScheduledAt: null as Date | null,
      viewingCompletedAt: null as Date | null,
      closedAt: null as Date | null,
      closedReason: null as string | null,
      lostReason: null as LeadLostReason | null,
      dealValue: null as number | null,
      expectedCommission: null as number | null,
      actualCommission: null as number | null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockDb = {
      transaction: vi.fn().mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => cb({})),
    } as unknown as Database;

    const auditSpy = vi.fn().mockResolvedValue(undefined);
    const mockAuditService = { record: auditSpy } as unknown as AuditService;

    const mockRepo = {
      findDuplicate24h: vi.fn().mockResolvedValue(null),
      insertLead: vi.fn().mockImplementation(async (data: Record<string, unknown>) => {
        leadState = { ...leadState, ...data, id: '0193a1b2-9999-7000-8000-000000000001', createdAt: new Date() };
        return leadState;
      }),
      insertActivity: vi.fn().mockResolvedValue({ id: 'act-1' }),
      insertContactReveal: vi.fn().mockResolvedValue({ id: 'reveal-1' }),
      findLeadById: vi.fn().mockImplementation(async () => ({
        lead: leadState,
        listingTitle: 'Phòng trọ sinh viên gần ĐH Cần Thơ',
        listingCode: 'LS-2026-000001',
        claimedByName: leadState.claimedBy === saleAgent1.id ? saleAgent1.fullName : null,
        propertyAddress: 'Đường 3/2, Ninh Kiều, Cần Thơ',
        partnerId: 'partner-1',
      })),
      findLeadByIdForUpdate: vi.fn().mockImplementation(async () => ({ ...leadState })),
      claimLead: vi.fn().mockImplementation(async (_id: string, claimedBy: string, claimExpiresAt: Date) => {
        leadState = {
          ...leadState,
          claimedBy,
          claimedAt: new Date(),
          claimExpiresAt,
          status: 'CLAIMED',
          updatedAt: new Date(),
        };
        return leadState;
      }),
      releaseLead: vi.fn().mockImplementation(async () => {
        leadState = {
          ...leadState,
          claimedBy: null,
          claimedAt: null,
          claimExpiresAt: null,
          status: 'NEW',
          updatedAt: new Date(),
        };
        return leadState;
      }),
      updateLeadStatus: vi.fn().mockImplementation(async (_id: string, patch: Record<string, unknown>) => {
        leadState = { ...leadState, ...patch, updatedAt: new Date() };
        return leadState;
      }),
      findPropertyWithPartner: vi.fn().mockResolvedValue({
        property: {
          id: leadState.propertyId,
          exactAddress: 'Số 123 đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, Cần Thơ',
        },
        partner: {
          id: 'partner-1',
          type: 'OWNER',
          phoneEncrypted: encryptedOwnerPhone,
          commissionType: 'FIXED_AMOUNT',
          commissionValue: 1000000,
        },
      }),
      findLeadByCodeAndLast4: vi.fn().mockImplementation(async () => ({
        lead: leadState,
        listingTitle: 'Phòng trọ sinh viên gần ĐH Cần Thơ',
        listingSlug: 'phong-tro-sinh-vien-gan-dh-can-tho',
      })),
      listActivities: vi.fn().mockResolvedValue([]),
    } as unknown as LeadsRepository;

    const mockListingsRepo = {
      findById: vi.fn().mockResolvedValue({
        listing: {
          id: leadState.listingId,
          propertyId: leadState.propertyId,
          unitId: null,
          provinceId: 'CT',
          districtId: 'NK',
        },
      }),
    } as unknown as ListingsRepository;

    const service = new LeadsService(mockRepo, mockListingsRepo, mockAuditService, mockDb);

    // BƯỚC 1: Khách hàng tạo lead từ Website
    const created = await service.createPublicLead(
      {
        fullName: 'Trần Thị Thu Thảo',
        phone: rawCustomerPhone,
        listingId: leadState.listingId,
        message: 'Tôi muốn xem phòng vào chiều mai lúc 15h.',
      },
      requestCtx,
    );
    expect(created.code).toMatch(/^LD-\d{6}-[A-Z0-9]{4}$/);

    // BƯỚC 2: Xem chi tiết lead (SĐT khách bắt buộc bị che)
    const detail = await service.getLeadDetail(saleAgent1, leadState.id);
    expect(detail.customerPhoneMasked).toBe('09******4567');
    expect((detail as unknown as Record<string, unknown>).customerPhoneEncrypted).toBeUndefined();

    // BƯỚC 3: Sale Agent 1 Claim lead trong 24h
    const claimRes = await service.claimLead(saleAgent1, leadState.id, requestCtx);
    expect(claimRes.status).toBe('CLAIMED');
    expect(claimRes.claimedBy).toBe(saleAgent1.id);
    expect(claimRes.claimExpiresAt).toBeTruthy();

    // BƯỚC 4: Sale Agent 2 cố tình tranh claim -> Bị chặn 409 LEAD_ALREADY_CLAIMED
    await expect(
      service.claimLead(saleAgent2, leadState.id, requestCtx),
    ).rejects.toThrowError(DomainError);

    // BƯỚC 5: Sale Agent 1 mở khóa SĐT (Contact Reveal) tuân thủ LUẬT 5
    const revealRes = await service.revealContact(
      saleAgent1,
      leadState.id,
      {
        reason: 'Hẹn dẫn khách xem phòng lúc 15h, cần số liên hệ chủ nhà mở cửa',
        fields: ['OWNER_PHONE', 'EXACT_ADDRESS', 'COMMISSION'],
      },
      requestCtx,
    );
    expect(revealRes.ownerPhone).toBe(rawOwnerPhone);
    expect(revealRes.customerPhone).toMatch(/^(0|84)901234567$/);
    expect(revealRes.exactAddress).toBe('Số 123 đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, Cần Thơ');
    expect(revealRes.commission?.commissionValue).toBe(1000000);

    // BƯỚC 6: Cập nhật tiến độ xem phòng
    await service.updateLeadStatus(
      saleAgent1,
      leadState.id,
      {
        status: 'VIEWING_SCHEDULED',
        note: 'Đã hẹn lịch xem phòng ngày mai',
      },
      requestCtx,
    );
    expect(leadState.status).toBe('VIEWING_SCHEDULED');

    // BƯỚC 7: Chốt thành công (CLOSED_WON) kèm giá trị hợp đồng và hoa hồng
    const wonRes = await service.updateLeadStatus(
      saleAgent1,
      leadState.id,
      {
        status: 'CLOSED_WON',
        dealValue: 3000000,
        actualCommission: 1000000,
        note: 'Khách đã ký hợp đồng 12 tháng, chủ nhà đã thanh toán đủ hoa hồng',
      },
      requestCtx,
    );
    expect(wonRes.status).toBe('CLOSED_WON');
    expect(wonRes.dealValue).toBe(3000000);
    expect(wonRes.actualCommission).toBe(1000000);

    // BƯỚC 8: Khách hàng dùng mã code và 4 số cuối SĐT để tra cứu công khai
    const lookupRes = await service.lookupPublicLead({
      code: created.code,
      phoneLast4: '4567',
    });
    expect(lookupRes.status).toBe('CLOSED_WON');
    expect(lookupRes.listingTitle).toBe('Phòng trọ sinh viên gần ĐH Cần Thơ');
    // Tuyệt đối không rò rỉ SĐT hay địa chỉ thật
    expect((lookupRes as unknown as Record<string, unknown>).customerPhone).toBeUndefined();
    expect((lookupRes as unknown as Record<string, unknown>).exactAddress).toBeUndefined();
  });
});
