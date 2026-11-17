-- Rollback 0003 — địa giới & điểm mốc
ALTER TABLE user_province_scopes DROP CONSTRAINT IF EXISTS fk_user_province_scopes_province;

DROP TRIGGER IF EXISTS trg_landmarks_updated_at ON landmarks;
DROP TABLE IF EXISTS landmarks;

DROP TRIGGER IF EXISTS trg_wards_updated_at ON wards;
DROP TABLE IF EXISTS wards;

DROP TRIGGER IF EXISTS trg_districts_updated_at ON districts;
DROP TABLE IF EXISTS districts;

DROP TRIGGER IF EXISTS trg_provinces_updated_at ON provinces;
DROP TABLE IF EXISTS provinces;
