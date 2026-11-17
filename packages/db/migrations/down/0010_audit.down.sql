-- Rollback 0010 — audit log
DROP TRIGGER IF EXISTS trg_audit_logs_no_delete ON audit_logs;
DROP TRIGGER IF EXISTS trg_audit_logs_no_update ON audit_logs;
DROP TRIGGER IF EXISTS trg_audit_logs_hash ON audit_logs;
DROP FUNCTION IF EXISTS compute_audit_entry_hash();
DROP TABLE IF EXISTS audit_logs;
