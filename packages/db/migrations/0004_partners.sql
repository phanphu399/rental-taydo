-- =====================================================================
-- 0004 — Đối tác: chủ nhà & môi giới liên kết (docs/03 mục 5)
-- Mọi trường liên hệ đều băm (HMAC) hoặc mã hóa (AES-256-GCM).
-- =====================================================================

CREATE TABLE partners (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  code varchar(24) NOT NULL,
  type partners_type_enum NOT NULL,
  full_name text NOT NULL,
  display_name text NOT NULL,
  phone_hash text NOT NULL,
  phone_encrypted text NOT NULL,
  phone_last4 varchar(4) NOT NULL,
  email_hash text,
  email_encrypted text,
  id_card_hash text,
  id_card_encrypted text,
  id_card_last4 varchar(4),
  address text,
  province_id uuid NOT NULL REFERENCES provinces (id) ON DELETE RESTRICT,
  district_id uuid REFERENCES districts (id) ON DELETE RESTRICT,
  ward_id uuid REFERENCES wards (id) ON DELETE RESTRICT,
  commission_type commission_type_enum,
  commission_value numeric(14, 2),
  commission_min_amount bigint,
  commission_note text,
  bank_name text,
  bank_account_encrypted text,
  tax_code varchar(20),
  source partners_source_enum NOT NULL DEFAULT 'FIELD_VISIT',
  trust_score smallint NOT NULL DEFAULT 50,
  notes text,
  created_by uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  updated_by uuid REFERENCES users (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX uq_partners_code ON partners (code);
CREATE UNIQUE INDEX uq_partners_phone_hash_active
  ON partners (phone_hash) WHERE deleted_at IS NULL;
CREATE INDEX idx_partners_province
  ON partners (province_id, type) WHERE deleted_at IS NULL;
CREATE INDEX idx_partners_created_by ON partners (created_by);
CREATE INDEX idx_partners_id_card_hash
  ON partners (id_card_hash)
  WHERE id_card_hash IS NOT NULL AND deleted_at IS NULL;

ALTER TABLE partners ADD CONSTRAINT ck_partners_commission_value
  CHECK (
    commission_value IS NULL
    OR (commission_type IN ('PERCENT_FIRST_MONTH', 'PERCENT_TOTAL')
        AND commission_value >= 0 AND commission_value <= 100)
    OR (commission_type = 'FIXED_AMOUNT'
        AND commission_value >= 0 AND commission_value <= 5000000000)
  );
ALTER TABLE partners ADD CONSTRAINT ck_partners_commission_type_pair
  CHECK (
    (commission_type IS NULL AND commission_value IS NULL)
    OR (commission_type IS NOT NULL AND commission_value IS NOT NULL)
  );
ALTER TABLE partners ADD CONSTRAINT ck_partners_commission_min
  CHECK (commission_min_amount IS NULL OR commission_min_amount >= 0);
ALTER TABLE partners ADD CONSTRAINT ck_partners_trust_score
  CHECK (trust_score BETWEEN 0 AND 100);
ALTER TABLE partners ADD CONSTRAINT ck_partners_phone_last4
  CHECK (phone_last4 ~ '^[0-9]{4}$');
ALTER TABLE partners ADD CONSTRAINT ck_partners_full_name_length
  CHECK (length(full_name) BETWEEN 2 AND 120);

CREATE TRIGGER trg_partners_updated_at
BEFORE UPDATE ON partners
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
