import type { CommissionType, PartnerSource, PartnerType } from '@rental-taydo/shared-types';

export interface PartnerDto {
  id: string;
  code: string;
  type: PartnerType;
  fullName: string;
  displayName: string;
  phone: string; // Masked e.g. "******1234" trừ khi có permission partner:read:full
  phoneLast4: string;
  email: string | null;
  idCardLast4: string | null;
  address: string | null;
  provinceId: string;
  districtId: string | null;
  wardId: string | null;
  commissionType: CommissionType | null;
  commissionValue: number | null;
  commissionMinAmount: number | null;
  commissionNote: string | null;
  bankName: string | null;
  taxCode: string | null;
  source: PartnerSource;
  trustScore: number;
  notes: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerFilter {
  provinceId?: string | undefined;
  type?: PartnerType | undefined;
  search?: string | undefined;
  page: number;
  pageSize: number;
}
