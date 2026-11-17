import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  decryptPii,
  preparePhone,
  type Database,
} from '@rental-taydo/db';
import type { LeadActivityType, LeadStatus } from '@rental-taydo/shared-types';
import { AuditService } from '../audit/audit.service.js';
import { DB } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { assertProvinceScope } from '../common/security/province-scope.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { getApiEnv } from '../config/env.js';
import { ListingsRepository } from '../listings/listings.repository.js';
import { LeadsRepository } from './leads.repository.js';
import type {
  ContactRevealInput,
  ContactRevealResponseDto,
  InternalLeadDto,
  LeadDetailDto,
  LeadFilterInput,
  PublicLeadCreateInput,
  PublicLeadLookupInput,
  PublicLeadLookupResponseDto,
  PublicLeadResponseDto,
  UpdateLeadStatusInput,
} from './leads.types.js';

function generateLeadCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  // 4 ký tự base32 không chứa 0/O/1/I dễ nhầm
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = randomBytes(4);
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += alphabet[(bytes[i] ?? 0) % alphabet.length];
  }
  return `LD-${yy}${mm}${dd}-${rand}`;
}

function maskPhone(last4: string): string {
  return `09******${last4}`;
}

@Injectable()
export class LeadsService {
  constructor(
    @Inject(LeadsRepository) private readonly repository: LeadsRepository,
    @Inject(ListingsRepository) private readonly listingsRepo: ListingsRepository,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(DB) private readonly db: Database,
  ) {}

  async createPublicLead(
    input: PublicLeadCreateInput,
    context?: RequestContext,
  ): Promise<PublicLeadResponseDto> {
    // 1. Chống bot honeypot (silent drop)
    if (input.honeypot && input.honeypot.trim().length > 0) {
      return {
        code: generateLeadCode(),
        createdAt: new Date().toISOString(),
        message: 'Đăng ký nhận tư vấn thành công.',
      };
    }

    const env = getApiEnv();

    // 2. Chuẩn hóa + băm HMAC + mã hóa AES-256-GCM SĐT khách
    let prepared;
    try {
      prepared = preparePhone(input.phone, env.PHONE_HASH_PEPPER, env.PII_ENCRYPTION_KEY);
    } catch (err) {
      throw DomainErrors.validation(
        'INVALID_PHONE',
        err instanceof Error ? err.message : 'Số điện thoại không hợp lệ',
      );
    }

    // 3. Tìm thông tin listing và property
    let finalListingId = input.listingId;
    let propertyId: string;
    let unitId: string | null = null;
    let provinceId: string;
    let districtId: string | null = null;

    if (finalListingId) {
      const listingData = await this.listingsRepo.findById(finalListingId);
      if (!listingData) {
        throw DomainErrors.notFound('listing');
      }
      propertyId = listingData.listing.propertyId;
      unitId = listingData.listing.unitId;
      provinceId = listingData.listing.provinceId;
      districtId = listingData.listing.districtId;

      // 4. Chống trùng lặp 24h theo cùng số điện thoại + cùng tin đăng
      const duplicate = await this.repository.findDuplicate24h(prepared.hash, finalListingId);
      if (duplicate) {
        return {
          code: duplicate.code,
          createdAt: duplicate.createdAt.toISOString(),
          message: 'Yêu cầu của bạn về căn phòng này đã được ghi nhận. Chuyên viên sẽ liên hệ sớm.',
        };
      }
    } else {
      // Nếu khách để lại nhu cầu chung từ trang chủ hoặc ký gửi:
      // Tìm listing khả dụng đầu tiên
      const defaultListings = await this.listingsRepo.listPublic({
        page: 1,
        pageSize: 1,
        sort: 'newest',
      });
      const first = defaultListings.rows[0];
      if (first) {
        finalListingId = first.listing.id;
        propertyId = first.listing.propertyId;
        unitId = first.listing.unitId;
        provinceId = first.listing.provinceId;
        districtId = first.listing.districtId;
      } else {
        throw DomainErrors.conflict('NO_LISTINGS', 'Hệ thống chưa có tin đăng khả dụng');
      }
    }

    const code = generateLeadCode();

    const newLead = await this.db.transaction(async (tx) => {
      const lead = await this.repository.insertLead(
        {
          code,
          listingId: finalListingId as string,
          propertyId,
          unitId,
          customerName: input.fullName.trim(),
          customerPhoneHash: prepared.hash,
          customerPhoneEncrypted: prepared.encrypted,
          customerPhoneLast4: prepared.last4,
          preferredContactChannel: input.preferredContactChannel ?? 'PHONE',
          message: input.message?.trim() ?? null,
          desiredViewingAt: input.desiredViewingAt ? new Date(input.desiredViewingAt) : null,
          status: 'NEW',
          source: 'WEBSITE',
          provinceId,
          districtId,
          ipHash: null,
          userAgent: context?.userAgent ?? null,
        },
        tx,
      );

      await this.repository.insertActivity(
        {
          leadId: lead.id,
          actorId: null,
          actorRole: null,
          type: 'CREATED',
          content: 'Khách hàng để lại thông tin từ Website',
          metadata: {},
          isSystem: true,
        },
        tx,
      );

      return lead;
    });

    return {
      code: newLead.code,
      createdAt: newLead.createdAt.toISOString(),
      message: 'Đăng ký thành công! Chuyên viên Tây Đô Rental sẽ liên hệ với bạn trong 15 phút.',
    };
  }

