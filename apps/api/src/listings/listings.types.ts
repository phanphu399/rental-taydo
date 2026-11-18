import type {
  ListingCategory,
  ListingPriceUnit,
  ListingStatus,
  ListingType,
} from '@rental-taydo/shared-types';

/**
 * Chi tiết cho thuê được phép công khai.
 * Allow-list tuyệt đối: không `note`, không `listingId`, không trường nội bộ nào khác.
 */
export interface PublicRentalDetailsDto {
  electricityPrice: number | null;
  electricityBillingMode: string;
  waterPrice: number | null;
  waterBillingMode: string;
  waterPricePerPerson: number | null;
  internetFee: number;
  parkingFee: number;
  serviceFee: number;
  garbageFee: number;
  depositMonths: number | null;
  minLeaseMonths: number;
  maxOccupants: number;
  curfewTime: string | null;
  allowForeigners: boolean;
  allowPets: boolean;
  allowCooking: boolean;
  allowBusinessRegistration: boolean;
  hasPrivateWc: boolean;
  hasBalcony: boolean;
  hasWindow: boolean;
  hasMezzanine: boolean;
  parkingType: string;
  roomCondition: string;
  amenities: Record<string, boolean>;
  furniture: Record<string, boolean>;
}

/**
 * Chi tiết mua bán được phép công khai.
 * Tuyệt đối không trả `commissionType`/`commissionValue`/`commissionMonths`/`note`.
 */
export interface PublicSaleDetailsDto {
  landAreaM2: number | null;
  floorAreaM2: number | null;
  frontageM: number | null;
  alleyWidthM: number | null;
  direction: string;
  legalStatus: string;
  planningStatus: string;
  floors: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  handoverStatus: string;
  coBrokerage: boolean;
  transferFeeBearer: string;
  remainingLeaseMonths: number | null;
  includesEquipment: boolean;
  includesInventory: boolean;
  pricePerM2: number | null;
}

export interface PublicListingDto {
  id: string;
  code: string;
  title: string;
  slug: string;
  description: string;
  listingType: ListingType;
  propertyCategory: ListingCategory;
  priceAmount: number | null;
  priceUnit: ListingPriceUnit;
  depositAmount: number | null;
  priceNote: string | null;
  areaM2: number;
  bedrooms: number | null;
  bathrooms: number | null;
  publicAddress: string;
  publicLocation: { lat: number; lng: number };
  publicRadiusM: number;
  province: { id: string; code: string; name: string; slug: string };
  district: { id: string; code: string; name: string; slug: string };
  ward: { id: string; code: string; name: string; slug: string } | null;
  landmark: { id: string; name: string; slug: string; distanceM: number | null } | null;
  rentalDetails?: PublicRentalDetailsDto | null;
  saleDetails?: PublicSaleDetailsDto | null;
  units?: Array<{
    id: string;
    code: string;
    name: string;
    areaM2: number;
    standardRentPrice: number | null;
    availableRoomCount: number;
    furnishedLevel: string;
    amenities: Record<string, boolean>;
  }>;
  mediaAssets?: Array<{
    id: string;
    url: string;
    thumbUrl: string | null;
    role: string;
    mimeType: string;
    sortOrder: number;
  }> | null;
  coverImageUrl?: string | null;
  isFeatured: boolean;
  publishedAt: string | null;
  verifiedAt: string | null;
  expiresAt: string | null;
  viewCount: number;
}

export interface InternalListingDto extends PublicListingDto {
  status: ListingStatus;
  propertyId: string;
  unitId: string | null;
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
  archivedReason: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  createdByUserId?: string | null;
}
