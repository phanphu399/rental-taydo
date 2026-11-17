-- Rollback 0007 — media
DROP TRIGGER IF EXISTS trg_media_assets_updated_at ON media_assets;
DROP TABLE IF EXISTS media_assets;