  async lookupPublicLead(input: PublicLeadLookupInput): Promise<PublicLeadLookupResponseDto> {
    const row = await this.repository.findLeadByCodeAndLast4(input.code, input.phoneLast4);
    if (!row) {
      throw DomainErrors.notFound('lead');
    }

    return {
      code: row.lead.code,
      status: row.lead.status,
      createdAt: row.lead.createdAt.toISOString(),
      desiredViewingAt: row.lead.desiredViewingAt ? row.lead.desiredViewingAt.toISOString() : null,
      listingTitle: row.listingTitle ?? null,
      listingSlug: row.listingSlug ?? null,
    };
  }

  async listInternalLeads(
    user: RequestUser,
    filter: LeadFilterInput,
  ): Promise<{ rows: InternalLeadDto[]; total: number }> {
    if (filter.provinceId) {
      assertProvinceScope(user, filter.provinceId);
    } else if (user.provinceScopes && user.provinceScopes.length > 0) {
      filter = { ...filter, provinceId: user.provinceScopes[0] };
    }

    const { rows, total } = await this.repository.listLeads(filter);

    const now = Date.now();
    const mapped: InternalLeadDto[] = rows.map((r) => {
      const isExpired = r.lead.claimExpiresAt
        ? r.lead.claimExpiresAt.getTime() <= now
        : false;

      return {
        id: r.lead.id,
        code: r.lead.code,
        listingId: r.lead.listingId,
        listingTitle: r.listingTitle,
        listingCode: r.listingCode,
        propertyId: r.lead.propertyId,
        unitId: r.lead.unitId,
        customerName: r.lead.customerName,
        customerPhoneMasked: maskPhone(r.lead.customerPhoneLast4),
        customerPhoneLast4: r.lead.customerPhoneLast4,
        preferredContactChannel: r.lead.preferredContactChannel,
        message: r.lead.message,
        desiredViewingAt: r.lead.desiredViewingAt ? r.lead.desiredViewingAt.toISOString() : null,
        status: r.lead.status,
        source: r.lead.source,
        provinceId: r.lead.provinceId,
        districtId: r.lead.districtId,
        claimedBy: r.lead.claimedBy,
        claimedByName: r.claimedByName,
        claimedAt: r.lead.claimedAt ? r.lead.claimedAt.toISOString() : null,
        claimExpiresAt: r.lead.claimExpiresAt ? r.lead.claimExpiresAt.toISOString() : null,
        isClaimExpired: isExpired,
        firstContactedAt: r.lead.firstContactedAt ? r.lead.firstContactedAt.toISOString() : null,
        viewingScheduledAt: r.lead.viewingScheduledAt
          ? r.lead.viewingScheduledAt.toISOString()
          : null,
        viewingCompletedAt: r.lead.viewingCompletedAt
          ? r.lead.viewingCompletedAt.toISOString()
          : null,
        closedAt: r.lead.closedAt ? r.lead.closedAt.toISOString() : null,
        closedReason: r.lead.closedReason,
        lostReason: r.lead.lostReason,
        dealValue: r.lead.dealValue,
        expectedCommission: r.lead.expectedCommission,
        actualCommission: r.lead.actualCommission,
        createdAt: r.lead.createdAt.toISOString(),
        updatedAt: r.lead.updatedAt.toISOString(),
      };
    });

    return { rows: mapped, total };
  }

