-- =====================================================================
-- 0007 — Media (docs/03 mục 8)
-- Bất biến: storage_key không bao giờ trả ra API; giấy tờ pháp lý PRIVATE.
-- =====================================================================

CREATE TABLE media_assets (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v7(),
  owner_type media_owner_type_enum NOT NULL,
  owner_id uuid NOT NULL,
  bucket media_bucket_enum NOT NULL,
  is_private boolean NOT NULL DEFAULT false,
  storage_key text NOT NULL,
  cdn_url text,
  kind media_kind_enum NOT NULL,
  role media_role_enum NOT NULL,
  mime_type varchar(100) NOT NULL,
  size_bytes bigint NOT NULL,
  width integer,
  height integer,
  duration_sec numeric(6, 2),
  checksum_sha256 char(64),
  variants jsonb NOT NULL DEFAULT '{}'::jsonb,
  watermark_applied boolean NOT NULL DEFAULT false,
  status media_status_enum NOT NULL DEFAULT 'UPLOADING',
  processing_error text,
  sort_order integer NOT NULL DEFAULT 0,
  alt_text text,
  created_by uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX uq_media_assets_storage_key ON media_assets (storage_key);
CREATE INDEX idx_media_assets_owner
  ON media_assets (owner_type, owner_id, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX idx_media_assets_status ON media_assets (status);
CREATE INDEX idx_media_assets_private
  ON media_assets (owner_type, owner_id) WHERE is_private = true;
CREATE UNIQUE INDEX uq_media_assets_single_cover
  ON media_assets (owner_type, owner_id)
  WHERE role = 'COVER' AND status = 'READY' AND deleted_at IS NULL;

ALTER TABLE media_assets ADD CONSTRAINT ck_media_assets_bucket_private
  CHECK (
    (bucket = 'PRIVATE' AND is_private = true)
    OR (bucket = 'PUBLIC' AND is_private = false)
  );
ALTER TABLE media_assets ADD CONSTRAINT ck_media_assets_public_watermark
  CHECK (
    bucket <> 'PUBLIC'
    OR status <> 'READY'
    OR watermark_applied = true
  );
ALTER TABLE media_assets ADD CONSTRAINT ck_media_assets_video_duration
  CHECK (duration_sec IS NULL OR duration_sec <= 60);
ALTER TABLE media_assets ADD CONSTRAINT ck_media_assets_size
  CHECK (size_bytes > 0);
ALTER TABLE media_assets ADD CONSTRAINT ck_media_assets_ready_url
  CHECK (bucket <> 'PUBLIC' OR status <> 'READY' OR cdn_url IS NOT NULL);
ALTER TABLE media_assets ADD CONSTRAINT ck_media_assets_private_roles
  CHECK (
    NOT (role IN ('LEGAL_DOC', 'CONTRACT', 'ID_CARD') AND bucket = 'PUBLIC')
  );
ALTER TABLE media_assets ADD CONSTRAINT ck_media_assets_checksum
  CHECK (checksum_sha256 IS NULL OR checksum_sha256 ~ '^[a-f0-9]{64}$');

CREATE TRIGGER trg_media_assets_updated_at
BEFORE UPDATE ON media_assets
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
