-- =====================================================================
-- 0005 — Tài sản gốc & hạng phòng (docs/03 mục 6)
-- =====================================================================

CREATE TABLE properties (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  code varchar(24) NOT NULL,
  partner_id uuid NOT NULL REFERENCES partners (id) ON DELETE RESTRICT,
  province_id uuid NOT NULL REFERENCES provinces (id) ON DELETE RESTRICT,
  district_id uuid NOT NULL REFERENCES districts (id) ON DELETE RESTRICT,
  ward_id uuid NOT NULL REFERENCES wards (id) ON DELETE RESTRICT,
  property_category properties_category_enum NOT NULL,
  name text NOT NULL,
  exact_address text NOT NULL,
  public_address text NOT NULL,
  exact_location geography(Point, 4326) NOT NULL,
  public_location geography(Point, 4326) NOT NULL,
  public_radius_m integer NOT NULL DEFAULT 150,
  landmark_id uuid REFERENCES landmarks (id) ON DELETE SET NULL,
  total_units integer NOT NULL DEFAULT 1,
  total_floors integer,
  year_built integer,
  frontage_m numeric(5, 2),
  alley_width_m numeric(4, 2),
  commission_type commission_type_enum,
  commission_value numeric(14, 2),
  commission_min_amount bigint,
  description_internal text,
  status properties_status_enum NOT NULL DEFAULT 'ACTIVE',
  merged_into_id uuid,
  created_by uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  updated_by uuid REFERENCES users (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

ALTER TABLE properties
  ADD CONSTRAINT fk_properties_merged_into
  FOREIGN KEY (merged_into_id) REFERENCES properties (id) ON DELETE SET NULL;

CREATE UNIQUE INDEX uq_properties_code ON properties (code);
CREATE INDEX idx_properties_exact_location ON properties USING GIST (exact_location);
CREATE INDEX idx_properties_public_location ON properties USING GIST (public_location);
CREATE INDEX idx_properties_partner ON properties (partner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_area
  ON properties (province_id, district_id, ward_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_status ON properties (status) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_landmark
  ON properties (landmark_id) WHERE landmark_id IS NOT NULL;
CREATE INDEX idx_properties_name_trgm ON properties USING GIN (name gin_trgm_ops);

ALTER TABLE properties ADD CONSTRAINT ck_properties_radius
  CHECK (public_radius_m BETWEEN 100 AND 200);
ALTER TABLE properties ADD CONSTRAINT ck_properties_total_units
  CHECK (total_units >= 0);
ALTER TABLE properties ADD CONSTRAINT ck_properties_year
  CHECK (year_built IS NULL OR year_built BETWEEN 1900 AND 2100);
ALTER TABLE properties ADD CONSTRAINT ck_properties_frontage
  CHECK (frontage_m IS NULL OR frontage_m > 0);
ALTER TABLE properties ADD CONSTRAINT ck_properties_alley
  CHECK (alley_width_m IS NULL OR alley_width_m > 0);
ALTER TABLE properties ADD CONSTRAINT ck_properties_merge
  CHECK (
    (status = 'MERGED' AND merged_into_id IS NOT NULL AND merged_into_id <> id)
    OR (status <> 'MERGED' AND merged_into_id IS NULL)
  );
ALTER TABLE properties ADD CONSTRAINT ck_properties_commission_value
  CHECK (
    commission_value IS NULL
    OR (commission_type IN ('PERCENT_FIRST_MONTH', 'PERCENT_TOTAL')
        AND commission_value >= 0 AND commission_value <= 100)
    OR (commission_type = 'FIXED_AMOUNT'
        AND commission_value >= 0 AND commission_value <= 5000000000)
  );
ALTER TABLE properties ADD CONSTRAINT ck_properties_commission_type_pair
  CHECK (
    (commission_type IS NULL AND commission_value IS NULL)
    OR (commission_type IS NOT NULL AND commission_value IS NOT NULL)
  );
ALTER TABLE properties ADD CONSTRAINT ck_properties_commission_min
  CHECK (commission_min_amount IS NULL OR commission_min_amount >= 0);
ALTER TABLE properties ADD CONSTRAINT ck_properties_public_address_not_house_number
  CHECK (length(trim(public_address)) > 0);

CREATE TRIGGER trg_properties_updated_at
BEFORE UPDATE ON properties
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
CREATE TABLE property_units (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  property_id uuid NOT NULL REFERENCES properties (id) ON DELETE RESTRICT,
  code varchar(20) NOT NULL,
  name text NOT NULL,
  unit_category property_units_category_enum NOT NULL,
  floor integer,
  area_m2 numeric(8, 2) NOT NULL,
  ceiling_height_m numeric(4, 2),
  max_occupants smallint NOT NULL DEFAULT 2,
  standard_rent_price bigint,
  deposit_amount bigint,
  deposit_months numeric(4, 2),
  electricity_price_per_kwh integer,
  electricity_billing_mode property_units_electricity_mode_enum NOT NULL DEFAULT 'METER',
  water_price_per_m3 integer,
  water_billing_mode property_units_water_mode_enum NOT NULL DEFAULT 'METER',
  water_price_per_person integer,
  internet_fee integer NOT NULL DEFAULT 0,
  parking_fee integer NOT NULL DEFAULT 0,
  service_fee integer NOT NULL DEFAULT 0,
  garbage_fee integer NOT NULL DEFAULT 0,
  furnished_level property_units_furnished_enum NOT NULL DEFAULT 'UNFURNISHED',
  amenities jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_room_count integer NOT NULL DEFAULT 1,
  available_room_count integer NOT NULL DEFAULT 1,
  status property_units_status_enum NOT NULL DEFAULT 'AVAILABLE',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX uq_property_units_code
  ON property_units (property_id, code) WHERE deleted_at IS NULL;
CREATE INDEX idx_property_units_property
  ON property_units (property_id, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX idx_property_units_status ON property_units (property_id, status);
CREATE INDEX idx_property_units_price
  ON property_units (standard_rent_price) WHERE standard_rent_price IS NOT NULL;
CREATE INDEX idx_property_units_amenities ON property_units USING GIN (amenities);

ALTER TABLE property_units ADD CONSTRAINT ck_property_units_area
  CHECK (area_m2 > 0);
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_occupants
  CHECK (max_occupants >= 1);
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_availability
  CHECK (
    total_room_count >= 0
    AND available_room_count >= 0
    AND available_room_count <= total_room_count
  );
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_prices
  CHECK (
    (standard_rent_price IS NULL OR standard_rent_price >= 0)
    AND (deposit_amount IS NULL OR deposit_amount >= 0)
    AND (electricity_price_per_kwh IS NULL OR electricity_price_per_kwh >= 0)
    AND (water_price_per_m3 IS NULL OR water_price_per_m3 >= 0)
    AND (water_price_per_person IS NULL OR water_price_per_person >= 0)
    AND internet_fee >= 0 AND parking_fee >= 0
    AND service_fee >= 0 AND garbage_fee >= 0
  );
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_electricity_mode
  CHECK (
    (electricity_billing_mode = 'METER' AND electricity_price_per_kwh IS NOT NULL)
    OR (electricity_billing_mode <> 'METER')
  );
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_water_mode
  CHECK (
    (water_billing_mode = 'METER' AND water_price_per_m3 IS NOT NULL)
    OR (water_billing_mode = 'PER_PERSON' AND water_price_per_person IS NOT NULL)
    OR (water_billing_mode = 'INCLUDED')
  );

CREATE TRIGGER trg_property_units_updated_at
BEFORE UPDATE ON property_units
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
