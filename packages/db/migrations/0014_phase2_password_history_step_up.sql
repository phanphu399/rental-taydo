-- =====================================================================
-- 0014 — Khoá sổ Phase 2: lịch sử mật khẩu & bằng chứng step-up 2FA
--   1. `password_history`: 3 hash Argon2id gần nhất, chặn đặt lại mật khẩu cũ.
--   2. `step_up_proofs`: mỗi `mfaProof` (JWT purpose=step_up) chỉ dùng một lần.
-- =====================================================================

CREATE TABLE password_history (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_password_history_user
  ON password_history (user_id, created_at DESC);

-- ---------------------------------------------------------------------
-- Bằng chứng step-up: lưu `jti` để tiêu thụ nguyên tử (UPDATE ... WHERE used_at IS NULL).
-- Không lưu token; token ký bằng JWT_ACCESS_SECRET, TTL 5 phút.
-- ---------------------------------------------------------------------
CREATE TABLE step_up_proofs (
  jti uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_step_up_proofs_user
  ON step_up_proofs (user_id, created_at DESC);

CREATE INDEX idx_step_up_proofs_expires
  ON step_up_proofs (expires_at);
