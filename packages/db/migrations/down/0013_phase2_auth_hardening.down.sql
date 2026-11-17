DROP INDEX IF EXISTS idx_landmarks_active;
ALTER TABLE landmarks DROP COLUMN IF EXISTS is_active;
DROP INDEX IF EXISTS idx_user_recovery_codes_user;
DROP TABLE IF EXISTS user_recovery_codes;
