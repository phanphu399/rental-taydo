import type {
  CommissionType,
  FurnishedLevel,
  PropertyCategory,
  PropertyStatus,
  UnitCategory,
  UnitStatus,
} from '@rental-taydo/shared-types';

export interface PropertyUnitDto {
  id: string;
  propertyId: string;
  code: string;
  name: string;
  unitCategory: UnitCategory;
  floor: number | null;
  areaM2: number;
  ceilingHeightM: number | null;
  maxOccupants: number;
  standardRentPrice: number | null;
  depositAmount: number | null;
  depositMonths: number | null;
  electricityBillingMode: string;
  electricityPricePerKwh: number | null;
  waterBillingMode: string;
  waterPricePerM3: number | null;
  waterPricePerPerson: number | null;
  internetFee: number;
  parkingFee: number;
  serviceFee: number;
  garbageFee: number;
  furnishedLevel: FurnishedLevel;
  amenities: Record<string, boolean>;
  totalRoomCount: number;
  availableRoomCount: number;
  status: UnitStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyDto {
  id: string;
  code: string;
  partnerId: string;
  partnerName?: string | undefined;
  provinceId: string;
  districtId: string;
  wardId: string;
  propertyCategory: PropertyCategory;
  name: string;
  exactAddress: string;
  publicAddress: string;
  exactLocation: { lat: number; lng: number };
  publicLocation: { lat: number; lng: number };
  publicRadiusM: number;
  landmarkId: string | null;
  totalUnits: number;
  totalFloors: number | null;
  yearBuilt: number | null;
  frontageM: number | null;
  alleyWidthM: number | null;
  commissionType: CommissionType | null;
  commissionValue: number | null;
  commissionMinAmount: number | null;
  descriptionInternal: string | null;
  status: PropertyStatus;
  units?: PropertyUnitDto[] | undefined;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyFilter {
  provinceId?: string | undefined;
  districtId?: string | undefined;
  partnerId?: string | undefined;
  propertyCategory?: PropertyCategory | undefined;
  status?: PropertyStatus | undefined;
  search?: string | undefined;
  page: number;
  pageSize: number;
}

export interface DuplicatePropertyMatch {
  id: string;
  code: string;
  name: string;
  exactAddress: string;
  distanceMeters: number;
  partnerId: string;
  propertyCategory: PropertyCategory;
  confidence: 'STRONG' | 'SUSPECTED';
}
