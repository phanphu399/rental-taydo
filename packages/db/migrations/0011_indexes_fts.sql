-- =====================================================================
-- 0011 — Full-text search & index bổ sung (docs/03 mục 12, 13)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Generated column FTS: simple + unaccent (docs/03 mục 7.1)
-- Trọng số A (title) > B (public_address) > C (description).
-- ---------------------------------------------------------------------
ALTER TABLE listings
ADD COLUMN search_vector tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('simple', immutable_unaccent(coalesce(title, ''))), 'A')
  || setweight(to_tsvector('simple', immutable_unaccent(coalesce(public_address, ''))), 'B')
  || setweight(to_tsvector('simple', immutable_unaccent(coalesce(description, ''))), 'C')
) STORED;

CREATE INDEX idx_listings_search ON listings USING GIN (search_vector);

-- ---------------------------------------------------------------------
-- Index bổ sung theo mục 12.1 chưa tạo ở migration bảng
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_listings_category_feed
  ON listings (property_category, published_at DESC)
  WHERE status = 'PUBLISHED' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_leads_province_status
  ON leads (province_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_property_units_category
  ON property_units (unit_category) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_partners_phone_search
  ON partners (phone_last4) WHERE deleted_at IS NULL;

-- ---------------------------------------------------------------------
-- Hàm hỗ trợ tìm kiếm: chuẩn hóa query người dùng thành tsquery an toàn.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION to_tsquery_vi(raw text)
RETURNS tsquery
AS $$
  SELECT websearch_to_tsquery('simple', immutable_unaccent(coalesce(raw, '')))
$$ LANGUAGE sql IMMUTABLE PARALLEL SAFE;

-- ---------------------------------------------------------------------
-- Hàm kiểm tra toàn vẹn obfuscation (dùng trong job hằng ngày) — docs/03 mục 14.3
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION count_invalid_obfuscation()
RETURNS bigint
AS $$
  SELECT count(*) FROM properties
  WHERE ST_Distance(exact_location, public_location) NOT BETWEEN 100 AND 200
$$ LANGUAGE sql STABLE;
