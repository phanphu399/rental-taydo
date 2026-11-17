-- Rollback 0000 — functions & extensions
DROP FUNCTION IF EXISTS strip_house_number(text);
DROP FUNCTION IF EXISTS immutable_unaccent(text);
DROP FUNCTION IF EXISTS prevent_modification();
DROP FUNCTION IF EXISTS set_updated_at();
DROP FUNCTION IF EXISTS uuid_generate_v7();

-- Không drop extension: có thể dùng chung với schema khác (postgis đặc biệt).
-- Muốn drop phải làm thủ công có chủ đích.
