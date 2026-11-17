-- Rollback 0001 — enums
DROP TYPE IF EXISTS audit_action_enum;
DROP TYPE IF EXISTS lead_activity_type_enum;
DROP TYPE IF EXISTS lead_lost_reason_enum;
DROP TYPE IF EXISTS lead_channel_enum;
DROP TYPE IF EXISTS leads_source_enum;
DROP TYPE IF EXISTS leads_status_enum;

DROP TYPE IF EXISTS moderation_action_enum;

DROP TYPE IF EXISTS media_status_enum;
DROP TYPE IF EXISTS media_role_enum;
DROP TYPE IF EXISTS media_kind_enum;
DROP TYPE IF EXISTS media_bucket_enum;
DROP TYPE IF EXISTS media_owner_type_enum;

DROP TYPE IF EXISTS sale_fee_bearer_enum;
DROP TYPE IF EXISTS sale_handover_enum;
DROP TYPE IF EXISTS sale_planning_enum;
DROP TYPE IF EXISTS sale_legal_status_enum;
DROP TYPE IF EXISTS sale_direction_enum;

DROP TYPE IF EXISTS rental_condition_enum;
DROP TYPE IF EXISTS rental_parking_enum;
DROP TYPE IF EXISTS rental_water_mode_enum;
DROP TYPE IF EXISTS rental_electricity_mode_enum;

DROP TYPE IF EXISTS listings_price_unit_enum;
DROP TYPE IF EXISTS listings_status_enum;
DROP TYPE IF EXISTS listings_category_enum;
DROP TYPE IF EXISTS listings_type_enum;

DROP TYPE IF EXISTS property_units_status_enum;
DROP TYPE IF EXISTS property_units_furnished_enum;
DROP TYPE IF EXISTS property_units_water_mode_enum;
DROP TYPE IF EXISTS property_units_electricity_mode_enum;
DROP TYPE IF EXISTS property_units_category_enum;

DROP TYPE IF EXISTS properties_status_enum;
DROP TYPE IF EXISTS properties_category_enum;

DROP TYPE IF EXISTS commission_type_enum;

DROP TYPE IF EXISTS partners_source_enum;
DROP TYPE IF EXISTS partners_type_enum;

DROP TYPE IF EXISTS landmarks_category_enum;
DROP TYPE IF EXISTS provinces_region_enum;
DROP TYPE IF EXISTS provinces_type_enum;

DROP TYPE IF EXISTS users_status_enum;
