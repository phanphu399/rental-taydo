-- =====================================================================
-- 0003 — Địa giới hành chính & điểm mốc (docs/03 mục 4)
-- =====================================================================

CREATE TABLE provinces (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  code varchar(20) NOT NULL UNIQUE,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  type provinces_type_enum NOT NULL,
  region provinces_region_enum NOT NULL,
  boundary geography(MultiPolygon, 4326),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_provinces_boundary ON provinces USING GIST (boundary);
CREATE INDEX idx_provinces_active ON provinces (is_active, sort_order);

CREATE TRIGGER trg_provinces_updated_at
BEFORE UPDATE ON provinces
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
CREATE TABLE districts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  province_id uuid NOT NULL REFERENCES provinces (id) ON DELETE RESTRICT,
  code varchar(20) NOT NULL UNIQUE,
  name text NOT NULL,
  slug text NOT NULL,
  boundary geography(MultiPolygon, 4326),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_districts_province_slug ON districts (province_id, slug);
-- Composite unique để wards tham chiếu (district_id, province_id)
ALTER TABLE districts ADD CONSTRAINT uq_districts_id_province UNIQUE (id, province_id);
CREATE INDEX idx_districts_boundary ON districts USING GIST (boundary);
CREATE INDEX idx_districts_province ON districts (province_id, sort_order);

CREATE TRIGGER trg_districts_updated_at
BEFORE UPDATE ON districts
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
CREATE TABLE wards (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  district_id uuid NOT NULL REFERENCES districts (id) ON DELETE RESTRICT,
  province_id uuid NOT NULL REFERENCES provinces (id) ON DELETE RESTRICT,
  code varchar(20) NOT NULL UNIQUE,
  name text NOT NULL,
  slug text NOT NULL,
  boundary geography(MultiPolygon, 4326),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_wards_district_province
    FOREIGN KEY (district_id, province_id) REFERENCES districts (id, province_id)
);

CREATE UNIQUE INDEX uq_wards_district_slug ON wards (district_id, slug);
CREATE INDEX idx_wards_area ON wards (province_id, district_id, sort_order);
CREATE INDEX idx_wards_boundary ON wards USING GIST (boundary);

CREATE TRIGGER trg_wards_updated_at
BEFORE UPDATE ON wards
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
CREATE TABLE landmarks (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  province_id uuid NOT NULL REFERENCES provinces (id) ON DELETE RESTRICT,
  district_id uuid NOT NULL REFERENCES districts (id) ON DELETE RESTRICT,
  ward_id uuid REFERENCES wards (id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL,
  category landmarks_category_enum NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}',
  location geography(Point, 4326) NOT NULL,
  address text,
  description text,
  is_featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_landmarks_province_slug ON landmarks (province_id, slug);
CREATE INDEX idx_landmarks_location ON landmarks USING GIST (location);
CREATE INDEX idx_landmarks_province_category ON landmarks (province_id, category, is_featured);
CREATE INDEX idx_landmarks_aliases ON landmarks USING GIN (aliases);
CREATE INDEX idx_landmarks_name_trgm ON landmarks USING GIN (name gin_trgm_ops);

CREATE TRIGGER trg_landmarks_updated_at
BEFORE UPDATE ON landmarks
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
-- FK trễ từ 0002: user_province_scopes.province_id → provinces(id)
-- ---------------------------------------------------------------------
ALTER TABLE user_province_scopes
  ADD CONSTRAINT fk_user_province_scopes_province
  FOREIGN KEY (province_id) REFERENCES provinces (id) ON DELETE RESTRICT;
