import { pgEnum } from 'drizzle-orm/pg-core';

export const usersStatusEnum = pgEnum('users_status_enum', ['ACTIVE', 'SUSPENDED', 'DEACTIVATED']);

export const provincesTypeEnum = pgEnum('provinces_type_enum', ['PROVINCE', 'CITY']);
export const provincesRegionEnum = pgEnum('provinces_region_enum', [
  'MEKONG_DELTA',
  'SOUTHEAST',
  'RED_RIVER_DELTA',
  'CENTRAL',
  'HIGHLANDS',
  'OTHER',
]);

export const landmarksCategoryEnum = pgEnum('landmarks_category_enum', [
  'UNIVERSITY',
  'COLLEGE',
  'HIGH_SCHOOL',
  'MARKET',
  'HOSPITAL',
  'MALL',
  'SUPERMARKET',
  'INDUSTRIAL_ZONE',
  'OFFICE_PARK',
  'BUS_STATION',
  'AIRPORT',
  'PARK',
  'ADMIN_CENTER',
  'OTHER',
]);

export const partnersTypeEnum = pgEnum('partners_type_enum', ['OWNER', 'BROKER', 'BOTH']);
export const partnersSourceEnum = pgEnum('partners_source_enum', [
  'FIELD_VISIT',
  'REFERRAL',
  'ZALO',
  'FACEBOOK',
  'WEBSITE',
  'WALK_IN',
  'OTHER',
]);

/** Dùng chung cho partners, properties, sale_listing_details. */
export const commissionTypeEnum = pgEnum('commission_type_enum', [
  'PERCENT_FIRST_MONTH',
  'PERCENT_TOTAL',
  'FIXED_AMOUNT',
]);

export const propertiesCategoryEnum = pgEnum('properties_category_enum', [
  'BOARDING_ROOM',
  'APARTMENT_HOUSE',
  'COMMERCIAL_SPACE',
  'SALE_TRANSFER',
]);
export const propertiesStatusEnum = pgEnum('properties_status_enum', [
  'ACTIVE',
  'INACTIVE',
  'MERGED',
  'ARCHIVED',
]);

export const propertyUnitsCategoryEnum = pgEnum('property_units_category_enum', [
  'SINGLE_ROOM',
  'DORM_BED',
  'SLEEPBOX',
  'SHARED_ROOM',
  'STUDIO',
  'ONE_BEDROOM',
  'TWO_BEDROOM',
  'THREE_BEDROOM',
  'WHOLE_HOUSE',
  'SHOPHOUSE',
  'OFFICE_FLOOR',
  'KIOSK',
  'WAREHOUSE',
  'LAND',
  'OTHER',
]);
export const propertyUnitsElectricityModeEnum = pgEnum('property_units_electricity_mode_enum', [
  'METER',
  'STATE_RATE',
  'INCLUDED',
  'PER_PERSON',
]);
export const propertyUnitsWaterModeEnum = pgEnum('property_units_water_mode_enum', [
  'METER',
  'PER_PERSON',
  'INCLUDED',
]);
export const propertyUnitsFurnishedEnum = pgEnum('property_units_furnished_enum', [
  'UNFURNISHED',
  'BASIC',
  'FULL',
  'LUXURY',
]);
export const propertyUnitsStatusEnum = pgEnum('property_units_status_enum', [
  'AVAILABLE',
  'OCCUPIED',
  'MAINTENANCE',
  'INACTIVE',
]);

export const listingsTypeEnum = pgEnum('listings_type_enum', ['RENT', 'SALE']);
export const listingsCategoryEnum = pgEnum('listings_category_enum', [
  'BOARDING_ROOM',
  'APARTMENT_HOUSE',
  'COMMERCIAL_SPACE',
  'SALE_TRANSFER',
]);
export const listingsStatusEnum = pgEnum('listings_status_enum', [
  'DRAFT',
  'PENDING_REVIEW',
  'PUBLISHED',
  'REJECTED',
  'NEEDS_VERIFICATION',
  'PAUSED',
  'RENTED_SOLD',
  'ARCHIVED',
]);
export const listingsPriceUnitEnum = pgEnum('listings_price_unit_enum', [
  'PER_MONTH',
  'PER_MONTH_PER_PERSON',
  'TOTAL',
  'PER_M2',
]);

export const rentalElectricityModeEnum = pgEnum('rental_electricity_mode_enum', [
  'METER',
  'STATE_RATE',
  'INCLUDED',
  'PER_PERSON',
]);
export const rentalWaterModeEnum = pgEnum('rental_water_mode_enum', [
  'METER',
  'PER_PERSON',
  'INCLUDED',
]);
export const rentalParkingEnum = pgEnum('rental_parking_enum', ['MOTORBIKE', 'CAR', 'NONE']);
export const rentalConditionEnum = pgEnum('rental_condition_enum', [
  'NEW',
  'GOOD',
  'NORMAL',
  'NEEDS_RENOVATION',
]);

