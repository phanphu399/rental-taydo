-- =====================================================================
-- 0013 — Gia cố xác thực Phase 2 (docs/03 mục 3.7, 4.4)
--   1. `user_recovery_codes`: 10 mã dự phòng dùng một lần cho TOTP.
--   2. `landmarks.is_active`: cho phép Admin ẩn điểm mốc mà không xóa cứng.
-- =====================================================================

CREATE TABLE user_recovery_codes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  code_hash text NOT NULL UNIQUE,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_recovery_codes_user
  ON user_recovery_codes (user_id) WHERE used_at IS NULL;

ALTER TABLE landmarks
  ADD COLUMN is_active boolean NOT NULL DEFAULT true;

CREATE INDEX idx_landmarks_active
  ON landmarks (province_id, category, is_featured) WHERE is_active;