  async getLeadDetail(user: RequestUser, id: string): Promise<LeadDetailDto> {
    const row = await this.repository.findLeadById(id);
    if (!row) {
      throw DomainErrors.notFound('lead');
    }

    assertProvinceScope(user, row.lead.provinceId);

    const [activities, propPartner] = await Promise.all([
      this.repository.listActivities(id),
      this.repository.findPropertyWithPartner(row.lead.propertyId),
    ]);

    const isExpired = row.lead.claimExpiresAt
      ? row.lead.claimExpiresAt.getTime() <= Date.now()
      : false;

    return {
      id: row.lead.id,
      code: row.lead.code,
      listingId: row.lead.listingId,
      listingTitle: row.listingTitle,
      listingCode: row.listingCode,
      propertyId: row.lead.propertyId,
      unitId: row.lead.unitId,
      customerName: row.lead.customerName,
      customerPhoneMasked: maskPhone(row.lead.customerPhoneLast4),
      customerPhoneLast4: row.lead.customerPhoneLast4,
      preferredContactChannel: row.lead.preferredContactChannel,
      message: row.lead.message,
      desiredViewingAt: row.lead.desiredViewingAt
        ? row.lead.desiredViewingAt.toISOString()
        : null,
      status: row.lead.status,
      source: row.lead.source,
      provinceId: row.lead.provinceId,
      districtId: row.lead.districtId,
      claimedBy: row.lead.claimedBy,
      claimedByName: row.claimedByName,
      claimedAt: row.lead.claimedAt ? row.lead.claimedAt.toISOString() : null,
      claimExpiresAt: row.lead.claimExpiresAt ? row.lead.claimExpiresAt.toISOString() : null,
      isClaimExpired: isExpired,
      firstContactedAt: row.lead.firstContactedAt
        ? row.lead.firstContactedAt.toISOString()
        : null,
      viewingScheduledAt: row.lead.viewingScheduledAt
        ? row.lead.viewingScheduledAt.toISOString()
        : null,
      viewingCompletedAt: row.lead.viewingCompletedAt
        ? row.lead.viewingCompletedAt.toISOString()
        : null,
      closedAt: row.lead.closedAt ? row.lead.closedAt.toISOString() : null,
      closedReason: row.lead.closedReason,
      lostReason: row.lead.lostReason,
      dealValue: row.lead.dealValue,
      expectedCommission: row.lead.expectedCommission,
      actualCommission: row.lead.actualCommission,
      createdAt: row.lead.createdAt.toISOString(),
      updatedAt: row.lead.updatedAt.toISOString(),
      activities: activities.map((a) => ({
        id: a.activity.id,
        leadId: a.activity.leadId,
        actorId: a.activity.actorId,
        actorName: a.actorName,
        actorRole: a.activity.actorRole,
        type: a.activity.type,
        content: a.activity.content,
        metadata: (a.activity.metadata as Record<string, unknown>) ?? {},
        isSystem: a.activity.isSystem,
        createdAt: a.activity.createdAt.toISOString(),
      })),
      partnerSummary: propPartner?.partner
        ? {
            id: propPartner.partner.id,
            displayName: propPartner.partner.displayName,
            type: propPartner.partner.type,
          }
        : null,
      propertySummary: propPartner?.property
        ? {
            id: propPartner.property.id,
            publicAddress: propPartner.property.publicAddress,
          }
        : null,
    };
  }

