/**
 * Enum dạng const object + union type (không dùng `enum` runtime).
 * Giá trị phải khớp chính xác với PostgreSQL enum trong migration.
 */

export const RoleCode = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  MODERATOR: 'MODERATOR',
  SUPPLY_COLLECTOR: 'SUPPLY_COLLECTOR',
  CONTACT_OPERATOR: 'CONTACT_OPERATOR',
} as const;
export type RoleCode = (typeof RoleCode)[keyof typeof RoleCode];

export const UserStatus = {
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DEACTIVATED: 'DEACTIVATED',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const ListingType = {
  RENT: 'RENT',
  SALE: 'SALE',
} as const;
export type ListingType = (typeof ListingType)[keyof typeof ListingType];

export const ListingStatus = {
  DRAFT: 'DRAFT',
  PENDING_REVIEW: 'PENDING_REVIEW',
  PUBLISHED: 'PUBLISHED',
  REJECTED: 'REJECTED',
  NEEDS_VERIFICATION: 'NEEDS_VERIFICATION',
  PAUSED: 'PAUSED',
  RENTED_SOLD: 'RENTED_SOLD',
  ARCHIVED: 'ARCHIVED',
} as const;
export type ListingStatus = (typeof ListingStatus)[keyof typeof ListingStatus];

export const ListingPriceUnit = {
  PER_MONTH: 'PER_MONTH',
  PER_MONTH_PER_PERSON: 'PER_MONTH_PER_PERSON',
  TOTAL: 'TOTAL',
  PER_M2: 'PER_M2',
} as const;
export type ListingPriceUnit = (typeof ListingPriceUnit)[keyof typeof ListingPriceUnit];

export const PropertyCategory = {
  BOARDING_ROOM: 'BOARDING_ROOM',
  APARTMENT_HOUSE: 'APARTMENT_HOUSE',
  COMMERCIAL_SPACE: 'COMMERCIAL_SPACE',
  SALE_TRANSFER: 'SALE_TRANSFER',
} as const;
export type PropertyCategory = (typeof PropertyCategory)[keyof typeof PropertyCategory];

export const ListingCategory = PropertyCategory;
export type ListingCategory = PropertyCategory;

export const PropertyStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  MERGED: 'MERGED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type PropertyStatus = (typeof PropertyStatus)[keyof typeof PropertyStatus];

export const UnitCategory = {
  SINGLE_ROOM: 'SINGLE_ROOM',
  DORM_BED: 'DORM_BED',
  SLEEPBOX: 'SLEEPBOX',
  SHARED_ROOM: 'SHARED_ROOM',
  STUDIO: 'STUDIO',
  ONE_BEDROOM: 'ONE_BEDROOM',
  TWO_BEDROOM: 'TWO_BEDROOM',
  THREE_BEDROOM: 'THREE_BEDROOM',
  WHOLE_HOUSE: 'WHOLE_HOUSE',
  SHOPHOUSE: 'SHOPHOUSE',
  OFFICE_FLOOR: 'OFFICE_FLOOR',
  KIOSK: 'KIOSK',
  WAREHOUSE: 'WAREHOUSE',
  LAND: 'LAND',
  OTHER: 'OTHER',
} as const;
export type UnitCategory = (typeof UnitCategory)[keyof typeof UnitCategory];

export const UnitStatus = {
  AVAILABLE: 'AVAILABLE',
  OCCUPIED: 'OCCUPIED',
  MAINTENANCE: 'MAINTENANCE',
  INACTIVE: 'INACTIVE',
} as const;
export type UnitStatus = (typeof UnitStatus)[keyof typeof UnitStatus];

export const FurnishedLevel = {
  UNFURNISHED: 'UNFURNISHED',
  BASIC: 'BASIC',
  FULL: 'FULL',
  LUXURY: 'LUXURY',
} as const;
export type FurnishedLevel = (typeof FurnishedLevel)[keyof typeof FurnishedLevel];

export const LeadStatus = {
  NEW: 'NEW',
  CLAIMED: 'CLAIMED',
  CONTACTED: 'CONTACTED',
  VIEWING_SCHEDULED: 'VIEWING_SCHEDULED',
  VIEWING_DONE: 'VIEWING_DONE',
  CLOSED_WON: 'CLOSED_WON',
  CLOSED_LOST: 'CLOSED_LOST',
  DUPLICATE: 'DUPLICATE',
  SPAM: 'SPAM',
} as const;
export type LeadStatus = (typeof LeadStatus)[keyof typeof LeadStatus];

export const LeadActivityType = {
  CREATED: 'CREATED',
  CLAIMED: 'CLAIMED',
  RELEASED: 'RELEASED',
  CONTACTED: 'CONTACTED',
  VIEWING_SCHEDULED: 'VIEWING_SCHEDULED',
  VIEWING_COMPLETED: 'VIEWING_COMPLETED',
  NOTE: 'NOTE',
  STATUS_CHANGED: 'STATUS_CHANGED',
  CLOSED: 'CLOSED',
  REVEALED_CONTACT: 'REVEALED_CONTACT',
  DUPLICATE_MARKED: 'DUPLICATE_MARKED',
  SPAM_MARKED: 'SPAM_MARKED',
} as const;
export type LeadActivityType = (typeof LeadActivityType)[keyof typeof LeadActivityType];

export const LeadSource = {
  WEBSITE: 'WEBSITE',
  ZALO: 'ZALO',
  FACEBOOK: 'FACEBOOK',
  PHONE: 'PHONE',
  REFERRAL: 'REFERRAL',
  WALK_IN: 'WALK_IN',
  OTHER: 'OTHER',
} as const;
export type LeadSource = (typeof LeadSource)[keyof typeof LeadSource];

export const LeadChannel = {
  PHONE: 'PHONE',
  ZALO: 'ZALO',
  SMS: 'SMS',
} as const;
export type LeadChannel = (typeof LeadChannel)[keyof typeof LeadChannel];

export const LeadLostReason = {
  NO_RESPONSE: 'NO_RESPONSE',
  NO_DEMAND: 'NO_DEMAND',
  PRICE_TOO_HIGH: 'PRICE_TOO_HIGH',
  LOCATION_UNSUITABLE: 'LOCATION_UNSUITABLE',
  RENTED_BY_OTHER: 'RENTED_BY_OTHER',
  DUPLICATE: 'DUPLICATE',
  SPAM: 'SPAM',
  OTHER: 'OTHER',
} as const;
export type LeadLostReason = (typeof LeadLostReason)[keyof typeof LeadLostReason];

export const ContactRevealField = {
  OWNER_PHONE: 'OWNER_PHONE',
  BROKER_PHONE: 'BROKER_PHONE',
  EXACT_ADDRESS: 'EXACT_ADDRESS',
  COMMISSION: 'COMMISSION',
} as const;
export type ContactRevealField = (typeof ContactRevealField)[keyof typeof ContactRevealField];

export const MediaStatus = {
  UPLOADING: 'UPLOADING',
  PROCESSING: 'PROCESSING',
  READY: 'READY',
  FAILED: 'FAILED',
} as const;
export type MediaStatus = (typeof MediaStatus)[keyof typeof MediaStatus];

export const MediaRole = {
  COVER: 'COVER',
  GALLERY: 'GALLERY',
  VIDEO_REVIEW: 'VIDEO_REVIEW',
  LEGAL_DOC: 'LEGAL_DOC',
  CONTRACT: 'CONTRACT',
  ID_CARD: 'ID_CARD',
  FLOOR_PLAN: 'FLOOR_PLAN',
  AVATAR: 'AVATAR',
} as const;
export type MediaRole = (typeof MediaRole)[keyof typeof MediaRole];

export const MediaKind = {
  IMAGE: 'IMAGE',
  VIDEO: 'VIDEO',
  DOCUMENT: 'DOCUMENT',
} as const;
export type MediaKind = (typeof MediaKind)[keyof typeof MediaKind];

export const MediaBucket = {
  PUBLIC: 'PUBLIC',
  PRIVATE: 'PRIVATE',
} as const;
export type MediaBucket = (typeof MediaBucket)[keyof typeof MediaBucket];

export const LandmarkCategory = {
  UNIVERSITY: 'UNIVERSITY',
  COLLEGE: 'COLLEGE',
  HIGH_SCHOOL: 'HIGH_SCHOOL',
  MARKET: 'MARKET',
  HOSPITAL: 'HOSPITAL',
  MALL: 'MALL',
  SUPERMARKET: 'SUPERMARKET',
  INDUSTRIAL_ZONE: 'INDUSTRIAL_ZONE',
  OFFICE_PARK: 'OFFICE_PARK',
  BUS_STATION: 'BUS_STATION',
  AIRPORT: 'AIRPORT',
  PARK: 'PARK',
  ADMIN_CENTER: 'ADMIN_CENTER',
  OTHER: 'OTHER',
} as const;
export type LandmarkCategory = (typeof LandmarkCategory)[keyof typeof LandmarkCategory];

export const PartnerType = {
  OWNER: 'OWNER',
  BROKER: 'BROKER',
  BOTH: 'BOTH',
} as const;
export type PartnerType = (typeof PartnerType)[keyof typeof PartnerType];

export const PartnerSource = {
  FIELD_VISIT: 'FIELD_VISIT',
  REFERRAL: 'REFERRAL',
  ZALO: 'ZALO',
  FACEBOOK: 'FACEBOOK',
  WEBSITE: 'WEBSITE',
  WALK_IN: 'WALK_IN',
  OTHER: 'OTHER',
} as const;
export type PartnerSource = (typeof PartnerSource)[keyof typeof PartnerSource];

export const CommissionType = {
  PERCENT_FIRST_MONTH: 'PERCENT_FIRST_MONTH',
  PERCENT_TOTAL: 'PERCENT_TOTAL',
  FIXED_AMOUNT: 'FIXED_AMOUNT',
} as const;
export type CommissionType = (typeof CommissionType)[keyof typeof CommissionType];

export const ModerationAction = {
  SUBMIT: 'SUBMIT',
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
  REQUEST_CHANGES: 'REQUEST_CHANGES',
  UNPUBLISH: 'UNPUBLISH',
  REPUBLISH: 'REPUBLISH',
  AUTO_EXPIRE: 'AUTO_EXPIRE',
  REVERIFY: 'REVERIFY',
  AUTO_ARCHIVE: 'AUTO_ARCHIVE',
  AUTO_SOLD_OUT: 'AUTO_SOLD_OUT',
  ARCHIVE: 'ARCHIVE',
  REOPEN: 'REOPEN',
} as const;
export type ModerationAction = (typeof ModerationAction)[keyof typeof ModerationAction];

export const AuditAction = {
  AUTH_LOGIN: 'AUTH_LOGIN',
  AUTH_LOGIN_FAILED: 'AUTH_LOGIN_FAILED',
  AUTH_LOGOUT: 'AUTH_LOGOUT',
  AUTH_2FA_ENABLED: 'AUTH_2FA_ENABLED',
  AUTH_2FA_DISABLED: 'AUTH_2FA_DISABLED',
  REFRESH_REUSE_DETECTED: 'REFRESH_REUSE_DETECTED',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  USER_SUSPENDED: 'USER_SUSPENDED',
  USER_REACTIVATED: 'USER_REACTIVATED',
  ROLE_ASSIGNED: 'ROLE_ASSIGNED',
  ROLE_REVOKED: 'ROLE_REVOKED',
  PROVINCE_SCOPE_CHANGED: 'PROVINCE_SCOPE_CHANGED',
  PARTNER_CREATED: 'PARTNER_CREATED',
  PARTNER_UPDATED: 'PARTNER_UPDATED',
  PARTNER_DELETED: 'PARTNER_DELETED',
  PROPERTY_CREATED: 'PROPERTY_CREATED',
  PROPERTY_UPDATED: 'PROPERTY_UPDATED',
  PROPERTY_MERGED: 'PROPERTY_MERGED',
  LISTING_CREATED: 'LISTING_CREATED',
  LISTING_UPDATED: 'LISTING_UPDATED',
  LISTING_SUBMITTED: 'LISTING_SUBMITTED',
  LISTING_APPROVED: 'LISTING_APPROVED',
  LISTING_REJECTED: 'LISTING_REJECTED',
  LISTING_ARCHIVED: 'LISTING_ARCHIVED',
  LISTING_REVERIFIED: 'LISTING_REVERIFIED',
  CONTACT_REVEAL: 'CONTACT_REVEAL',
  PRIVATE_DOC_ACCESS: 'PRIVATE_DOC_ACCESS',
  MEDIA_DELETED: 'MEDIA_DELETED',
  LEAD_CLAIMED: 'LEAD_CLAIMED',
  LEAD_RELEASED: 'LEAD_RELEASED',
  LEAD_CLOSED: 'LEAD_CLOSED',
  PII_EXPORT: 'PII_EXPORT',
  AUDIT_EXPORT: 'AUDIT_EXPORT',
  CONFIG_CHANGED: 'CONFIG_CHANGED',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const ErrorCode = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  LISTING_NOT_FOUND: 'LISTING_NOT_FOUND',
  LISTING_INVALID_STATE: 'LISTING_INVALID_STATE',
  SELF_APPROVAL_FORBIDDEN: 'SELF_APPROVAL_FORBIDDEN',
  DUAL_APPROVAL_REQUIRED: 'DUAL_APPROVAL_REQUIRED',
  LEAD_ALREADY_CLAIMED: 'LEAD_ALREADY_CLAIMED',
  CLAIM_EXPIRED: 'CLAIM_EXPIRED',
  CLAIM_NOT_OWNED: 'CLAIM_NOT_OWNED',
  CONTACT_REVEAL_REASON_REQUIRED: 'CONTACT_REVEAL_REASON_REQUIRED',
  CONTACT_REVEAL_FIELD_INVALID: 'CONTACT_REVEAL_FIELD_INVALID',
  CONTACT_REVEAL_RATE_LIMITED: 'CONTACT_REVEAL_RATE_LIMITED',
  DUPLICATE_PROPERTY: 'DUPLICATE_PROPERTY',
  DUPLICATE_PARTNER: 'DUPLICATE_PARTNER',
  COMMISSION_UPDATE_FORBIDDEN: 'COMMISSION_UPDATE_FORBIDDEN',
  PRICE_INVALID: 'PRICE_INVALID',
  PRICE_REQUIRED: 'PRICE_REQUIRED',
  MEDIA_INVALID_TYPE: 'MEDIA_INVALID_TYPE',
  MEDIA_TOO_LARGE: 'MEDIA_TOO_LARGE',
  MEDIA_NOT_READY: 'MEDIA_NOT_READY',
  GEO_OUT_OF_BOUNDS: 'GEO_OUT_OF_BOUNDS',
  DB_UNAVAILABLE: 'DB_UNAVAILABLE',
  REDIS_UNAVAILABLE: 'REDIS_UNAVAILABLE',
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
