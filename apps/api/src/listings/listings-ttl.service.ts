import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import {
  moderationLogs,
  type Database,
} from '@rental-taydo/db';
import { LISTING_TTL_DAYS } from '@rental-taydo/shared-types';
import { AuditService } from '../audit/audit.service.js';
import { DB, type DbTransaction } from '../common/database.module.js';
import { DomainErrors } from '../common/errors/domain-error.js';
import { assertProvinceScope } from '../common/security/province-scope.js';
import type { RequestContext, RequestUser } from '../common/security/request-user.js';
import { getApiEnv } from '../config/env.js';
import { ListingsRepository } from './listings.repository.js';
import { ListingsService } from './listings.service.js';
import type { InternalListingDto } from './listings.types.js';

export interface ReverifyListingInput {
  evidenceType: 'PHONE_CALL' | 'ZALO_MESSAGE' | 'FIELD_VISIT' | 'OTHER';
  note: string;
}

export interface TtlScanResult {
  scannedAt: string;
  expiredCount: number;
  archivedCount: number;
  details: {
    expiredListingIds: string[];
    archivedListingIds: string[];
  };
}

@Injectable()
export class ListingsTtlService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(ListingsTtlService.name);
  private timer: NodeJS.Timeout | null = null;
  private scanInFlight = false;

  constructor(
    @Inject(ListingsRepository) private readonly repository: ListingsRepository,
    @Inject(ListingsService) private readonly listingsService: ListingsService,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(DB) private readonly db: Database,
  ) {}

  /**
   * Bộ quét TTL chạy nền trong tiến trình API (BR-07).
   * Không dùng cron ngoài để tránh phụ thuộc hạ tầng mới; `TTL_SCAN_INTERVAL_MS=0` để tắt.
   * Test environment không bật để tránh truy vấn DB ngoài ý muốn.
   */
  onApplicationBootstrap(): void {
    const env = getApiEnv();
    if (env.NODE_ENV === 'test' || env.TTL_SCAN_INTERVAL_MS <= 0) return;

    this.timer = setInterval(() => {
      void this.runScheduledScan();
    }, env.TTL_SCAN_INTERVAL_MS);
    // Không giữ tiến trình sống chỉ vì bộ quét.
    this.timer.unref();
    this.logger.log(`Bộ quét TTL đã bật, chu kỳ ${env.TTL_SCAN_INTERVAL_MS}ms.`);
  }

  onApplicationShutdown(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async runScheduledScan(): Promise<void> {
    // Chống chồng chéo nếu một lượt quét kéo dài hơn chu kỳ.
    if (this.scanInFlight) return;
    this.scanInFlight = true;
    try {
      const result = await this.scanTtl();
      if (result.expiredCount > 0 || result.archivedCount > 0) {
        this.logger.log(
          `Quét TTL: ${result.expiredCount} tin hết hạn, ${result.archivedCount} tin lưu trữ.`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Quét TTL thất bại: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      this.scanInFlight = false;
    }
  }

  /**
   * Quét TTL tin đăng:
   * 1. Tin PUBLISHED có expires_at <= now() -> NEEDS_VERIFICATION (ẩn khỏi search ngay)
   * 2. Tin NEEDS_VERIFICATION quá 72h -> ARCHIVED (lưu trữ)
   * Đảm bảo tính idempotent: chạy nhiều lần không sinh trùng lặp.
   */
  async scanTtl(context?: RequestContext): Promise<TtlScanResult> {
    const now = new Date();
    const staleThreshold = new Date(now.getTime() - 72 * 60 * 60 * 1000); // 72h trước

    const expiredListings = await this.repository.findExpiredPublished(now, 200);
    const staleListings = await this.repository.findStaleNeedsVerification(staleThreshold, 200);

    const expiredListingIds: string[] = [];
    const archivedListingIds: string[] = [];

    // 1. Chuyển PUBLISHED -> NEEDS_VERIFICATION
    for (const listing of expiredListings) {
      await this.db.transaction(async (tx: DbTransaction) => {
        await this.repository.updateStatus(
          listing.id,
          'NEEDS_VERIFICATION',
          {
            needsVerificationSince: now,
          },
          tx,
        );

        await tx.insert(moderationLogs).values({
          listingId: listing.id,
          action: 'AUTO_EXPIRE',
          fromStatus: 'PUBLISHED',
          toStatus: 'NEEDS_VERIFICATION',
          reasonCode: 'TTL_EXPIRED',
          note: 'Tin đã hết thời hạn hiển thị theo quy tắc TTL (BR-07), chuyển sang chờ xác minh lại.',
          actorId: null,
          actorRole: null,
          isSystem: true,
          ip: context?.ip ?? null,
          requestId: context?.requestId ?? null,
        });

        await this.auditService.record(tx, {
          actorId: null,
          actorRole: 'SYSTEM',
          action: 'LISTING_UPDATED',
          resourceType: 'LISTING',
          resourceId: listing.id,
          ip: context?.ip ?? null,
          userAgent: context?.userAgent ?? null,
          requestId: context?.requestId ?? null,
          before: { status: 'PUBLISHED', expiresAt: listing.expiresAt?.toISOString() },
          after: { status: 'NEEDS_VERIFICATION', needsVerificationSince: now.toISOString() },
        });
      });

      expiredListingIds.push(listing.id);
    }

    // 2. Chuyển NEEDS_VERIFICATION (sau 72h) -> ARCHIVED
    for (const listing of staleListings) {
      await this.db.transaction(async (tx: DbTransaction) => {
        await this.repository.updateStatus(
          listing.id,
          'ARCHIVED',
          {
            archivedReason: 'TTL_EXPIRED',
          },
          tx,
        );

        await tx.insert(moderationLogs).values({
          listingId: listing.id,
          action: 'AUTO_ARCHIVE',
          fromStatus: 'NEEDS_VERIFICATION',
          toStatus: 'ARCHIVED',
          reasonCode: 'NEEDS_VERIFICATION_TIMEOUT',
          note: 'Tin ở trạng thái chờ xác minh quá 72h mà không được xác minh lại, tự động lưu trữ.',
          actorId: null,
          actorRole: null,
          isSystem: true,
          ip: context?.ip ?? null,
          requestId: context?.requestId ?? null,
        });

        await this.auditService.record(tx, {
          actorId: null,
          actorRole: 'SYSTEM',
          action: 'LISTING_ARCHIVED',
          resourceType: 'LISTING',
          resourceId: listing.id,
          ip: context?.ip ?? null,
          userAgent: context?.userAgent ?? null,
          requestId: context?.requestId ?? null,
          before: { status: 'NEEDS_VERIFICATION' },
          after: { status: 'ARCHIVED', archivedReason: 'TTL_EXPIRED' },
        });
      });

      archivedListingIds.push(listing.id);
    }

    return {
      scannedAt: now.toISOString(),
      expiredCount: expiredListingIds.length,
      archivedCount: archivedListingIds.length,
      details: {
        expiredListingIds,
        archivedListingIds,
      },
    };
  }

  /**
   * Nhân sự xác minh lại tin đăng (Reverify):
   * Khôi phục tin về trạng thái PUBLISHED và reset lại thời hạn TTL.
   */
  async reverify(
    actor: RequestUser,
    listingId: string,
    input: ReverifyListingInput,
    context: RequestContext,
  ): Promise<InternalListingDto> {
    const full = await this.repository.findById(listingId);
    if (!full) throw DomainErrors.notFound('listing');

    const listing = full.listing;
    assertProvinceScope(actor, listing.provinceId);

    const allowedStatuses = ['NEEDS_VERIFICATION', 'REJECTED', 'PAUSED'];
    if (!allowedStatuses.includes(listing.status)) {
      throw DomainErrors.invalidListingStatusTransition(listing.status, 'PUBLISHED');
    }

    const ttlDays = LISTING_TTL_DAYS[listing.propertyCategory] ?? 10;
    const now = new Date();
    const newExpiresAt = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);

    await this.db.transaction(async (tx: DbTransaction) => {
      await this.repository.reverifyListing(listing.id, newExpiresAt, actor.id, tx);

      await tx.insert(moderationLogs).values({
        listingId: listing.id,
        action: 'REVERIFY',
        fromStatus: listing.status,
        toStatus: 'PUBLISHED',
        reasonCode: input.evidenceType,
        note: input.note,
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'MODERATOR',
        isSystem: false,
        ip: context.ip ?? null,
        requestId: context.requestId ?? null,
      });

      await this.auditService.record(tx, {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? 'MODERATOR',
        action: 'LISTING_REVERIFIED',
        resourceType: 'LISTING',
        resourceId: listing.id,
        ip: context.ip ?? null,
        userAgent: context.userAgent ?? null,
        requestId: context.requestId ?? null,
        before: { status: listing.status, expiresAt: listing.expiresAt?.toISOString() },
        after: {
          status: 'PUBLISHED',
          verifiedAt: now.toISOString(),
          expiresAt: newExpiresAt.toISOString(),
          evidenceType: input.evidenceType,
        },
      });
    });

    const refreshed = await this.repository.findById(listing.id);
    if (!refreshed) throw DomainErrors.notFound('listing');

    return this.listingsService.getInternalById(actor, listing.id);
  }
}
