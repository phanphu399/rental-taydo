-- Rollback 0004 — đối tác
DROP TRIGGER IF EXISTS trg_partners_updated_at ON partners;
DROP TABLE IF EXISTS partners;
