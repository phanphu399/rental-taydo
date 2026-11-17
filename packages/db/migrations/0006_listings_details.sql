-- =====================================================================
-- 0006 — Tin đăng & chi tiết mở rộng (docs/03 mục 7)
-- `search_vector` (FTS generated column) được thêm ở 0011.
-- =====================================================================

CREATE TABLE listings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  code varchar(24) NOT NULL,
  property_id uuid NOT NULL REFERENCES properties (id) ON DELETE RESTRICT,
  unit_id uuid REFERENCES property_units (id) ON DELETE RESTRICT,
  listing_type listings_type_enum NOT NULL,
  property_category listings_category_enum NOT NULL,
  title text NOT NULL,
  slug text NOT NULL,
  description text NOT NULL,
  price_amount bigint,
  price_unit listings_price_unit_enum NOT NULL DEFAULT 'PER_MONTH',
  deposit_amount bigint,
  price_note text,
  area_m2 numeric(8, 2) NOT NULL,
  bedrooms smallint,
  bathrooms smallint,
  province_id uuid NOT NULL REFERENCES provinces (id) ON DELETE RESTRICT,
  district_id uuid NOT NULL REFERENCES districts (id) ON DELETE RESTRICT,
  ward_id uuid NOT NULL REFERENCES wards (id) ON DELETE RESTRICT,
  public_address text NOT NULL,
  public_location geography(Point, 4326) NOT NULL,
  public_radius_m integer NOT NULL DEFAULT 150,
  status listings_status_enum NOT NULL DEFAULT 'DRAFT',
  is_featured boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  verified_at timestamptz,
  verified_by uuid REFERENCES users (id) ON DELETE RESTRICT,
  expires_at timestamptz,
  needs_verification_since timestamptz,
  rejection_reason_code text,
  rejection_note text,
  archived_reason text,
  seo_title text,
  seo_description text,
  og_image_url text,
  view_count bigint NOT NULL DEFAULT 0,
  lead_count integer NOT NULL DEFAULT 0,
  version integer NOT NULL DEFAULT 1,
  previous_listing_id uuid,
  created_by uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  updated_by uuid REFERENCES users (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

ALTER TABLE listings
  ADD CONSTRAINT fk_listings_previous
  FOREIGN KEY (previous_listing_id) REFERENCES listings (id) ON DELETE SET NULL;

CREATE UNIQUE INDEX uq_listings_code ON listings (code);
CREATE UNIQUE INDEX uq_listings_province_slug
  ON listings (province_id, slug) WHERE deleted_at IS NULL;

-- BR-03: một unit chỉ có một tin RENT đang hiệu lực
CREATE UNIQUE INDEX uq_listings_active_rent_per_unit
  ON listings (unit_id)
  WHERE listing_type = 'RENT'
    AND status IN ('PUBLISHED', 'NEEDS_VERIFICATION')
    AND deleted_at IS NULL;

-- Một property chỉ có một tin SALE cấp property đang hiệu lực
CREATE UNIQUE INDEX uq_listings_active_sale_per_property
  ON listings (property_id)
  WHERE listing_type = 'SALE'
    AND unit_id IS NULL
    AND status IN ('PUBLISHED', 'NEEDS_VERIFICATION')
    AND deleted_at IS NULL;

CREATE INDEX idx_listings_public_feed
  ON listings (province_id, status, published_at DESC)
  WHERE deleted_at IS NULL AND status = 'PUBLISHED';
CREATE INDEX idx_listings_status_expires
  ON listings (status, expires_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_listings_area_status
  ON listings (province_id, district_id, ward_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_listings_type_category
  ON listings (listing_type, property_category, status);
CREATE INDEX idx_listings_price
  ON listings (price_amount) WHERE deleted_at IS NULL AND status = 'PUBLISHED';
CREATE INDEX idx_listings_area_m2
  ON listings (area_m2) WHERE deleted_at IS NULL AND status = 'PUBLISHED';
CREATE INDEX idx_listings_location
  ON listings USING GIST (public_location) WHERE status = 'PUBLISHED';
CREATE INDEX idx_listings_title_trgm
  ON listings USING GIN (title gin_trgm_ops);
CREATE INDEX idx_listings_featured
  ON listings (is_featured, published_at DESC)
  WHERE status = 'PUBLISHED' AND deleted_at IS NULL;

ALTER TABLE listings ADD CONSTRAINT ck_listings_rent_unit
  CHECK (listing_type <> 'RENT' OR unit_id IS NOT NULL);
ALTER TABLE listings ADD CONSTRAINT ck_listings_price
  CHECK (price_amount IS NULL OR price_amount >= 0);
ALTER TABLE listings ADD CONSTRAINT ck_listings_area
  CHECK (area_m2 > 0);
ALTER TABLE listings ADD CONSTRAINT ck_listings_radius
  CHECK (public_radius_m BETWEEN 100 AND 200);
ALTER TABLE listings ADD CONSTRAINT ck_listings_slug_format
  CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 90);
ALTER TABLE listings ADD CONSTRAINT ck_listings_title_length
  CHECK (length(title) BETWEEN 10 AND 200);
ALTER TABLE listings ADD CONSTRAINT ck_listings_description_length
  CHECK (length(description) BETWEEN 50 AND 5000);
ALTER TABLE listings ADD CONSTRAINT ck_listings_published_dates
  CHECK (
    status <> 'PUBLISHED'
    OR (verified_at IS NOT NULL AND expires_at IS NOT NULL AND expires_at > verified_at)
  );
ALTER TABLE listings ADD CONSTRAINT ck_listings_needs_verification_since
  CHECK (
    (status = 'NEEDS_VERIFICATION' AND needs_verification_since IS NOT NULL)
    OR (status <> 'NEEDS_VERIFICATION')
  );
ALTER TABLE listings ADD CONSTRAINT ck_listings_price_null_rule
  CHECK (
    price_amount IS NOT NULL
    OR (property_category = 'COMMERCIAL_SPACE' AND price_note = 'Thương lượng')
  );

CREATE TRIGGER trg_listings_updated_at
BEFORE UPDATE ON listings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
-- Trigger đồng bộ vị trí/địa chỉ công khai từ property (defense in depth).
-- Service vẫn phải set tường minh; trigger là lưới an toàn.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION sync_listing_public_location()
RETURNS trigger
AS $$
BEGIN
  SELECT public_location, public_address, province_id, district_id, ward_id
    INTO NEW.public_location, NEW.public_address, NEW.province_id, NEW.district_id, NEW.ward_id
  FROM properties
  WHERE id = NEW.property_id;

  IF NEW.public_location IS NULL THEN
    RAISE EXCEPTION 'PROPERTY_PUBLIC_LOCATION_MISSING';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_listings_sync_location
BEFORE INSERT OR UPDATE OF property_id ON listings
FOR EACH ROW EXECUTE FUNCTION sync_listing_public_location();

-- ---------------------------------------------------------------------
-- rental_listing_details (1-1 với listing RENT)
-- ---------------------------------------------------------------------
CREATE TABLE rental_listing_details (
  listing_id uuid PRIMARY KEY REFERENCES listings (id) ON DELETE CASCADE,
  electricity_price integer,
  electricity_billing_mode rental_electricity_mode_enum NOT NULL DEFAULT 'METER',
  water_price integer,
  water_billing_mode rental_water_mode_enum NOT NULL DEFAULT 'METER',
  water_price_per_person integer,
  internet_fee integer NOT NULL DEFAULT 0,
  parking_fee integer NOT NULL DEFAULT 0,
  service_fee integer NOT NULL DEFAULT 0,
  garbage_fee integer NOT NULL DEFAULT 0,
  deposit_months numeric(4, 2),
  min_lease_months smallint NOT NULL DEFAULT 6,
  max_occupants smallint NOT NULL DEFAULT 2,
  curfew_time time,
  allow_foreigners boolean NOT NULL DEFAULT false,
  allow_pets boolean NOT NULL DEFAULT false,
  allow_cooking boolean NOT NULL DEFAULT false,
  allow_business_registration boolean NOT NULL DEFAULT false,
  has_private_wc boolean NOT NULL DEFAULT false,
  has_balcony boolean NOT NULL DEFAULT false,
  has_window boolean NOT NULL DEFAULT false,
  has_mezzanine boolean NOT NULL DEFAULT false,
  parking_type rental_parking_enum NOT NULL DEFAULT 'MOTORBIKE',
  room_condition rental_condition_enum NOT NULL DEFAULT 'NORMAL',
  handover_date date,
  amenities jsonb NOT NULL DEFAULT '{}'::jsonb,
  furniture jsonb NOT NULL DEFAULT '{}'::jsonb,
  note text
);

CREATE INDEX idx_rental_details_amenities ON rental_listing_details USING GIN (amenities);
CREATE INDEX idx_rental_details_furniture ON rental_listing_details USING GIN (furniture);

ALTER TABLE rental_listing_details ADD CONSTRAINT ck_rental_details_fees
  CHECK (
    (electricity_price IS NULL OR electricity_price >= 0)
    AND (water_price IS NULL OR water_price >= 0)
    AND (water_price_per_person IS NULL OR water_price_per_person >= 0)
    AND internet_fee >= 0 AND parking_fee >= 0
    AND service_fee >= 0 AND garbage_fee >= 0
  );
ALTER TABLE rental_listing_details ADD CONSTRAINT ck_rental_details_lease
  CHECK (min_lease_months >= 1);
ALTER TABLE rental_listing_details ADD CONSTRAINT ck_rental_details_occupants
  CHECK (max_occupants >= 1);

-- ---------------------------------------------------------------------
-- sale_listing_details (1-1 với listing SALE)
-- ---------------------------------------------------------------------
CREATE TABLE sale_listing_details (
  listing_id uuid PRIMARY KEY REFERENCES listings (id) ON DELETE CASCADE,
  land_area_m2 numeric(10, 2),
  floor_area_m2 numeric(10, 2),
  frontage_m numeric(5, 2),
  alley_width_m numeric(4, 2),
  direction sale_direction_enum NOT NULL DEFAULT 'UNKNOWN',
  legal_status sale_legal_status_enum NOT NULL,
  planning_status sale_planning_enum NOT NULL DEFAULT 'UNKNOWN',
  floors smallint,
  bedrooms smallint,
  bathrooms smallint,
  handover_status sale_handover_enum NOT NULL DEFAULT 'READY',
  commission_type commission_type_enum,
  commission_value numeric(14, 2),
  commission_months numeric(4, 2),
  co_brokerage boolean NOT NULL DEFAULT false,
  transfer_fee_bearer sale_fee_bearer_enum NOT NULL DEFAULT 'BUYER',
  remaining_lease_months integer,
  includes_equipment boolean NOT NULL DEFAULT false,
  includes_inventory boolean NOT NULL DEFAULT false,
  price_per_m2 bigint,
  note text
);

CREATE INDEX idx_sale_details_legal ON sale_listing_details (legal_status);
CREATE INDEX idx_sale_details_direction ON sale_listing_details (direction);
CREATE INDEX idx_sale_details_price_m2 ON sale_listing_details (price_per_m2);

ALTER TABLE sale_listing_details ADD CONSTRAINT ck_sale_details_areas
  CHECK (
    (land_area_m2 IS NULL OR land_area_m2 >= 0)
    AND (floor_area_m2 IS NULL OR floor_area_m2 >= 0)
    AND (frontage_m IS NULL OR frontage_m >= 0)
    AND (alley_width_m IS NULL OR alley_width_m >= 0)
  );
ALTER TABLE sale_listing_details ADD CONSTRAINT ck_sale_details_price_per_m2
  CHECK (price_per_m2 IS NULL OR price_per_m2 >= 0);
ALTER TABLE sale_listing_details ADD CONSTRAINT ck_sale_details_commission
  CHECK (
    commission_value IS NULL
    OR (commission_type IN ('PERCENT_FIRST_MONTH', 'PERCENT_TOTAL')
        AND commission_value >= 0 AND commission_value <= 100)
    OR (commission_type = 'FIXED_AMOUNT'
        AND commission_value >= 0 AND commission_value <= 5000000000)
  );

-- ---------------------------------------------------------------------
-- listing_slug_history — redirect 301 khi slug đổi (BR-21)
-- ---------------------------------------------------------------------
CREATE TABLE listing_slug_history (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  listing_id uuid NOT NULL REFERENCES listings (id) ON DELETE RESTRICT,
  province_id uuid NOT NULL REFERENCES provinces (id) ON DELETE RESTRICT,
  slug text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_listing_slug_history_province_slug
  ON listing_slug_history (province_id, slug);
CREATE INDEX idx_listing_slug_history_listing ON listing_slug_history (listing_id);
