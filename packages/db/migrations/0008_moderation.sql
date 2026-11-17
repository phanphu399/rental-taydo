-- =====================================================================
-- 0008 — Kiểm duyệt (docs/03 mục 9)
-- Luật 4: người tạo KHÔNG được tự duyệt, kể cả ADMIN — trigger chặn cứng.
-- =====================================================================

CREATE TABLE moderation_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  listing_id uuid NOT NULL REFERENCES listings (id) ON DELETE RESTRICT,
  action moderation_action_enum NOT NULL,
  from_status listings_status_enum,
  to_status listings_status_enum NOT NULL,
  reason_code text,
  note text,
  actor_id uuid REFERENCES users (id) ON DELETE RESTRICT,
  actor_role text,
  is_system boolean NOT NULL DEFAULT false,
  ip inet,
  request_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_moderation_logs_listing ON moderation_logs (listing_id, created_at DESC);
CREATE INDEX idx_moderation_logs_action ON moderation_logs (action, created_at DESC);
CREATE INDEX idx_moderation_logs_actor ON moderation_logs (actor_id, created_at DESC);

ALTER TABLE moderation_logs ADD CONSTRAINT ck_moderation_logs_reject_reason
  CHECK (action <> 'REJECT' OR (reason_code IS NOT NULL AND length(trim(reason_code)) > 0));
ALTER TABLE moderation_logs ADD CONSTRAINT ck_moderation_logs_other_note
  CHECK (
    action NOT IN ('REJECT', 'UNPUBLISH')
    OR reason_code <> 'OTHER'
    OR (note IS NOT NULL AND length(note) >= 20)
  );
ALTER TABLE moderation_logs ADD CONSTRAINT ck_moderation_logs_actor_snapshot
  CHECK (is_system = true OR actor_id IS NOT NULL);

-- ---------------------------------------------------------------------
-- Chặn tự duyệt (Luật 4)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION prevent_self_approval()
RETURNS trigger
AS $$
DECLARE
  creator uuid;
BEGIN
  IF NEW.action = 'APPROVE' AND NEW.actor_id IS NOT NULL THEN
    SELECT created_by INTO creator FROM listings WHERE id = NEW.listing_id;
    IF creator IS NOT NULL AND creator = NEW.actor_id THEN
      RAISE EXCEPTION 'SELF_APPROVAL_FORBIDDEN';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_moderation_logs_self_approval
BEFORE INSERT ON moderation_logs
FOR EACH ROW EXECUTE FUNCTION prevent_self_approval();

-- ---------------------------------------------------------------------
-- Append-only
-- ---------------------------------------------------------------------
CREATE TRIGGER trg_moderation_logs_no_update
BEFORE UPDATE ON moderation_logs
FOR EACH ROW EXECUTE FUNCTION prevent_modification();

CREATE TRIGGER trg_moderation_logs_no_delete
BEFORE DELETE ON moderation_logs
FOR EACH ROW EXECUTE FUNCTION prevent_modification();
