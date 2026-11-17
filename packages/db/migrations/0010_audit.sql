-- =====================================================================
-- 0010 — Audit log bất biến + chuỗi hash (docs/03 mục 11)
-- =====================================================================

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  actor_id uuid REFERENCES users (id) ON DELETE RESTRICT,
  actor_role text,
  action audit_action_enum NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  target_user_id uuid,
  reason text,
  ip inet,
  user_agent text,
  request_id text,
  before jsonb,
  after jsonb,
  prev_hash char(64),
  entry_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_actor ON audit_logs (actor_id, created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs (action, created_at DESC);
CREATE INDEX idx_audit_logs_resource
  ON audit_logs (resource_type, resource_id, created_at DESC);
CREATE INDEX idx_audit_logs_created ON audit_logs (created_at DESC);
CREATE INDEX idx_audit_logs_request ON audit_logs (request_id);

ALTER TABLE audit_logs ADD CONSTRAINT ck_audit_logs_resource_type
  CHECK (resource_type IN ('LISTING', 'PROPERTY', 'PARTNER', 'LEAD', 'USER', 'MEDIA', 'ROLE', 'CONFIG'));
ALTER TABLE audit_logs ADD CONSTRAINT ck_audit_logs_reason_required
  CHECK (
    action NOT IN ('CONTACT_REVEAL', 'PII_EXPORT', 'AUDIT_EXPORT', 'ROLE_ASSIGNED')
    OR (reason IS NOT NULL AND length(trim(reason)) >= 10)
  );

-- ---------------------------------------------------------------------
-- Chuỗi hash: entry_hash = SHA-256(prev_hash | action | actor | resource | reason | created_at)
-- Serialize insert bằng advisory lock để chuỗi nhất quán.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION compute_audit_entry_hash()
RETURNS trigger
AS $$
DECLARE
  last_hash char(64);
  payload text;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('audit_logs_chain'));

  SELECT entry_hash INTO last_hash
  FROM audit_logs
  ORDER BY created_at DESC, id DESC
  LIMIT 1;

  NEW.prev_hash := COALESCE(last_hash, repeat('0', 64));
  payload := NEW.prev_hash || '|' ||
             NEW.action::text || '|' ||
             COALESCE(NEW.actor_id::text, '') || '|' ||
             NEW.resource_type || '|' ||
             COALESCE(NEW.resource_id::text, '') || '|' ||
             COALESCE(NEW.reason, '') || '|' ||
             NEW.created_at::text;
  NEW.entry_hash := encode(digest(payload, 'sha256'), 'hex');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_logs_hash
BEFORE INSERT ON audit_logs
FOR EACH ROW EXECUTE FUNCTION compute_audit_entry_hash();

CREATE TRIGGER trg_audit_logs_no_update
BEFORE UPDATE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_modification();

CREATE TRIGGER trg_audit_logs_no_delete
BEFORE DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_modification();
