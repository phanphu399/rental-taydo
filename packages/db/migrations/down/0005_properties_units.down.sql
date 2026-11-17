-- Rollback 0005 — tài sản & hạng phòng
DROP TRIGGER IF EXISTS trg_property_units_updated_at ON property_units;
DROP TABLE IF EXISTS property_units;

DROP TRIGGER IF EXISTS trg_properties_updated_at ON properties;
DROP TABLE IF EXISTS properties;
