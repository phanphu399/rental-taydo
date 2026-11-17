import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, ilike, isNull, or, type SQL } from 'drizzle-orm';
import {
  partners,
  properties,
  type Database,
  type NewPartnerRow,
  type PartnerRow,
} from '@rental-taydo/db';
import { DB } from '../common/database.module.js';
import type { PartnerFilter } from './partners.types.js';

@Injectable()
export class PartnersRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(data: NewPartnerRow): Promise<PartnerRow> {
    const [inserted] = await this.db.insert(partners).values(data).returning();
    if (!inserted) throw new Error('Không tạo được partner');
    return inserted;
  }

  async findById(id: string): Promise<PartnerRow | null> {
    const [row] = await this.db
      .select()
      .from(partners)
      .where(and(eq(partners.id, id), isNull(partners.deletedAt)));
    return row ?? null;
  }

  async findByPhoneHash(phoneHash: string): Promise<PartnerRow | null> {
    const [row] = await this.db
      .select()
      .from(partners)
      .where(and(eq(partners.phoneHash, phoneHash), isNull(partners.deletedAt)));
    return row ?? null;
  }

  async list(filter: PartnerFilter): Promise<{ rows: PartnerRow[]; total: number }> {
    const conditions: SQL[] = [isNull(partners.deletedAt)];

    if (filter.provinceId) {
      conditions.push(eq(partners.provinceId, filter.provinceId));
    }
    if (filter.type) {
      conditions.push(eq(partners.type, filter.type));
    }
    if (filter.search) {
      conditions.push(
        or(
          ilike(partners.fullName, `%${filter.search}%`),
          ilike(partners.displayName, `%${filter.search}%`),
          ilike(partners.code, `%${filter.search}%`),
          eq(partners.phoneLast4, filter.search),
        )!,
      );
    }

    const whereClause = and(...conditions);
    const offset = (filter.page - 1) * filter.pageSize;

    const [rows, [countResult]] = await Promise.all([
      this.db
        .select()
        .from(partners)
        .where(whereClause)
        .orderBy(desc(partners.createdAt))
        .limit(filter.pageSize)
        .offset(offset),
      this.db.select({ value: count() }).from(partners).where(whereClause),
    ]);

    return {
      rows,
      total: Number(countResult?.value ?? 0),
    };
  }

  async update(id: string, data: Partial<NewPartnerRow>): Promise<PartnerRow | null> {
    const [updated] = await this.db
      .update(partners)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(partners.id, id), isNull(partners.deletedAt)))
      .returning();
    return updated ?? null;
  }

  async softDelete(id: string): Promise<boolean> {
    const [deleted] = await this.db
      .update(partners)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(partners.id, id), isNull(partners.deletedAt)))
      .returning();
    return deleted != null;
  }

  async countProperties(partnerId: string): Promise<number> {
    const [result] = await this.db
      .select({ value: count() })
      .from(properties)
      .where(and(eq(properties.partnerId, partnerId), isNull(properties.deletedAt)));
    return Number(result?.value ?? 0);
  }

  async nextSequence(): Promise<number> {
    const [result] = await this.db.select({ value: count() }).from(partners);
    return Number(result?.value ?? 0) + 1;
  }
}
