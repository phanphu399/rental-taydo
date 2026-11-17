import type { ListingStatus, ModerationAction } from '@rental-taydo/shared-types';

export interface ModerationLogDto {
  id: string;
  listingId: string;
  action: ModerationAction;
  fromStatus: ListingStatus | null;
  toStatus: ListingStatus;
  reasonCode: string | null;
  note: string | null;
  actorId: string | null;
  actorRole: string | null;
  isSystem: boolean;
  createdAt: string;
}
