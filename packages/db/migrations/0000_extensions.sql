-- =====================================================================
-- 0000 — Extensions & shared functions
-- Bắt buộc: postgis, pgcrypto, unaccent, pg_trgm, citext (docs/03 mục 1.2)
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS citext;

-- ---------------------------------------------------------------------
-- UUID v7 (time-ordered) — không phụ thuộc extension ngoài.
-- 48 bit đầu = mili-giây Unix; phần còn lại ngẫu nhiên.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION uuid_generate_v7()
RETURNS uuid
AS $$
DECLARE
  unix_ts_ms bytea;
  rand_bytes bytea;
  uuid_bytes bytea;
BEGIN
  unix_ts_ms := substring(int8send((extract(epoch FROM clock_timestamp()) * 1000)::bigint) FROM 3);
  rand_bytes := gen_random_bytes(10);
  uuid_bytes := unix_ts_ms || rand_bytes;

  -- version = 7 (0111)
  uuid_bytes := set_byte(uuid_bytes, 6, (get_byte(uuid_bytes, 6) & 15) | 112);
  -- variant = RFC 4122 (10xx)
  uuid_bytes := set_byte(uuid_bytes, 8, (get_byte(uuid_bytes, 8) & 63) | 128);

  RETURN encode(uuid_bytes, 'hex')::uuid;
END;
$$ LANGUAGE plpgsql VOLATILE;

-- ---------------------------------------------------------------------
-- unaccent() mặc định là STABLE nên không dùng được trong generated column.
-- Wrapper IMMUTABLE chỉ dùng cho search_vector (dữ liệu do hệ thống kiểm soát).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION immutable_unaccent(text)
RETURNS text
AS $$
  SELECT unaccent($1)
$$ LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT;

-- ---------------------------------------------------------------------
-- Trigger cập nhật updated_at
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- Trigger chặn UPDATE/DELETE cho bảng append-only (audit_logs, lead_activities)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION prevent_modification()
RETURNS trigger
AS $$
BEGIN
  RAISE EXCEPTION 'AUDIT_LOG_IMMUTABLE';
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- Helper: sinh public_address bằng cách bỏ số nhà/hẻm khỏi exact_address.
-- Chỉ là lưới an toàn; service vẫn phải tự sinh và kiểm tra.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION strip_house_number(raw_address text)
RETURNS text
AS $$
DECLARE
  cleaned text;
BEGIN
  IF raw_address IS NULL THEN
    RETURN NULL;
  END IF;

  -- Bỏ cụm số nhà đầu chuỗi: "123/45 ", "12A ", "Số 9 ".
  cleaned := regexp_replace(raw_address, '^\s*(số\s+)?[0-9]+[a-zA-Z]?(\s*[/\-]\s*[0-9]+[a-zA-Z]?)*\s*[,.]?\s*', '', 'i');

  IF length(trim(cleaned)) = 0 THEN
    RETURN raw_address;
  END IF;

  RETURN trim(cleaned);
END;
$$ LANGUAGE plpgsql IMMUTABLE;
