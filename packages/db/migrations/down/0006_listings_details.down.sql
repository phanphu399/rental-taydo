-- Rollback 0006 — tin đăng & chi tiết
DROP TABLE IF EXISTS listing_slug_history;
DROP TABLE IF EXISTS sale_listing_details;
DROP TABLE IF EXISTS rental_listing_details;

DROP TRIGGER IF EXISTS trg_listings_sync_location ON listings;
DROP FUNCTION IF EXISTS sync_listing_public_location();
DROP TRIGGER IF EXISTS trg_listings_updated_at ON listings;
DROP TABLE IF EXISTS listings;
