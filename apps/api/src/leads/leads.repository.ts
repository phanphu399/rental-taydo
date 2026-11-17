import { Inject, Injectable } from '@nestjs/common';
import {
  contactReveals,
  leadActivities,
  leads,
  listings,
  partners,
  properties,
  users,
  type Database,
} from '@rental-taydo/db';
import type { LeadActivityType, LeadLostReason, LeadStatus } from '@rental-taydo/shared-types';
import { and, desc, eq, gt, ilike, or, sql } from 'drizzle-orm';
import { DB, type DbExecutor } from '../common/database.module.js';
import type { LeadFilterInput } from './leads.types.js';

export interface NewLeadRow {
  code: string;
  listingId: string;
  propertyId: string;
  unitId: string | null;
  customerName: string;
  customerPhoneHash: string;
  customerPhoneEncrypted: string;
  customerPhoneLast4: string;
  preferredContactChannel: 'PHONE' | 'ZALO' | 'SMS';
  message: string | null;
  desiredViewingAt: Date | null;
  status: LeadStatus;
  source: 'WEBSITE' | 'PHONE' | 'ZALO' | 'FACEBOOK' | 'REFERRAL' | 'WALK_IN' | 'OTHER';
  provinceId: string;
  districtId: string | null;
  ipHash: string | null;
  userAgent: string | null;
}

export interface NewLeadActivityRow {
  leadId: string;
  actorId: string | null;
  actorRole: string | null;
  type: LeadActivityType;
  content: string | null;
  metadata: Record<string, unknown>;
  isSystem: boolean;
}

export interface NewContactRevealRow {
  leadId: string;
  actorId: string;
  partnerId: string;
  fields: string[];
  reason: string;
  ip: string | null;
  userAgent: string | null;
  requestId: string | null;
}

