import type {
  ListingCategory,
  ListingPriceUnit,
  ListingStatus,
  ListingType,
} from '@rental-taydo/shared-types';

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
  rentalDetails?: Record<string, unknown> | null;
  saleDetails?: Record<string, unknown> | null;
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
}
