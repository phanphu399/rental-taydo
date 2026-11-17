import { Inject, Injectable } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import {
  moderationLogs,
  type Database,
  type ModerationLogRow,
  type NewModerationLogRow,
} from '@rental-taydo/db';
import { DB, type DbExecutor } from '../common/database.module.js';

@Injectable()
export class ModerationRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async insertLog(executor: DbExecutor, data: NewModerationLogRow): Promise<ModerationLogRow> {
    const [inserted] = await executor.insert(moderationLogs).values(data).returning();
    if (!inserted) throw new Error('Không ghi được moderation log');
    return inserted;
  }

  async getLogsByListingId(listingId: string): Promise<ModerationLogRow[]> {
    return this.db
      .select()
      .from(moderationLogs)
      .where(eq(moderationLogs.listingId, listingId))
      .orderBy(desc(moderationLogs.createdAt));
  }
}