@Injectable()
export class LeadsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  private getExecutor(executor?: DbExecutor): DbExecutor {
    return executor ?? this.db;
  }

  async findDuplicate24h(
    phoneHash: string,
    listingId: string,
    executor?: DbExecutor,
  ) {
    const exec = this.getExecutor(executor);
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const rows = await exec
      .select()
      .from(leads)
      .where(
        and(
          eq(leads.customerPhoneHash, phoneHash),
          eq(leads.listingId, listingId),
          gt(leads.createdAt, dayAgo),
        ),
      )
      .limit(1);

    return rows[0] ?? null;
  }

  async findLeadByCodeAndLast4(code: string, phoneLast4: string, executor?: DbExecutor) {
    const exec = this.getExecutor(executor);
    const [row] = await exec
      .select({
        lead: leads,
        listingTitle: listings.title,
        listingSlug: listings.slug,
      })
      .from(leads)
      .leftJoin(listings, eq(leads.listingId, listings.id))
      .where(
        and(
          eq(leads.code, code),
          eq(leads.customerPhoneLast4, phoneLast4),
        ),
      )
      .limit(1);

    return row ?? null;
  }

  async insertLead(data: NewLeadRow, executor?: DbExecutor) {
    const exec = this.getExecutor(executor);
    const [row] = await exec.insert(leads).values({
      code: data.code,
      listingId: data.listingId,
      propertyId: data.propertyId,
      unitId: data.unitId,
      customerName: data.customerName,
      customerPhoneHash: data.customerPhoneHash,
      customerPhoneEncrypted: data.customerPhoneEncrypted,
      customerPhoneLast4: data.customerPhoneLast4,
      preferredContactChannel: data.preferredContactChannel,
      message: data.message,
      desiredViewingAt: data.desiredViewingAt,
      status: data.status,
      source: data.source,
      provinceId: data.provinceId,
      districtId: data.districtId,
      ipHash: data.ipHash,
      userAgent: data.userAgent,
    }).returning();

    if (!row) {
      throw new Error('Không thể tạo bản ghi lead');
    }
    return row;
  }

  async insertActivity(data: NewLeadActivityRow, executor?: DbExecutor) {
    const exec = this.getExecutor(executor);
    const [row] = await exec.insert(leadActivities).values({
      leadId: data.leadId,
      actorId: data.actorId,
      actorRole: data.actorRole,
      type: data.type,
      content: data.content,
      metadata: data.metadata,
      isSystem: data.isSystem,
    }).returning();

    if (!row) {
      throw new Error('Không thể tạo bản ghi activity');
    }
    return row;
  }

  async insertContactReveal(data: NewContactRevealRow, executor?: DbExecutor) {
    const exec = this.getExecutor(executor);
    const [row] = await exec.insert(contactReveals).values({
      leadId: data.leadId,
      actorId: data.actorId,
      partnerId: data.partnerId,
      fields: data.fields,
      reason: data.reason,
      ip: data.ip,
      userAgent: data.userAgent,
      requestId: data.requestId,
    }).returning();

    if (!row) {
      throw new Error('Không thể ghi nhận contact reveal');
    }
    return row;
  }

  async findLeadById(id: string, executor?: DbExecutor) {
    const exec = this.getExecutor(executor);
    const [row] = await exec
      .select({
        lead: leads,
        listingTitle: listings.title,
        listingCode: listings.code,
        claimedByName: users.fullName,
        propertyAddress: properties.publicAddress,
        partnerId: properties.partnerId,
      })
      .from(leads)
      .leftJoin(listings, eq(leads.listingId, listings.id))
      .leftJoin(properties, eq(leads.propertyId, properties.id))
      .leftJoin(users, eq(leads.claimedBy, users.id))
      .where(eq(leads.id, id))
      .limit(1);

    return row ?? null;
  }

  async findLeadByIdForUpdate(id: string, executor: DbExecutor) {
    const [row] = await executor
      .select()
      .from(leads)
      .where(eq(leads.id, id))
      .for('update')
      .limit(1);

    return row ?? null;
  }

  async findPropertyWithPartner(propertyId: string, executor?: DbExecutor) {
    const exec = this.getExecutor(executor);
    const [row] = await exec
      .select({
        property: properties,
        partner: partners,
      })
      .from(properties)
      .innerJoin(partners, eq(properties.partnerId, partners.id))
      .where(eq(properties.id, propertyId))
      .limit(1);

    return row ?? null;
  }

  async listActivities(leadId: string, executor?: DbExecutor) {
    const exec = this.getExecutor(executor);
    return exec
      .select({
        activity: leadActivities,
        actorName: users.fullName,
      })
      .from(leadActivities)
      .leftJoin(users, eq(leadActivities.actorId, users.id))
      .where(eq(leadActivities.leadId, leadId))
      .orderBy(desc(leadActivities.createdAt));
  }

  async listLeads(filter: LeadFilterInput, executor?: DbExecutor) {
    const exec = this.getExecutor(executor);
    const conditions = [];

    if (filter.status) {
      conditions.push(eq(leads.status, filter.status));
    }
    if (filter.claimedBy) {
      conditions.push(eq(leads.claimedBy, filter.claimedBy));
    }
    if (filter.provinceId) {
      conditions.push(eq(leads.provinceId, filter.provinceId));
    }
    if (filter.districtId) {
      conditions.push(eq(leads.districtId, filter.districtId));
    }
    if (filter.search) {
      const q = `%${filter.search}%`;
      conditions.push(
        or(
          ilike(leads.code, q),
          ilike(leads.customerName, q),
          eq(leads.customerPhoneLast4, filter.search),
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const offset = (filter.page - 1) * filter.pageSize;

    const [rows, countRes] = await Promise.all([
      exec
        .select({
          lead: leads,
          listingTitle: listings.title,
          listingCode: listings.code,
          claimedByName: users.fullName,
        })
        .from(leads)
        .leftJoin(listings, eq(leads.listingId, listings.id))
        .leftJoin(users, eq(leads.claimedBy, users.id))
        .where(whereClause)
        .orderBy(desc(leads.createdAt))
        .limit(filter.pageSize)
        .offset(offset),
      exec
        .select({ count: sql<number>`count(*)::int` })
        .from(leads)
        .where(whereClause),
    ]);

    const total = countRes[0]?.count ?? 0;
    return { rows, total };
  }

  async claimLead(
    leadId: string,
    claimedBy: string,
    claimExpiresAt: Date,
    executor: DbExecutor,
  ) {
    const [row] = await executor
      .update(leads)
      .set({
        claimedBy,
        claimedAt: new Date(),
        claimExpiresAt,
        status: 'CLAIMED',
        updatedAt: new Date(),
      })
      .where(eq(leads.id, leadId))
      .returning();

    return row ?? null;
  }

  async releaseLead(leadId: string, executor: DbExecutor) {
    const [row] = await executor
      .update(leads)
      .set({
        claimedBy: null,
        claimedAt: null,
        claimExpiresAt: null,
        status: 'NEW',
        updatedAt: new Date(),
      })
      .where(eq(leads.id, leadId))
      .returning();

    return row ?? null;
  }

  async updateLeadStatus(
    leadId: string,
    data: {
      status: LeadStatus;
      dealValue?: number | null | undefined;
      actualCommission?: number | null | undefined;
      lostReason?: LeadLostReason | null | undefined;
      closedReason?: string | null | undefined;
      firstContactedAt?: Date | null | undefined;
      viewingScheduledAt?: Date | null | undefined;
      viewingCompletedAt?: Date | null | undefined;
      closedAt?: Date | null | undefined;
    },
    executor: DbExecutor,
  ) {
    const patch: Record<string, unknown> = {
      status: data.status,
      updatedAt: new Date(),
    };

    if (data.dealValue !== undefined) patch['dealValue'] = data.dealValue ?? null;
    if (data.actualCommission !== undefined) patch['actualCommission'] = data.actualCommission ?? null;
    if (data.lostReason !== undefined) patch['lostReason'] = data.lostReason ?? null;
    if (data.closedReason !== undefined) patch['closedReason'] = data.closedReason ?? null;
    if (data.firstContactedAt !== undefined) patch['firstContactedAt'] = data.firstContactedAt ?? null;
    if (data.viewingScheduledAt !== undefined) patch['viewingScheduledAt'] = data.viewingScheduledAt ?? null;
    if (data.viewingCompletedAt !== undefined) patch['viewingCompletedAt'] = data.viewingCompletedAt ?? null;
    if (data.closedAt !== undefined) patch['closedAt'] = data.closedAt ?? null;

    const [row] = await executor
      .update(leads)
      .set(patch)
      .where(eq(leads.id, leadId))
      .returning();

    return row ?? null;
  }
}