  async claimLead(
    user: RequestUser,
    leadId: string,
    context?: RequestContext,
  ): Promise<InternalLeadDto> {
    const updated = await this.db.transaction(async (tx) => {
      const current = await this.repository.findLeadByIdForUpdate(leadId, tx);
      if (!current) {
        throw DomainErrors.notFound('lead');
      }

      assertProvinceScope(user, current.provinceId);

      // 1. Kiểm tra trạng thái đóng
      if (
        ['CLOSED_WON', 'CLOSED_LOST', 'SPAM', 'DUPLICATE'].includes(current.status)
      ) {
        throw DomainErrors.conflict(
          'INVALID_STATE',
          `Không thể nhận lead đang ở trạng thái ${current.status}`,
        );
      }

      // 2. Kiểm tra nếu có người khác đang claim và còn hạn (24h)
      const now = new Date();
      if (
        current.claimedBy &&
        current.claimExpiresAt &&
        current.claimExpiresAt > now &&
        current.claimedBy !== user.id
      ) {
        throw DomainErrors.conflict(
          'LEAD_ALREADY_CLAIMED',
          'Lead này đã được một chuyên viên khác nhận xử lý trong vòng 24h',
        );
      }

      // 3. Cập nhật claim 24h
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const claimed = await this.repository.claimLead(leadId, user.id, expiresAt, tx);
      if (!claimed) {
        throw DomainErrors.conflict('CLAIM_FAILED', 'Nhận lead thất bại');
      }

      // 4. Ghi activity
      await this.repository.insertActivity(
        {
          leadId,
          actorId: user.id,
          actorRole: user.roles[0] ?? null,
          type: 'CLAIMED',
          content: `${user.fullName} đã nhận phụ trách lead trong 24 giờ`,
          metadata: { claimExpiresAt: expiresAt.toISOString() },
          isSystem: false,
        },
        tx,
      );

      // 5. Ghi audit log
      await this.auditService.record(tx, {
        actorId: user.id,
        actorRole: user.roles[0] ?? null,
        action: 'LEAD_CLAIMED',
        resourceType: 'LEAD',
        resourceId: leadId,
        before: { claimedBy: current.claimedBy, status: current.status },
        after: { claimedBy: user.id, claimExpiresAt: expiresAt.toISOString(), status: 'CLAIMED' },
        reason: 'Chuyên viên nhận phụ trách lead',
        ip: context?.ip ?? null,
        userAgent: context?.userAgent ?? null,
        requestId: context?.requestId ?? null,
      });

      return claimed;
    });

    return this.getLeadDetail(user, updated.id);
  }

