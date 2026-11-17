-- =====================================================================
-- 0002 — Tài khoản & phân quyền (docs/03 mục 3)
-- Lưu ý: FK user_province_scopes.province_id được thêm ở 0003 (geo)
-- =====================================================================

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  email citext NOT NULL,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  phone_hash text,
  phone_encrypted text,
  phone_last4 varchar(4),
  avatar_url text,
  status users_status_enum NOT NULL DEFAULT 'ACTIVE',
  two_factor_enabled boolean NOT NULL DEFAULT false,
  two_factor_secret_encrypted text,
  two_factor_confirmed_at timestamptz,
  last_totp_counter bigint,
  token_version integer NOT NULL DEFAULT 1,
  failed_login_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  must_change_password boolean NOT NULL DEFAULT true,
  password_changed_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX uq_users_email_active ON users (email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status ON users (status) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_phone_hash ON users (phone_hash) WHERE phone_hash IS NOT NULL;

ALTER TABLE users ADD CONSTRAINT ck_users_email_format
  CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
ALTER TABLE users ADD CONSTRAINT ck_users_failed_count
  CHECK (failed_login_count >= 0);
ALTER TABLE users ADD CONSTRAINT ck_users_phone_last4
  CHECK (phone_last4 IS NULL OR phone_last4 ~ '^[0-9]{4}$');

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  code varchar(50) NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  is_system boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_roles_updated_at
BEFORE UPDATE ON roles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
CREATE TABLE user_roles (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  role_id uuid NOT NULL REFERENCES roles (id) ON DELETE RESTRICT,
  granted_by uuid REFERENCES users (id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  PRIMARY KEY (user_id, role_id)
);

CREATE INDEX idx_user_roles_role_id ON user_roles (role_id);

-- ---------------------------------------------------------------------
-- FK province_id được thêm trong 0003_geo.sql
CREATE TABLE user_province_scopes (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  province_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, province_id)
);

-- ---------------------------------------------------------------------
CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  ip inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  revoke_reason text
);

CREATE INDEX idx_sessions_user_active
  ON sessions (user_id, last_used_at DESC) WHERE revoked_at IS NULL;
CREATE INDEX idx_sessions_expires ON sessions (expires_at);

ALTER TABLE sessions ADD CONSTRAINT ck_sessions_revoke_reason
  CHECK (revoke_reason IS NULL OR revoke_reason IN ('LOGOUT', 'REUSE_DETECTED', 'ADMIN_REVOKE', 'MAX_SESSIONS'));

-- ---------------------------------------------------------------------
CREATE TABLE refresh_tokens (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  session_id uuid NOT NULL REFERENCES sessions (id) ON DELETE RESTRICT,
  family_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  user_agent text,
  ip inet,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  replaced_by uuid REFERENCES refresh_tokens (id),
  reuse_detected boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_family ON refresh_tokens (family_id);
CREATE INDEX idx_refresh_tokens_session ON refresh_tokens (session_id);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens (expires_at);
