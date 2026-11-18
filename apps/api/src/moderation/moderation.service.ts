import { Inject, Injectable } from '@nestjs/common';
import type { Database } from '@rental-taydo/db';
import { LISTING_TTL_DAYS } from '@rental-taydo/shared-types';
import { AuditService } from '../audit/audit.service.js';
import { DB, type DbTransaction } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { assertProvinceScope } from '../common/security/province-scope.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { ListingsRepository } from '../listings/listings.repository.js';
import { ModerationRepository } from './moderation.repository.js';
import type { ModerationLogDto } from './moderation.types.js';

@Injectable()
export class ModerationService {
  constructor(
    @Inject(ModerationRepository) private readonly repository: ModerationRepository,
    @Inject(ListingsRepository) private readonly listingsRepository: ListingsRepository,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(DB) private readonly db: Database,
  ) {}

  async approve(
    actor: RequestUser,
    listingId: string,
    secondApproverId: string | null | undefined,
    note: string | null | undefined,
    context: RequestContext,
  ): Promise<void> {
    const full = await this.listingsRepository.findById(listingId);
    if (!full) throw DomainErrors.notFound('listing');
    const listing = full.listing;

    assertProvinceScope(actor, listing.provinceId);

    // LUẬT 4: Chặn người tạo tự duyệt tin của chính mình
    if (listing.createdBy === actor.id) {
      throw DomainErrors.selfApprovalForbidden();
    }

    if (listing.status !== 'PENDING_REVIEW') {
      throw DomainErrors.invalidListingStatusTransition(listing.status, 'PUBLISHED');
    }

    // Giao dịch SALE >= 10 tỷ yêu cầu người duyệt thứ hai độc lập
    const isBigSale =
      listing.listingType === 'SALE' &&
      listing.priceAmount != null &&
      listing.priceAmount >= 10_000_000_000;

    if (isBigSale) {
      if (!secondApproverId || secondApproverId === actor.id || secondApproverId === listing.createdBy) {
        throw DomainErrors.dualApprovalRequired();
      }
    }

    const ttlDays = LISTING_TTL_DAYS[listing.propertyCategory] ?? 10;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);

    await this.db.transaction(async (tx: DbTransaction) => {
      await this.listingsRepository.updateStatus(
        listingId,
        'PUBLISHED',
        {
          publishedAt: now,
          verifiedAt: now,
          verifiedBy: actor.id,
          expiresAt,
        },
        tx,
      );

      await this.repository.insertLog(tx, {
        listingId,
        action: 'APPROVE',
        fromStatus: 'PENDING_REVIEW',
        toStatus: 'PUBLISHED',
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'MODERATOR',
        note: note ?? (secondApproverId ? `Người duyệt thứ hai: ${secondApproverId}` : null),
        ip: context.ip,
        requestId: context.requestId,
      });

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'MODERATOR',
        action: 'LISTING_APPROVED',
        resourceType: 'LISTING',
        resourceId: listingId,
        ip: context.ip,
        userAgent: context.userAgent,
        requestId: context.requestId,
        before: { status: 'PENDING_REVIEW' },
        after: {
          status: 'PUBLISHED',
          verifiedAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
          secondApproverId: secondApproverId ?? null,
        },
      });
    });
  }

  async reject(
    actor: RequestUser,
    listingId: string,
    reasonCode: string,
    note: string | null | undefined,
    context: RequestContext,
  ): Promise<void> {
    const full = await this.listingsRepository.findById(listingId);
    if (!full) throw DomainErrors.notFound('listing');
    const listing = full.listing;

    assertProvinceScope(actor, listing.provinceId);

    // LUẬT 4: Người tạo không được thao tác kiểm duyệt trên tin của mình
    if (listing.createdBy === actor.id) {
      throw DomainErrors.selfApprovalForbidden();
    }

    if (listing.status !== 'PENDING_REVIEW') {
      throw DomainErrors.invalidListingStatusTransition(listing.status, 'REJECTED');
    }

    await this.db.transaction(async (tx: DbTransaction) => {
      await this.listingsRepository.updateStatus(
        listingId,
        'REJECTED',
        {
          rejectionReasonCode: reasonCode,
          rejectionNote: note ?? null,
        },
        tx,
      );

      await this.repository.insertLog(tx, {
        listingId,
        action: 'REJECT',
        fromStatus: 'PENDING_REVIEW',
        toStatus: 'REJECTED',
        reasonCode,
        note: note ?? null,
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'MODERATOR',
        ip: context.ip,
        requestId: context.requestId,
      });

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'MODERATOR',
        action: 'LISTING_REJECTED',
        resourceType: 'LISTING',
        resourceId: listingId,
        reason: reasonCode,
        ip: context.ip,
        userAgent: context.userAgent,
        requestId: context.requestId,
        before: { status: 'PENDING_REVIEW' },
        after: { status: 'REJECTED', reasonCode },
      });
    });
  }

  async requestChanges(
    actor: RequestUser,
    listingId: string,
    note: string,
    context: RequestContext,
  ): Promise<void> {
    const full = await this.listingsRepository.findById(listingId);
    if (!full) throw DomainErrors.notFound('listing');
    const listing = full.listing;

    assertProvinceScope(actor, listing.provinceId);

    if (listing.createdBy === actor.id) {
      throw DomainErrors.selfApprovalForbidden();
    }

    await this.db.transaction(async (tx: DbTransaction) => {
      await this.listingsRepository.updateStatus(
        listingId,
        'DRAFT',
        {
          rejectionNote: note,
        },
        tx,
      );

      await this.repository.insertLog(tx, {
        listingId,
        action: 'REQUEST_CHANGES',
        fromStatus: listing.status,
        toStatus: 'DRAFT',
        note,
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'MODERATOR',
        ip: context.ip,
        requestId: context.requestId,
      });
    });
  }

  async unpublish(
    actor: RequestUser,
    listingId: string,
    reasonCode: string,
    note: string | null | undefined,
    context: RequestContext,
  ): Promise<void> {
    const full = await this.listingsRepository.findById(listingId);
    if (!full) throw DomainErrors.notFound('listing');
    const listing = full.listing;

    assertProvinceScope(actor, listing.provinceId);

    await this.db.transaction(async (tx: DbTransaction) => {
      await this.listingsRepository.updateStatus(
        listingId,
        'ARCHIVED',
        {
          archivedReason: reasonCode,
        },
        tx,
      );

      await this.repository.insertLog(tx, {
        listingId,
        action: 'UNPUBLISH',
        fromStatus: listing.status,
        toStatus: 'ARCHIVED',
        reasonCode,
        note: note ?? null,
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'MODERATOR',
        ip: context.ip,
        requestId: context.requestId,
      });

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'MODERATOR',
        action: 'LISTING_ARCHIVED',
        resourceType: 'LISTING',
        resourceId: listingId,
        reason: reasonCode,
        ip: context.ip,
        userAgent: context.userAgent,
        requestId: context.requestId,
        before: { status: listing.status },
        after: { status: 'ARCHIVED', reasonCode },
      });
    });
  }

  async getLogs(listingId: string): Promise<ModerationLogDto[]> {
    const logs = await this.repository.getLogsByListingId(listingId);
    return logs.map((l) => ({
      id: l.id,
      listingId: l.listingId,
      action: l.action,
      fromStatus: l.fromStatus,
      toStatus: l.toStatus,
      reasonCode: l.reasonCode,
      note: l.note,
      actorId: l.actorId,
      actorRole: l.actorRole,
      isSystem: l.isSystem,
      createdAt: l.createdAt.toISOString(),
    }));
  }
}