  async releaseLead(
    user: RequestUser,
    leadId: string,
    context?: RequestContext,
  ): Promise<InternalLeadDto> {
    const updated = await this.db.transaction(async (tx) => {
      const current = await this.repository.findLeadByIdForUpdate(leadId, tx);
      if (!current) {
        throw DomainErrors.notFound('lead');
      }

      assertProvinceScope(user, current.provinceId);

      const isClaimer = current.claimedBy === user.id;
      const isAdmin = user.roles.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r));

      if (!isClaimer && !isAdmin) {
        throw DomainErrors.forbidden(
          'FORBIDDEN',
          'Chỉ người đang phụ trách hoặc Admin mới có quyền nhả lead',
        );
      }

      const released = await this.repository.releaseLead(leadId, tx);
      if (!released) {
        throw DomainErrors.conflict('RELEASE_FAILED', 'Nhả lead thất bại');
      }

      await this.repository.insertActivity(
        {
          leadId,
          actorId: user.id,
          actorRole: user.roles[0] ?? null,
          type: 'RELEASED',
          content: `${user.fullName} đã nhả lead về hàng đợi chung`,
          metadata: {},
          isSystem: false,
        },
        tx,
      );

      await this.auditService.record(tx, {
        actorId: user.id,
        actorRole: user.roles[0] ?? null,
        action: 'LEAD_RELEASED',
        resourceType: 'LEAD',
        resourceId: leadId,
        before: { claimedBy: current.claimedBy, status: current.status },
        after: { claimedBy: null, status: 'NEW' },
        reason: 'Nhả lead về hàng đợi',
        ip: context?.ip ?? null,
        userAgent: context?.userAgent ?? null,
        requestId: context?.requestId ?? null,
      });

      return released;
    });

    return this.getLeadDetail(user, updated.id);
  }

  async updateLeadStatus(
    user: RequestUser,
    leadId: string,
    input: UpdateLeadStatusInput,
    context?: RequestContext,
  ): Promise<InternalLeadDto> {
    const updated = await this.db.transaction(async (tx) => {
      const current = await this.repository.findLeadByIdForUpdate(leadId, tx);
      if (!current) {
        throw DomainErrors.notFound('lead');
      }

      assertProvinceScope(user, current.provinceId);

      const isClaimer = current.claimedBy === user.id;
      const isAdmin = user.roles.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r));

      if (!isClaimer && !isAdmin) {
        throw DomainErrors.forbidden(
          'FORBIDDEN',
          'Bạn cần nhận phụ trách lead trước khi cập nhật tiến độ',
        );
      }

      const now = new Date();
      const patch: {
        status: LeadStatus;
        dealValue?: number | null | undefined;
        actualCommission?: number | null | undefined;
        lostReason?: typeof input.lostReason | null | undefined;
        closedReason?: string | null | undefined;
        firstContactedAt?: Date | null | undefined;
        viewingScheduledAt?: Date | null | undefined;
        viewingCompletedAt?: Date | null | undefined;
        closedAt?: Date | null | undefined;
      } = { status: input.status };

      let activityType: LeadActivityType = 'STATUS_CHANGED';

      if (input.status === 'CONTACTED') {
        activityType = 'CONTACTED';
        if (!current.firstContactedAt) patch.firstContactedAt = now;
      } else if (input.status === 'VIEWING_SCHEDULED') {
        activityType = 'VIEWING_SCHEDULED';
        patch.viewingScheduledAt = now;
      } else if (input.status === 'VIEWING_DONE') {
        activityType = 'VIEWING_COMPLETED';
        patch.viewingCompletedAt = now;
      } else if (input.status === 'CLOSED_WON') {
        activityType = 'CLOSED';
        patch.closedAt = now;
        patch.closedReason = 'CHỐT_THÀNH_CÔNG';
        if (input.dealValue !== undefined) patch.dealValue = input.dealValue;
        if (input.actualCommission !== undefined) {
          patch.actualCommission = input.actualCommission;
        }
      } else if (input.status === 'CLOSED_LOST') {
        activityType = 'CLOSED';
        patch.closedAt = now;
        if (!input.lostReason) {
          throw DomainErrors.validation(
            'LOST_REASON_REQUIRED',
            'Bắt buộc chọn lý do thất bại khi đóng lead',
          );
        }
        patch.lostReason = input.lostReason;
        patch.closedReason = input.note ?? input.lostReason;
      }

      const saved = await this.repository.updateLeadStatus(leadId, patch, tx);
      if (!saved) {
        throw DomainErrors.conflict('UPDATE_FAILED', 'Cập nhật thất bại');
      }

      await this.repository.insertActivity(
        {
          leadId,
          actorId: user.id,
          actorRole: user.roles[0] ?? null,
          type: activityType,
          content: input.note ? `Trạng thái mới: ${input.status}. Ghi chú: ${input.note}` : `Chuyển trạng thái sang ${input.status}`,
          metadata: {
            fromStatus: current.status,
            toStatus: input.status,
            dealValue: input.dealValue,
            commission: input.actualCommission,
          },
          isSystem: false,
        },
        tx,
      );

      if (['CLOSED_WON', 'CLOSED_LOST'].includes(input.status)) {
        await this.auditService.record(tx, {
          actorId: user.id,
          actorRole: user.roles[0] ?? null,
          action: 'LEAD_CLOSED',
          resourceType: 'LEAD',
          resourceId: leadId,
          before: { status: current.status },
          after: { status: input.status, dealValue: input.dealValue, commission: input.actualCommission },
          reason: input.note ?? `Đóng lead: ${input.status}`,
          ip: context?.ip ?? null,
          userAgent: context?.userAgent ?? null,
          requestId: context?.requestId ?? null,
        });
      }

      return saved;
    });

    return this.getLeadDetail(user, updated.id);
  }

  /**
   * MỞ KHÓA SỐ ĐIỆN THOẠI & THÔNG TIN CHỦ NHÀ
   * TUÂN THỦ NGHIÊM NGẶT LUẬT 5 (AGENTS.md mục 3 & BR-18):
   * 1. lead.claimed_by = currentUser.id
   * 2. lead.status IN {CLAIMED, CONTACTED, VIEWING_SCHEDULED, VIEWING_DONE}
   * 3. lead.claim_expires_at > now()
   * 4. reason >= 10 ký tự
   * 5. Ghi audit_logs action CONTACT_REVEAL trong cùng transaction
   * 6. Nếu ghi audit thất bại -> rollback toàn bộ, không trả số!
   */
  async revealContact(
    user: RequestUser,
    leadId: string,
    input: ContactRevealInput,
    context?: RequestContext,
  ): Promise<ContactRevealResponseDto> {
    const env = getApiEnv();
    const reasonTrimmed = input.reason ? input.reason.trim() : '';

    if (reasonTrimmed.length < 10) {
      throw DomainErrors.validation(
        'CONTACT_REVEAL_REASON_REQUIRED',
        'Lý do xem số điện thoại phải có tối thiểu 10 ký tự (Luật 5)',
      );
    }

    const fields = input.fields && input.fields.length > 0 ? input.fields : ['OWNER_PHONE'];

    return this.db.transaction(async (tx) => {
      // 1. SELECT FOR UPDATE trên lead
      const current = await this.repository.findLeadByIdForUpdate(leadId, tx);
      if (!current) {
        throw DomainErrors.notFound('lead');
      }

      assertProvinceScope(user, current.provinceId);

      // 2. Bắt buộc: lead.claimed_by === user.id
      if (current.claimedBy !== user.id) {
        throw DomainErrors.forbidden(
          'FORBIDDEN',
          'Luật 5: Bạn phải nhận phụ trách (claim) lead trước khi mở khóa thông tin liên hệ',
        );
      }

      // 3. Bắt buộc: claim còn hạn
      const now = new Date();
      if (!current.claimExpiresAt || current.claimExpiresAt.getTime() <= now.getTime()) {
        throw DomainErrors.forbidden(
          'CLAIM_EXPIRED',
          'Luật 5: Phiên phụ trách lead đã hết hạn 24 giờ. Vui lòng nhận lại lead.',
        );
      }

      // 4. Bắt buộc: trạng thái hợp lệ
      const validStatuses: LeadStatus[] = [
        'CLAIMED',
        'CONTACTED',
        'VIEWING_SCHEDULED',
        'VIEWING_DONE',
      ];
      if (!validStatuses.includes(current.status)) {
        throw DomainErrors.forbidden(
          'INVALID_STATE',
          `Luật 5: Không thể mở khóa liên hệ khi lead đang ở trạng thái ${current.status}`,
        );
      }

      // 5. Lấy partner của property
      const propPartner = await this.repository.findPropertyWithPartner(
        current.propertyId,
        tx,
      );
      if (!propPartner) {
        throw DomainErrors.notFound('property');
      }

      const partner = propPartner.partner;
      const property = propPartner.property;

      // 6. Giải mã SĐT chủ nhà / partner
      let revealedPhone: string;
      try {
        revealedPhone = decryptPii(partner.phoneEncrypted, env.PII_ENCRYPTION_KEY, 'phone');
      } catch {
        throw DomainErrors.conflict('DECRYPT_FAILED', 'Không thể giải mã số điện thoại đối tác');
      }

      // Giải mã SĐT khách hàng
      let customerPhone: string | undefined;
      try {
        customerPhone = decryptPii(current.customerPhoneEncrypted, env.PII_ENCRYPTION_KEY, 'phone');
      } catch {
        customerPhone = undefined;
      }

      // 7. Ghi audit_logs action CONTACT_REVEAL trong cùng transaction
      await this.auditService.record(tx, {
        actorId: user.id,
        actorRole: user.roles[0] ?? null,
        action: 'CONTACT_REVEAL',
        resourceType: 'LEAD',
        resourceId: leadId,
        before: null,
        after: {
          fields,
          leadId,
          partnerId: partner.id,
          propertyId: property.id,
        },
        reason: reasonTrimmed,
        ip: context?.ip ?? null,
        userAgent: context?.userAgent ?? null,
        requestId: context?.requestId ?? null,
      });

      // 8. Ghi bản ghi contact_reveals
      await this.repository.insertContactReveal(
        {
          leadId,
          actorId: user.id,
          partnerId: partner.id,
          fields,
          reason: reasonTrimmed,
          ip: context?.ip ?? null,
          userAgent: context?.userAgent ?? null,
          requestId: context?.requestId ?? null,
        },
        tx,
      );

      // 9. Ghi lead_activities
      await this.repository.insertActivity(
        {
          leadId,
          actorId: user.id,
          actorRole: user.roles[0] ?? null,
          type: 'REVEALED_CONTACT',
          content: `${user.fullName} đã mở khóa thông tin liên hệ. Lý do: ${reasonTrimmed}`,
          metadata: { fields, partnerId: partner.id },
          isSystem: false,
        },
        tx,
      );

      const result: ContactRevealResponseDto = {
        leadId,
        partnerId: partner.id,
        ownerPhone: partner.type === 'OWNER' ? revealedPhone : undefined,
        brokerPhone: partner.type !== 'OWNER' ? revealedPhone : undefined,
        customerPhone,
        exactAddress: fields.includes('EXACT_ADDRESS') ? property.exactAddress : undefined,
        commission: fields.includes('COMMISSION')
          ? {
              commissionType: partner.commissionType,
              commissionValue: partner.commissionValue ? Number(partner.commissionValue) : null,
              commissionMinAmount: partner.commissionMinAmount,
              commissionNote: partner.commissionNote,
            }
          : undefined,
        revealedAt: now.toISOString(),
      };

      return result;
    });
  }
}
