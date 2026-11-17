-- =====================================================================
-- 0009 — Lead & chăm sóc khách (docs/03 mục 10)
-- =====================================================================

CREATE TABLE leads (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  code varchar(20) NOT NULL,
  listing_id uuid NOT NULL REFERENCES listings (id) ON DELETE RESTRICT,
  property_id uuid NOT NULL REFERENCES properties (id) ON DELETE RESTRICT,
  unit_id uuid REFERENCES property_units (id) ON DELETE RESTRICT,
  customer_name text NOT NULL,
  customer_phone_hash text NOT NULL,
  customer_phone_encrypted text NOT NULL,
  customer_phone_last4 varchar(4) NOT NULL,
  customer_email_encrypted text,
  preferred_contact_channel lead_channel_enum NOT NULL DEFAULT 'PHONE',
  message text,
  desired_viewing_at timestamptz,
  status leads_status_enum NOT NULL DEFAULT 'NEW',
  source leads_source_enum NOT NULL DEFAULT 'WEBSITE',
  province_id uuid NOT NULL REFERENCES provinces (id) ON DELETE RESTRICT,
  district_id uuid REFERENCES districts (id) ON DELETE RESTRICT,
  claimed_by uuid REFERENCES users (id) ON DELETE RESTRICT,
  claimed_at timestamptz,
  claim_expires_at timestamptz,
  first_contacted_at timestamptz,
  viewing_scheduled_at timestamptz,
  viewing_completed_at timestamptz,
  closed_at timestamptz,
  closed_reason text,
  lost_reason lead_lost_reason_enum,
  deal_value bigint,
  expected_commission bigint,
  actual_commission bigint,
  commission_basis jsonb NOT NULL DEFAULT '{}'::jsonb,
  duplicate_of_lead_id uuid,
  utm jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_hash text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE leads
  ADD CONSTRAINT fk_leads_duplicate
  FOREIGN KEY (duplicate_of_lead_id) REFERENCES leads (id) ON DELETE SET NULL;

CREATE UNIQUE INDEX uq_leads_code ON leads (code);
CREATE INDEX idx_leads_queue
  ON leads (province_id, created_at ASC) WHERE status = 'NEW';
CREATE INDEX idx_leads_claimed
  ON leads (claimed_by, claim_expires_at)
  WHERE claimed_by IS NOT NULL AND status IN ('CLAIMED', 'CONTACTED', 'VIEWING_SCHEDULED');
CREATE INDEX idx_leads_listing ON leads (listing_id, created_at DESC);
CREATE INDEX idx_leads_phone_listing
  ON leads (customer_phone_hash, listing_id, created_at DESC);
CREATE INDEX idx_leads_status_closed
  ON leads (status, closed_at DESC) WHERE status IN ('CLOSED_WON', 'CLOSED_LOST');

ALTER TABLE leads ADD CONSTRAINT ck_leads_claim_consistency
  CHECK (
    (status IN ('CLAIMED', 'CONTACTED', 'VIEWING_SCHEDULED')
      AND claimed_by IS NOT NULL AND claimed_at IS NOT NULL AND claim_expires_at IS NOT NULL)
    OR (status NOT IN ('CLAIMED', 'CONTACTED', 'VIEWING_SCHEDULED'))
  );
ALTER TABLE leads ADD CONSTRAINT ck_leads_new_unclaimed
  CHECK (status <> 'NEW' OR claimed_by IS NULL);
ALTER TABLE leads ADD CONSTRAINT ck_leads_closed_at
  CHECK (
    (status IN ('CLOSED_WON', 'CLOSED_LOST') AND closed_at IS NOT NULL)
    OR (status NOT IN ('CLOSED_WON', 'CLOSED_LOST'))
  );
ALTER TABLE leads ADD CONSTRAINT ck_leads_lost_reason
  CHECK (
    (status = 'CLOSED_LOST' AND lost_reason IS NOT NULL)
    OR (status <> 'CLOSED_LOST')
  );
ALTER TABLE leads ADD CONSTRAINT ck_leads_deal_value
  CHECK (deal_value IS NULL OR deal_value >= 0);
ALTER TABLE leads ADD CONSTRAINT ck_leads_phone_last4
  CHECK (customer_phone_last4 ~ '^[0-9]{4}$');
ALTER TABLE leads ADD CONSTRAINT ck_leads_expected_commission
  CHECK (expected_commission IS NULL OR expected_commission >= 0);
ALTER TABLE leads ADD CONSTRAINT ck_leads_actual_commission
  CHECK (actual_commission IS NULL OR actual_commission >= 0);
ALTER TABLE leads ADD CONSTRAINT ck_leads_name_length
  CHECK (length(customer_name) BETWEEN 2 AND 80);

CREATE TRIGGER trg_leads_updated_at
BEFORE UPDATE ON leads
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
CREATE TABLE lead_activities (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  lead_id uuid NOT NULL REFERENCES leads (id) ON DELETE RESTRICT,
  actor_id uuid REFERENCES users (id) ON DELETE RESTRICT,
  actor_role text,
  type lead_activity_type_enum NOT NULL,
  content text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_lead_activities_lead ON lead_activities (lead_id, created_at DESC);
CREATE INDEX idx_lead_activities_actor ON lead_activities (actor_id, created_at DESC);

CREATE TRIGGER trg_lead_activities_no_update
BEFORE UPDATE ON lead_activities
FOR EACH ROW EXECUTE FUNCTION prevent_modification();

CREATE TRIGGER trg_lead_activities_no_delete
BEFORE DELETE ON lead_activities
FOR EACH ROW EXECUTE FUNCTION prevent_modification();

-- ---------------------------------------------------------------------
CREATE TABLE contact_reveals (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  lead_id uuid NOT NULL REFERENCES leads (id) ON DELETE RESTRICT,
  actor_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  partner_id uuid NOT NULL REFERENCES partners (id) ON DELETE RESTRICT,
  fields text[] NOT NULL,
  reason text NOT NULL,
  ip inet,
  user_agent text,
  request_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_contact_reveals_actor_time ON contact_reveals (actor_id, created_at DESC);
CREATE INDEX idx_contact_reveals_lead ON contact_reveals (lead_id, created_at DESC);
CREATE INDEX idx_contact_reveals_partner ON contact_reveals (partner_id, created_at DESC);

ALTER TABLE contact_reveals ADD CONSTRAINT ck_contact_reveals_fields
  CHECK (
    fields <@ ARRAY['OWNER_PHONE', 'BROKER_PHONE', 'EXACT_ADDRESS', 'COMMISSION']::text[]
    AND array_length(fields, 1) >= 1
  );
ALTER TABLE contact_reveals ADD CONSTRAINT ck_contact_reveals_reason
  CHECK (length(reason) >= 10);

CREATE TRIGGER trg_contact_reveals_no_update
BEFORE UPDATE ON contact_reveals
FOR EACH ROW EXECUTE FUNCTION prevent_modification();

CREATE TRIGGER trg_contact_reveals_no_delete
BEFORE DELETE ON contact_reveals
FOR EACH ROW EXECUTE FUNCTION prevent_modification();
