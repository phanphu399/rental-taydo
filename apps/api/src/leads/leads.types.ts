import type {
  LeadActivityType,
  LeadChannel,
  LeadLostReason,
  LeadSource,
  LeadStatus,
} from '@rental-taydo/shared-types';

export interface PublicLeadCreateInput {
  fullName: string;
  phone: string;
  listingId?: string | undefined;
  message?: string | undefined;
  desiredViewingAt?: string | undefined;
  preferredContactChannel?: LeadChannel | undefined;
  honeypot?: string | undefined;
}

export interface PublicLeadResponseDto {
  code: string;
  createdAt: string;
  message: string;
}

export interface PublicLeadLookupInput {
  code: string;
  phoneLast4: string;
}

export interface PublicLeadLookupResponseDto {
  code: string;
  status: LeadStatus;
  createdAt: string;
  desiredViewingAt: string | null;
  listingTitle: string | null;
  listingSlug: string | null;
}

export interface InternalLeadDto {
  id: string;
  code: string;
  listingId: string;
  listingTitle?: string | null | undefined;
  listingCode?: string | null | undefined;
  propertyId: string;
  unitId?: string | null | undefined;
  customerName: string;
  customerPhoneMasked: string;
  customerPhoneLast4: string;
  preferredContactChannel: LeadChannel;
  message: string | null;
  desiredViewingAt: string | null;
  status: LeadStatus;
  source: LeadSource;
  provinceId: string;
  districtId: string | null;
  claimedBy: string | null;
  claimedByName?: string | null | undefined;
  claimedAt: string | null;
  claimExpiresAt: string | null;
  isClaimExpired?: boolean | undefined;
  firstContactedAt: string | null;
  viewingScheduledAt: string | null;
  viewingCompletedAt: string | null;
  closedAt: string | null;
  closedReason: string | null;
  lostReason: LeadLostReason | null;
  dealValue: number | null;
  expectedCommission: number | null;
  actualCommission: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivityDto {
  id: string;
  leadId: string;
  actorId: string | null;
  actorName?: string | null | undefined;
  actorRole: string | null;
  type: LeadActivityType;
  content: string | null;
  metadata: Record<string, unknown>;
  isSystem: boolean;
  createdAt: string;
}

export interface LeadDetailDto extends InternalLeadDto {
  activities: LeadActivityDto[];
  partnerSummary?: {
    id: string;
    displayName: string;
    type: string;
  } | null | undefined;
  propertySummary?: {
    id: string;
    publicAddress: string;
  } | null | undefined;
}

export interface ContactRevealInput {
  reason: string;
  fields?: Array<'OWNER_PHONE' | 'BROKER_PHONE' | 'EXACT_ADDRESS' | 'COMMISSION'> | undefined;
}

export interface ContactRevealResponseDto {
  leadId: string;
  partnerId: string;
  ownerPhone?: string | undefined;
  brokerPhone?: string | undefined;
  customerPhone?: string | undefined;
  exactAddress?: string | undefined;
  commission?: {
    commissionType?: string | null | undefined;
    commissionValue?: number | null | undefined;
    commissionMinAmount?: number | null | undefined;
    commissionNote?: string | null | undefined;
  } | undefined;
  revealedAt: string;
}

export interface UpdateLeadStatusInput {
  status: LeadStatus;
  dealValue?: number | undefined;
  actualCommission?: number | undefined;
  lostReason?: LeadLostReason | undefined;
  note?: string | undefined;
}

export interface LeadFilterInput {
  status?: LeadStatus | undefined;
  claimedBy?: string | undefined;
  provinceId?: string | undefined;
  districtId?: string | undefined;
  search?: string | undefined;
  page: number;
  pageSize: number;
}
