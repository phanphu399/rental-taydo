-- =====================================================================
-- 0001 — Enums
-- Tên enum: <table>_<column>_enum; giá trị SCREAMING_SNAKE_CASE.
-- Phải khớp chính xác packages/db/src/schema/enums.ts
-- =====================================================================

CREATE TYPE users_status_enum AS ENUM ('ACTIVE', 'SUSPENDED', 'DEACTIVATED');

CREATE TYPE provinces_type_enum AS ENUM ('PROVINCE', 'CITY');
CREATE TYPE provinces_region_enum AS ENUM (
  'MEKONG_DELTA',
  'SOUTHEAST',
  'RED_RIVER_DELTA',
  'CENTRAL',
  'HIGHLANDS',
  'OTHER'
);

CREATE TYPE landmarks_category_enum AS ENUM (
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
  'OTHER'
);

CREATE TYPE partners_type_enum AS ENUM ('OWNER', 'BROKER', 'BOTH');
CREATE TYPE partners_source_enum AS ENUM (
  'FIELD_VISIT',
  'REFERRAL',
  'ZALO',
  'FACEBOOK',
  'WEBSITE',
  'WALK_IN',
  'OTHER'
);

-- Dùng chung cho partners, properties, sale_listing_details (Quyết định D-04)
CREATE TYPE commission_type_enum AS ENUM ('PERCENT_FIRST_MONTH', 'PERCENT_TOTAL', 'FIXED_AMOUNT');

CREATE TYPE properties_category_enum AS ENUM (
  'BOARDING_ROOM',
  'APARTMENT_HOUSE',
  'COMMERCIAL_SPACE',
  'SALE_TRANSFER'
);
CREATE TYPE properties_status_enum AS ENUM ('ACTIVE', 'INACTIVE', 'MERGED', 'ARCHIVED');

CREATE TYPE property_units_category_enum AS ENUM (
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
  'OTHER'
);
CREATE TYPE property_units_electricity_mode_enum AS ENUM (
  'METER',
  'STATE_RATE',
  'INCLUDED',
  'PER_PERSON'
);
CREATE TYPE property_units_water_mode_enum AS ENUM ('METER', 'PER_PERSON', 'INCLUDED');
CREATE TYPE property_units_furnished_enum AS ENUM ('UNFURNISHED', 'BASIC', 'FULL', 'LUXURY');
CREATE TYPE property_units_status_enum AS ENUM ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'INACTIVE');

CREATE TYPE listings_type_enum AS ENUM ('RENT', 'SALE');
CREATE TYPE listings_category_enum AS ENUM (
  'BOARDING_ROOM',
  'APARTMENT_HOUSE',
  'COMMERCIAL_SPACE',
  'SALE_TRANSFER'
);
CREATE TYPE listings_status_enum AS ENUM (
  'DRAFT',
  'PENDING_REVIEW',
  'PUBLISHED',
  'REJECTED',
  'NEEDS_VERIFICATION',
  'PAUSED',
  'RENTED_SOLD',
  'ARCHIVED'
);
CREATE TYPE listings_price_unit_enum AS ENUM ('PER_MONTH', 'PER_MONTH_PER_PERSON', 'TOTAL', 'PER_M2');

CREATE TYPE rental_electricity_mode_enum AS ENUM ('METER', 'STATE_RATE', 'INCLUDED', 'PER_PERSON');
CREATE TYPE rental_water_mode_enum AS ENUM ('METER', 'PER_PERSON', 'INCLUDED');
CREATE TYPE rental_parking_enum AS ENUM ('MOTORBIKE', 'CAR', 'NONE');
CREATE TYPE rental_condition_enum AS ENUM ('NEW', 'GOOD', 'NORMAL', 'NEEDS_RENOVATION');

CREATE TYPE sale_direction_enum AS ENUM ('N', 'S', 'E', 'W', 'NE', 'NW', 'SE', 'SW', 'UNKNOWN');
CREATE TYPE sale_legal_status_enum AS ENUM (
  'SO_HONG',
  'SO_DO',
  'GIAY_TAY',
  'DANG_CHO_SO',
  'HOP_DONG_MUA_BAN',
  'VI_BANG',
  'UNKNOWN'
);
CREATE TYPE sale_planning_enum AS ENUM ('CLEAR', 'PLANNED', 'CHECKING', 'UNKNOWN');
CREATE TYPE sale_handover_enum AS ENUM ('READY', 'RENOVATING', 'BUILT_TO_ORDER');
CREATE TYPE sale_fee_bearer_enum AS ENUM ('BUYER', 'SELLER', 'SPLIT');

CREATE TYPE media_owner_type_enum AS ENUM ('LISTING', 'PROPERTY', 'UNIT', 'PARTNER', 'USER');
CREATE TYPE media_bucket_enum AS ENUM ('PUBLIC', 'PRIVATE');
CREATE TYPE media_kind_enum AS ENUM ('IMAGE', 'VIDEO', 'DOCUMENT');
CREATE TYPE media_role_enum AS ENUM (
  'COVER',
  'GALLERY',
  'VIDEO_REVIEW',
  'LEGAL_DOC',
  'CONTRACT',
  'ID_CARD',
  'FLOOR_PLAN',
  'AVATAR'
);
CREATE TYPE media_status_enum AS ENUM ('UPLOADING', 'PROCESSING', 'READY', 'FAILED');

CREATE TYPE moderation_action_enum AS ENUM (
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
  'REOPEN'
);

CREATE TYPE leads_status_enum AS ENUM (
  'NEW',
  'CLAIMED',
  'CONTACTED',
  'VIEWING_SCHEDULED',
  'VIEWING_DONE',
  'CLOSED_WON',
  'CLOSED_LOST',
  'DUPLICATE',
  'SPAM'
);
CREATE TYPE leads_source_enum AS ENUM (
  'WEBSITE',
  'ZALO',
  'FACEBOOK',
  'PHONE',
  'REFERRAL',
  'WALK_IN',
  'OTHER'
);
CREATE TYPE lead_channel_enum AS ENUM ('PHONE', 'ZALO', 'SMS');
CREATE TYPE lead_lost_reason_enum AS ENUM (
  'NO_RESPONSE',
  'NO_DEMAND',
  'PRICE_TOO_HIGH',
  'LOCATION_UNSUITABLE',
  'RENTED_BY_OTHER',
  'DUPLICATE',
  'SPAM',
  'OTHER'
);
CREATE TYPE lead_activity_type_enum AS ENUM (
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
  'SPAM_MARKED'
);

CREATE TYPE audit_action_enum AS ENUM (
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
  'CONFIG_CHANGED'
);
