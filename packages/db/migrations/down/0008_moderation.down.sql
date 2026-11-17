-- Rollback 0008 — kiểm duyệt
DROP TRIGGER IF EXISTS trg_moderation_logs_no_delete ON moderation_logs;
DROP TRIGGER IF EXISTS trg_moderation_logs_no_update ON moderation_logs;
DROP TRIGGER IF EXISTS trg_moderation_logs_self_approval ON moderation_logs;
DROP FUNCTION IF EXISTS prevent_self_approval();
DROP TABLE IF EXISTS moderation_logs;
