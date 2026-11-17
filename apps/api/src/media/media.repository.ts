import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq, isNull } from 'drizzle-orm';
import {
  mediaAssets,
  type Database,
  type MediaAssetRow,
  type NewMediaAssetRow,
} from '@rental-taydo/db';
import type { MediaKind } from '@rental-taydo/shared-types';

import { DB, type DbExecutor } from '../common/database.module.js';
import type { MediaOwnerType } from './media.types.js';

@Injectable()
export class MediaRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  private exec(executor?: DbExecutor): DbExecutor {
    return executor ?? this.db;
  }

  async findById(id: string, executor?: DbExecutor): Promise<MediaAssetRow | null> {
    const rows = await this.exec(executor)
      .select()
      .from(mediaAssets)
      .where(and(eq(mediaAssets.id, id), isNull(mediaAssets.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  async create(data: NewMediaAssetRow, executor?: DbExecutor): Promise<MediaAssetRow> {
    const rows = await this.exec(executor).insert(mediaAssets).values(data).returning();
    const created = rows[0];
    if (created === undefined) {
      throw new Error('Không tạo được media asset');
    }
    return created;
  }

  async update(
    id: string,
    patch: Partial<NewMediaAssetRow>,
    executor?: DbExecutor,
  ): Promise<MediaAssetRow> {
    const rows = await this.exec(executor)
      .update(mediaAssets)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(mediaAssets.id, id), isNull(mediaAssets.deletedAt)))
      .returning();
    const updated = rows[0];
    if (updated === undefined) {
      throw new Error(`Không tìm thấy media asset để cập nhật: ${id}`);
    }
    return updated;
  }

  async countByOwner(
    ownerType: MediaOwnerType,
    ownerId: string,
    kind?: MediaKind | undefined,
  ): Promise<number> {
    const conditions = [
      eq(mediaAssets.ownerType, ownerType),
      eq(mediaAssets.ownerId, ownerId),
      isNull(mediaAssets.deletedAt),
    ];
    if (kind !== undefined) {
      conditions.push(eq(mediaAssets.kind, kind));
    }
    const result = await this.db
      .select({ val: count() })
      .from(mediaAssets)
      .where(and(...conditions));
    return Number(result[0]?.val ?? 0);
  }

  async listByOwner(
    ownerType: MediaOwnerType,
    ownerId: string,
    executor?: DbExecutor,
  ): Promise<MediaAssetRow[]> {
    return this.exec(executor)
      .select()
      .from(mediaAssets)
      .where(
        and(
          eq(mediaAssets.ownerType, ownerType),
          eq(mediaAssets.ownerId, ownerId),
          isNull(mediaAssets.deletedAt),
        ),
      )
      .orderBy(mediaAssets.sortOrder, mediaAssets.createdAt);
  }
}