export const saleDirectionEnum = pgEnum('sale_direction_enum', [
  'N',
  'S',
  'E',
  'W',
  'NE',
  'NW',
  'SE',
  'SW',
  'UNKNOWN',
]);
export const saleLegalStatusEnum = pgEnum('sale_legal_status_enum', [
  'SO_HONG',
  'SO_DO',
  'GIAY_TAY',
  'DANG_CHO_SO',
  'HOP_DONG_MUA_BAN',
  'VI_BANG',
  'UNKNOWN',
]);
export const salePlanningEnum = pgEnum('sale_planning_enum', [
  'CLEAR',
  'PLANNED',
  'CHECKING',
  'UNKNOWN',
]);
export const saleHandoverEnum = pgEnum('sale_handover_enum', [
  'READY',
  'RENOVATING',
  'BUILT_TO_ORDER',
]);
export const saleFeeBearerEnum = pgEnum('sale_fee_bearer_enum', ['BUYER', 'SELLER', 'SPLIT']);

export const mediaOwnerTypeEnum = pgEnum('media_owner_type_enum', [
  'LISTING',
  'PROPERTY',
  'UNIT',
  'PARTNER',
  'USER',
]);
export const mediaBucketEnum = pgEnum('media_bucket_enum', ['PUBLIC', 'PRIVATE']);
export const mediaKindEnum = pgEnum('media_kind_enum', ['IMAGE', 'VIDEO', 'DOCUMENT']);
export const mediaRoleEnum = pgEnum('media_role_enum', [
  'COVER',
  'GALLERY',
  'VIDEO_REVIEW',
  'LEGAL_DOC',
  'CONTRACT',
  'ID_CARD',
  'FLOOR_PLAN',
  'AVATAR',
]);
export const mediaStatusEnum = pgEnum('media_status_enum', [
  'UPLOADING',
  'PROCESSING',
  'READY',
  'FAILED',
]);

export const moderationActionEnum = pgEnum('moderation_action_enum', [
  'SUBMIT',
  'APPROVE',
  'REJECT',
  'REQUEST_CHANGES',
  'UNPUBLISH',
  'REPUBLISH',
  'AUTO_EXPIRE',
  'REVERIFY',
  'AUTO_ARCHIVE',
  'AUTO_SOLD_OUT',
  'ARCHIVE',
  'REOPEN',
]);

export const leadsStatusEnum = pgEnum('leads_status_enum', [
  'NEW',
  'CLAIMED',
  'CONTACTED',
  'VIEWING_SCHEDULED',
  'VIEWING_DONE',
  'CLOSED_WON',
  'CLOSED_LOST',
  'DUPLICATE',
  'SPAM',
]);
export const leadsSourceEnum = pgEnum('leads_source_enum', [
  'WEBSITE',
  'ZALO',
  'FACEBOOK',
  'PHONE',
  'REFERRAL',
  'WALK_IN',
  'OTHER',
]);
export const leadChannelEnum = pgEnum('lead_channel_enum', ['PHONE', 'ZALO', 'SMS']);
export const leadLostReasonEnum = pgEnum('lead_lost_reason_enum', [
  'NO_RESPONSE',
  'NO_DEMAND',
  'PRICE_TOO_HIGH',
  'LOCATION_UNSUITABLE',
  'RENTED_BY_OTHER',
  'DUPLICATE',
  'SPAM',
  'OTHER',
]);
export const leadActivityTypeEnum = pgEnum('lead_activity_type_enum', [
  'CREATED',
  'CLAIMED',
  'RELEASED',
  'CONTACTED',
  'VIEWING_SCHEDULED',
  'VIEWING_COMPLETED',
  'NOTE',
  'STATUS_CHANGED',
  'CLOSED',
  'REVEALED_CONTACT',
  'DUPLICATE_MARKED',
  'SPAM_MARKED',
]);

export const auditActionEnum = pgEnum('audit_action_enum', [
  'AUTH_LOGIN',
  'AUTH_LOGIN_FAILED',
  'AUTH_LOGOUT',
  'AUTH_2FA_ENABLED',
  'AUTH_2FA_DISABLED',
  'REFRESH_REUSE_DETECTED',
  'PASSWORD_CHANGED',
  'USER_CREATED',
  'USER_UPDATED',
  'USER_SUSPENDED',
  'USER_REACTIVATED',
  'ROLE_ASSIGNED',
  'ROLE_REVOKED',
  'PROVINCE_SCOPE_CHANGED',
  'PARTNER_CREATED',
  'PARTNER_UPDATED',
  'PARTNER_DELETED',
  'PROPERTY_CREATED',
  'PROPERTY_UPDATED',
  'PROPERTY_MERGED',
  'LISTING_CREATED',
  'LISTING_UPDATED',
  'LISTING_SUBMITTED',
  'LISTING_APPROVED',
  'LISTING_REJECTED',
  'LISTING_ARCHIVED',
  'LISTING_REVERIFIED',
  'CONTACT_REVEAL',
  'PRIVATE_DOC_ACCESS',
  'MEDIA_DELETED',
  'LEAD_CLAIMED',
  'LEAD_RELEASED',
  'LEAD_CLOSED',
  'PII_EXPORT',
  'AUDIT_EXPORT',
  'CONFIG_CHANGED',
]);
