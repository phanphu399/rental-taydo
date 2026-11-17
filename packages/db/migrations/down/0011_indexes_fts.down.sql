-- Rollback 0011 — FTS & index bổ sung
DROP FUNCTION IF EXISTS count_invalid_obfuscation();
DROP FUNCTION IF EXISTS to_tsquery_vi(text);

DROP INDEX IF EXISTS idx_partners_phone_search;
DROP INDEX IF EXISTS idx_property_units_category;
DROP INDEX IF EXISTS idx_leads_province_status;
DROP INDEX IF EXISTS idx_listings_category_feed;

ALTER TABLE listings DROP COLUMN IF EXISTS search_vector;
