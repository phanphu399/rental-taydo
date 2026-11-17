# 03 — Thiết kế Cơ sở dữ liệu & Hợp đồng API

> **Phiên bản:** 1.0.0 — 17/11/2026
> **CSDL:** PostgreSQL 16 + PostGIS 3.4 + `pg_trgm` + `unaccent` + `citext`
> **ORM:** Drizzle ORM (type-safe; migration SQL viết tay cho PostGIS/FTS)
> **API:** NestJS + Fastify, OpenAPI 3.1, prefix `/api/v1`
> **Liên quan:** [`01`](./01-system-overview-and-business-rules.md) · [`02`](./02-system-architecture-and-security.md) · [`04`](./04-adr-decisions.md)

---

## 1. Quy ước chung

### 1.1. Định danh & kiểu dữ liệu

| Hạng mục   | Quy ước                                                                        |
| ---------- | ------------------------------------------------------------------------------ |
| Khóa chính | `id uuid` sinh bằng UUID v7 (hàm `uuid_generate_v7()` cài trong migration đầu) |
| Khóa ngoại | `<entity>_id uuid`, có FK + `ON DELETE RESTRICT` (mặc định)                    |
| Thời gian  | `timestamptz`, lưu UTC; API trả ISO-8601                                       |
| Tiền       | `bigint` đơn vị VND, không thập phân; TS dùng `number` (an toàn dưới 9×10^15)  |
| Diện tích  | `numeric(8,2)` m²                                                              |
| Tọa độ     | `geography(Point, 4326)`; luôn `ST_MakePoint(lng, lat)`                        |
| Chuỗi ngắn | `varchar(n)`; mô tả dài `text`                                                 |
| JSON       | `jsonb` + GIN index khi cần lọc                                                |
| Enum       | PostgreSQL enum, giá trị `SCREAMING_SNAKE_CASE`                                |
| Xóa mềm    | `deleted_at timestamptz`; mọi query public lọc `IS NULL`                       |
| Audit cột  | `created_at`, `updated_at`, `created_by`, `updated_by` (nếu có)                |

### 1.2. Extension & hàm bắt buộc

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- UUID v7: time-ordered, giảm phân mảnh index.
-- Migration 0001 định nghĩa hàm PL/pgSQL; app không tự sinh UUID trừ khi offline.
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
  -- version 7
  uuid_bytes := set_byte(uuid_bytes, 6, (get_byte(uuid_bytes, 6) & 15) | 112);
  -- variant RFC 4122
  uuid_bytes := set_byte(uuid_bytes, 8, (get_byte(uuid_bytes, 8) & 63) | 128);
  RETURN encode(uuid_bytes, 'hex')::uuid;
END;
$$ LANGUAGE plpgsql VOLATILE;
```

> Hàm trên là đặc tả triển khai; khi viết migration phải kèm test so sánh timestamp và format UUID.

### 1.3. Trigger `updated_at`

```sql
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Gắn cho mọi bảng có updated_at:
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

Không cho phép client gửi `updated_at`; service luôn để trigger xử lý.

### 1.4. Quy ước đặt tên

| Đối tượng | Mẫu                     | Ví dụ                            |
| --------- | ----------------------- | -------------------------------- |
| Bảng      | số nhiều, snake_case    | `property_units`                 |
| Cột       | snake_case              | `available_room_count`           |
| PK        | `id`                    | `id`                             |
| FK        | `<singular>_id`         | `property_id`                    |
| Unique    | `uq_<table>_<cols>`     | `uq_listings_province_slug`      |
| Index     | `idx_<table>_<cols>`    | `idx_listings_price`             |
| Check     | `ck_<table>_<rule>`     | `ck_property_units_availability` |
| Enum      | `<table>_<column>_enum` | `listings_status_enum`           |
| Trigger   | `trg_<table>_<action>`  | `trg_audit_logs_append_only`     |

### 1.5. Tiền tệ & làm tròn

- Tất cả tiền là VND, `bigint`, không âm.
- API trả `number` (JSON không có bigint); giới hạn thực tế của dự án < 10^14 nên an toàn.
- Làm tròn hiển thị đến 1.000 VND; không làm tròn dữ liệu lưu.
- Không dùng `float`/`double` cho tiền.

### 1.6. Thứ tự tọa độ — bất biến

Mọi cột `geography(Point,4326)`:

```sql
-- ĐÚNG
ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography
-- SAI (đảo trục)
ST_SetSRID(ST_MakePoint(:lat, :lng), 4326)::geography
```

Khi đọc:

```sql
ST_X(location::geometry) AS lng,
ST_Y(location::geometry) AS lat
```

Cấm dùng `ST_AsText` rồi parse chuỗi ở tầng ứng dụng.

---

## 2. Sơ đồ ERD

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : "được gán"
    ROLES ||--o{ USER_ROLES : "gán cho"
    USERS ||--o{ USER_PROVINCE_SCOPES : "phạm vi"
    PROVINCES ||--o{ USER_PROVINCE_SCOPES : "thuộc"
    USERS ||--o{ SESSIONS : "có"
    USERS ||--o{ REFRESH_TOKENS : "có"

    PROVINCES ||--o{ DISTRICTS : "chứa"
    DISTRICTS ||--o{ WARDS : "chứa"
    PROVINCES ||--o{ WARDS : "gián tiếp"
    PROVINCES ||--o{ LANDMARKS : "có"
    DISTRICTS ||--o{ LANDMARKS : "có"

    PARTNERS ||--o{ PROPERTIES : "sở hữu / môi giới"
    PROVINCES ||--o{ PARTNERS : "địa bàn"
    PROVINCES ||--o{ PROPERTIES : "thuộc"
    DISTRICTS ||--o{ PROPERTIES : "thuộc"
    WARDS ||--o{ PROPERTIES : "thuộc"
    LANDMARKS ||--o{ PROPERTIES : "gần"

    PROPERTIES ||--o{ PROPERTY_UNITS : "có"
    PROPERTIES ||--o{ LISTINGS : "được đăng"
    PROPERTY_UNITS ||--o{ LISTINGS : "được đăng"

    LISTINGS ||--o| RENTAL_LISTING_DETAILS : "chi tiết thuê"
    LISTINGS ||--o| SALE_LISTING_DETAILS : "chi tiết bán"
    LISTINGS ||--o{ MODERATION_LOGS : "lịch sử duyệt"
    LISTINGS ||--o{ LEADS : "nhận"
    LISTINGS ||--o{ LISTING_SLUG_HISTORY : "slug cũ"

    LISTINGS ||--o{ MEDIA_ASSETS : "media"
    PROPERTIES ||--o{ MEDIA_ASSETS : "media"
    PARTNERS ||--o{ MEDIA_ASSETS : "giấy tờ"

    LEADS ||--o{ LEAD_ACTIVITIES : "lịch sử"
    LEADS ||--o{ CONTACT_REVEALS : "mở khóa"
    USERS ||--o{ LEADS : "claim"
    USERS ||--o{ LEAD_ACTIVITIES : "thực hiện"
    USERS ||--o{ AUDIT_LOGS : "hành động"
    USERS ||--o{ CONTACT_REVEALS : "thực hiện"

    USERS {
        uuid id PK
        citext email UK
        text password_hash
        text full_name
        text phone_hash
        text phone_encrypted
        text status
        boolean two_factor_enabled
        int token_version
    }
    ROLES {
        uuid id PK
        varchar code UK
        text name
        boolean is_system
    }
    USER_ROLES {
        uuid user_id FK
        uuid role_id FK
        uuid granted_by
        timestamptz expires_at
    }
    PROVINCES {
        uuid id PK
        varchar code UK
        text name
        text slug
        geography boundary
        boolean is_active
    }
    DISTRICTS {
        uuid id PK
        uuid province_id FK
        varchar code UK
        text name
        text slug
        geography boundary
    }
    WARDS {
        uuid id PK
        uuid district_id FK
        uuid province_id FK
        varchar code UK
        text name
        text slug
        geography boundary
    }
    LANDMARKS {
        uuid id PK
        uuid province_id FK
        uuid district_id FK
        text name
        text slug
        text category
        text[] aliases
        geography location
    }
    PARTNERS {
        uuid id PK
        varchar code UK
        text type
        text full_name
        text phone_hash UK
        text phone_encrypted
        text phone_last4
        text commission_type
        numeric commission_value
        uuid province_id FK
        uuid created_by
    }
    PROPERTIES {
        uuid id PK
        varchar code UK
        uuid partner_id FK
        uuid province_id FK
        uuid district_id FK
        uuid ward_id FK
        text property_category
        text name
        text exact_address
        text public_address
        geography exact_location
        geography public_location
        int public_radius_m
        text status
        uuid created_by
    }
    PROPERTY_UNITS {
        uuid id PK
        uuid property_id FK
        varchar code
        text unit_category
        numeric area_m2
        bigint standard_rent_price
        int total_room_count
        int available_room_count
        text status
    }
    LISTINGS {
        uuid id PK
        varchar code UK
        uuid property_id FK
        uuid unit_id FK
        text listing_type
        text property_category
        text title
        text slug
        bigint price_amount
        text price_unit
        uuid province_id FK
        uuid district_id FK
        uuid ward_id FK
        geography public_location
        text status
        timestamptz verified_at
        timestamptz expires_at
        uuid created_by
    }
    RENTAL_LISTING_DETAILS {
        uuid listing_id PK
        int electricity_price
        int water_price
        numeric deposit_months
        int min_lease_months
        boolean allow_pets
        time curfew_time
    }
    SALE_LISTING_DETAILS {
        uuid listing_id PK
        numeric land_area_m2
        text legal_status
        text direction
        numeric commission_rate
        int floors
    }
    MEDIA_ASSETS {
        uuid id PK
        text owner_type
        uuid owner_id
        text bucket
        boolean is_private
        text storage_key UK
        text kind
        text role
        text status
        boolean watermark_applied
    }
    MODERATION_LOGS {
        uuid id PK
        uuid listing_id FK
        text action
        text from_status
        text to_status
        text reason_code
        uuid actor_id
        boolean is_system
    }
    LEADS {
        uuid id PK
        varchar code UK
        uuid listing_id FK
        uuid property_id FK
        text customer_name
        text customer_phone_hash
        text customer_phone_encrypted
        text status
        uuid claimed_by FK
        timestamptz claim_expires_at
        uuid province_id FK
    }
    LEAD_ACTIVITIES {
        uuid id PK
        uuid lead_id FK
        uuid actor_id FK
        text type
        text content
        jsonb metadata
    }
    CONTACT_REVEALS {
        uuid id PK
        uuid lead_id FK
        uuid actor_id FK
        uuid partner_id FK
        text[] fields
        text reason
    }
    AUDIT_LOGS {
        uuid id PK
        uuid actor_id
        text action
        text resource_type
        uuid resource_id
        text reason
        inet ip
        text prev_hash
        text entry_hash
    }
```

---

## 3. Nhóm bảng: Tài khoản & phân quyền

### 3.1. `users` — Nhân sự nội bộ

Chỉ nhân sự nội bộ có tài khoản. Khách không có bảng riêng ở giai đoạn 1; thông tin khách nằm trong `leads`.

| Cột                           | Kiểu                | Null  | Mặc định             | Ràng buộc / ghi chú                                         |
| ----------------------------- | ------------------- | ----- | -------------------- | ----------------------------------------------------------- |
| `id`                          | `uuid`              | Không | `uuid_generate_v7()` | PK                                                          |
| `email`                       | `citext`            | Không | —                    | Unique (partial, `deleted_at IS NULL`); chuẩn hóa lowercase |
| `password_hash`               | `text`              | Không | —                    | Argon2id; không bao giờ trả ra API                          |
| `full_name`                   | `text`              | Không | —                    | 2–120 ký tự                                                 |
| `phone_hash`                  | `text`              | Có    | `NULL`               | HMAC-SHA256(SĐT chuẩn hóa); dùng so trùng nội bộ            |
| `phone_encrypted`             | `text`              | Có    | `NULL`               | AES-256-GCM, format `v1:iv:tag:ciphertext`                  |
| `phone_last4`                 | `varchar(4)`        | Có    | `NULL`               | Hiển thị nhận diện                                          |
| `avatar_url`                  | `text`              | Có    | `NULL`               | URL CDN public                                              |
| `status`                      | `users_status_enum` | Không | `'ACTIVE'`           | `ACTIVE`, `SUSPENDED`, `DEACTIVATED`                        |
| `two_factor_enabled`          | `boolean`           | Không | `false`              |                                                             |
| `two_factor_secret_encrypted` | `text`              | Có    | `NULL`               | AES-256-GCM                                                 |
| `two_factor_confirmed_at`     | `timestamptz`       | Có    | `NULL`               |                                                             |
| `last_totp_counter`           | `bigint`            | Có    | `NULL`               | Chống replay TOTP                                           |
| `token_version`               | `integer`           | Không | `1`                  | Tăng khi đổi mật khẩu/thu hồi phiên                         |
| `failed_login_count`          | `integer`           | Không | `0`                  | Reset khi đăng nhập thành công                              |
| `locked_until`                | `timestamptz`       | Có    | `NULL`               |                                                             |
| `must_change_password`        | `boolean`           | Không | `true`               | Bắt buộc đổi lần đầu                                        |
| `password_changed_at`         | `timestamptz`       | Có    | `NULL`               |                                                             |
| `last_login_at`               | `timestamptz`       | Có    | `NULL`               |                                                             |
| `created_at`                  | `timestamptz`       | Không | `now()`              |                                                             |
| `updated_at`                  | `timestamptz`       | Không | `now()`              | Trigger                                                     |
| `deleted_at`                  | `timestamptz`       | Có    | `NULL`               | Xóa mềm; không đăng nhập được                               |

**Index:**

```sql
CREATE UNIQUE INDEX uq_users_email_active
  ON users (email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status ON users (status) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_phone_hash ON users (phone_hash) WHERE phone_hash IS NOT NULL;
```

**Check:**

```sql
ALTER TABLE users ADD CONSTRAINT ck_users_email_format
  CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
ALTER TABLE users ADD CONSTRAINT ck_users_failed_count
  CHECK (failed_login_count >= 0);
```

**Ghi chú bảo mật:** `password_hash`, `two_factor_secret_encrypted`, `phone_encrypted` không bao giờ có trong bất kỳ response DTO. `UserResponseDto` chỉ trả `id`, `email`, `fullName`, `phoneLast4`, `status`, `twoFactorEnabled`, `roles`, `provinceScopes`, `lastLoginAt`, `createdAt`.

### 3.2. `roles`

| Cột           | Kiểu          | Null  | Mặc định             | Ghi chú                                                                             |
| ------------- | ------------- | ----- | -------------------- | ----------------------------------------------------------------------------------- |
| `id`          | `uuid`        | Không | `uuid_generate_v7()` | PK                                                                                  |
| `code`        | `varchar(50)` | Không | —                    | Unique; `SUPER_ADMIN`, `ADMIN`, `MODERATOR`, `SUPPLY_COLLECTOR`, `CONTACT_OPERATOR` |
| `name`        | `text`        | Không | —                    | Tên hiển thị tiếng Việt                                                             |
| `description` | `text`        | Có    | `NULL`               |                                                                                     |
| `is_system`   | `boolean`     | Không | `true`               | Không cho xóa role hệ thống                                                         |
| `created_at`  | `timestamptz` | Không | `now()`              |                                                                                     |
| `updated_at`  | `timestamptz` | Không | `now()`              | Trigger                                                                             |

**Seed 5 role hệ thống** (idempotent, `ON CONFLICT (code) DO NOTHING`). Không cho tạo role tùy ý ở Phase 1 để tránh lệch ma trận RBAC.

### 3.3. `user_roles`

| Cột          | Kiểu          | Null  | Mặc định | Ghi chú                       |
| ------------ | ------------- | ----- | -------- | ----------------------------- |
| `user_id`    | `uuid`        | Không | —        | FK `users(id)`                |
| `role_id`    | `uuid`        | Không | —        | FK `roles(id)`                |
| `granted_by` | `uuid`        | Có    | `NULL`   | FK `users(id)`; null nếu seed |
| `granted_at` | `timestamptz` | Không | `now()`  |                               |
| `expires_at` | `timestamptz` | Có    | `NULL`   | Role tạm thời                 |

PK `(user_id, role_id)`. Index `idx_user_roles_role_id (role_id)`.

**Quy tắc:** không xóa cứng; thu hồi = xóa dòng + ghi `audit_logs` `ROLE_REVOKED`. Một user có thể có nhiều role; quyền là hợp (union), trừ quy tắc `SUPER_ADMIN` phải được gán riêng.

### 3.4. `user_province_scopes`

| Cột           | Kiểu          | Null  | Ghi chú            |
| ------------- | ------------- | ----- | ------------------ |
| `user_id`     | `uuid`        | Không | FK `users(id)`     |
| `province_id` | `uuid`        | Không | FK `provinces(id)` |
| `created_at`  | `timestamptz` | Không | `now()`            |

PK `(user_id, province_id)`. Nếu user không có dòng nào và không phải `ADMIN`/`SUPER_ADMIN` → không truy cập được resource tỉnh nào (fail closed).

### 3.5. `sessions`

| Cột             | Kiểu          | Null  | Ghi chú                                                    |
| --------------- | ------------- | ----- | ---------------------------------------------------------- |
| `id`            | `uuid`        | Không | PK; chính là `sid` trong JWT                               |
| `user_id`       | `uuid`        | Không | FK `users(id)`                                             |
| `ip`            | `inet`        | Có    |                                                            |
| `user_agent`    | `text`        | Có    | Cắt 500 ký tự                                              |
| `created_at`    | `timestamptz` | Không |                                                            |
| `last_used_at`  | `timestamptz` | Không | Cập nhật mỗi refresh                                       |
| `expires_at`    | `timestamptz` | Không |                                                            |
| `revoked_at`    | `timestamptz` | Có    |                                                            |
| `revoke_reason` | `text`        | Có    | `LOGOUT`, `REUSE_DETECTED`, `ADMIN_REVOKE`, `MAX_SESSIONS` |

**Index:** `idx_sessions_user_active (user_id, last_used_at DESC) WHERE revoked_at IS NULL`.

### 3.6. `refresh_tokens`

| Cột              | Kiểu          | Null  | Ghi chú                 |
| ---------------- | ------------- | ----- | ----------------------- |
| `id`             | `uuid`        | Không | PK                      |
| `user_id`        | `uuid`        | Không | FK `users(id)`          |
| `session_id`     | `uuid`        | Không | FK `sessions(id)`       |
| `family_id`      | `uuid`        | Không | Nhóm token xoay vòng    |
| `token_hash`     | `text`        | Không | SHA-256(token); unique  |
| `user_agent`     | `text`        | Có    |                         |
| `ip`             | `inet`        | Có    |                         |
| `expires_at`     | `timestamptz` | Không |                         |
| `revoked_at`     | `timestamptz` | Có    |                         |
| `replaced_by`    | `uuid`        | Có    | FK `refresh_tokens(id)` |
| `reuse_detected` | `boolean`     | Không | Mặc định `false`        |
| `created_at`     | `timestamptz` | Không |                         |

**Index:** unique `token_hash`; `idx_refresh_tokens_family (family_id)`; `idx_refresh_tokens_session (session_id)`; `idx_refresh_tokens_expires (expires_at)` để job dọn.

### 3.7. `user_recovery_codes` — Mã dự phòng TOTP (Phase 2)

| Cột         | Kiểu          | Null  | Ghi chú                                        |
| ----------- | ------------- | ----- | ---------------------------------------------- |
| `id`        | `uuid`        | Không | PK                                             |
| `user_id`   | `uuid`        | Không | FK `users(id)`                                 |
| `code_hash` | `text`        | Không | HMAC-SHA256 mã chuẩn hóa; unique               |
| `used_at`   | `timestamptz` | Có    | Chỉ dùng một lần; khác `NULL` là đã dùng       |
| `created_at`| `timestamptz` | Không | `now()`                                        |

**Index:** `idx_user_recovery_codes_user (user_id) WHERE used_at IS NULL`.

**Quy tắc:** sinh 10 mã khi bật 2FA, chỉ hiển thị một lần; dùng mã hợp lệ thì đặt `used_at` trong cùng transaction với việc tạo phiên. Không log plaintext.

**Bất biến:** token chỉ lưu hash; không lưu plaintext. Khi reuse phát hiện: `UPDATE ... SET revoked_at = now(), reuse_detected = true WHERE family_id = $1 AND revoked_at IS NULL`, đồng thời revoke session, tăng `users.token_version`, ghi audit.

---

## 4. Nhóm bảng: Địa giới hành chính & điểm mốc

### 4.1. `provinces`

| Cột          | Kiểu                           | Null  | Ghi chú                                                                         |
| ------------ | ------------------------------ | ----- | ------------------------------------------------------------------------------- |
| `id`         | `uuid`                         | Không | PK                                                                              |
| `code`       | `varchar(20)`                  | Không | Unique; mã đơn vị hành chính (ví dụ `CT` hoặc mã số)                            |
| `name`       | `text`                         | Không | "Cần Thơ"                                                                       |
| `slug`       | `text`                         | Không | `can-tho`; unique                                                               |
| `type`       | `provinces_type_enum`          | Không | `PROVINCE`, `CITY`                                                              |
| `region`     | `provinces_region_enum`        | Không | `MEKONG_DELTA`, `SOUTHEAST`, `RED_RIVER_DELTA`, `CENTRAL`, `HIGHLANDS`, `OTHER` |
| `boundary`   | `geography(MultiPolygon,4326)` | Có    | Ranh giới thô để kiểm tra điểm rơi                                              |
| `is_active`  | `boolean`                      | Không | `true`                                                                          |
| `sort_order` | `integer`                      | Không | `0`                                                                             |
| `created_at` | `timestamptz`                  | Không |                                                                                 |
| `updated_at` | `timestamptz`                  | Không |                                                                                 |

**Index:** unique `code`, unique `slug`, GiST `boundary`, `(is_active, sort_order)`.

### 4.2. `districts`

| Cột           | Kiểu                           | Null  | Ghi chú            |
| ------------- | ------------------------------ | ----- | ------------------ |
| `id`          | `uuid`                         | Không | PK                 |
| `province_id` | `uuid`                         | Không | FK `provinces(id)` |
| `code`        | `varchar(20)`                  | Không | Unique toàn quốc   |
| `name`        | `text`                         | Không | "Ninh Kiều"        |
| `slug`        | `text`                         | Không |                    |
| `boundary`    | `geography(MultiPolygon,4326)` | Có    |                    |
| `is_active`   | `boolean`                      | Không | `true`             |
| `sort_order`  | `integer`                      | Không | `0`                |
| `created_at`  | `timestamptz`                  | Không |                    |
| `updated_at`  | `timestamptz`                  | Không |                    |

Unique `(province_id, slug)`, unique `code`. Index `idx_districts_province (province_id, sort_order)`.

### 4.3. `wards`

| Cột           | Kiểu                           | Null  | Ghi chú                                      |
| ------------- | ------------------------------ | ----- | -------------------------------------------- |
| `id`          | `uuid`                         | Không | PK                                           |
| `district_id` | `uuid`                         | Không | FK `districts(id)`                           |
| `province_id` | `uuid`                         | Không | FK `provinces(id)`; denormalize để lọc nhanh |
| `code`        | `varchar(20)`                  | Không | Unique toàn quốc                             |
| `name`        | `text`                         | Không | "An Khánh"                                   |
| `slug`        | `text`                         | Không |                                              |
| `boundary`    | `geography(MultiPolygon,4326)` | Có    |                                              |
| `is_active`   | `boolean`                      | Không | `true`                                       |
| `sort_order`  | `integer`                      | Không | `0`                                          |
| `created_at`  | `timestamptz`                  | Không |                                              |
| `updated_at`  | `timestamptz`                  | Không |                                              |

Unique `(district_id, slug)`, unique `code`. Index `(province_id, district_id, sort_order)`.

**Ràng buộc toàn vẹn:** `wards.province_id` phải khớp `districts.province_id`; kiểm tra bằng trigger hoặc composite FK `(district_id, province_id)` tham chiếu unique `(id, province_id)` trên `districts`.

### 4.4. `landmarks`

| Cột           | Kiểu                      | Null  | Ghi chú                                 |
| ------------- | ------------------------- | ----- | --------------------------------------- |
| `id`          | `uuid`                    | Không | PK                                      |
| `province_id` | `uuid`                    | Không | FK `provinces(id)`                      |
| `district_id` | `uuid`                    | Không | FK `districts(id)`                      |
| `ward_id`     | `uuid`                    | Có    | FK `wards(id)`                          |
| `name`        | `text`                    | Không | "Đại học Y Dược Cần Thơ"                |
| `slug`        | `text`                    | Không | `dai-hoc-y-duoc-can-tho`                |
| `category`    | `landmarks_category_enum` | Không | Xem dưới                                |
| `aliases`     | `text[]`                  | Không | `'{}'`; tên viết tắt, tên cũ, không dấu |
| `location`    | `geography(Point,4326)`   | Không | Tâm điểm mốc                            |
| `address`     | `text`                    | Có    | Địa chỉ công khai của landmark          |
| `description` | `text`                    | Có    |                                         |
| `is_featured` | `boolean`                 | Không | `false`                                 |
| `is_active`   | `boolean`                 | Không | `true`; Admin ẩn điểm mốc thay vì xóa   |
| `sort_order`  | `integer`                 | Không | `0`                                     |
| `created_at`  | `timestamptz`             | Không |                                         |
| `updated_at`  | `timestamptz`             | Không |                                         |

**Enum `landmarks_category_enum`:** `UNIVERSITY`, `COLLEGE`, `HIGH_SCHOOL`, `MARKET`, `HOSPITAL`, `MALL`, `SUPERMARKET`, `INDUSTRIAL_ZONE`, `OFFICE_PARK`, `BUS_STATION`, `AIRPORT`, `PARK`, `ADMIN_CENTER`, `OTHER`.

**Index:**

```sql
CREATE UNIQUE INDEX uq_landmarks_province_slug ON landmarks (province_id, slug);
CREATE INDEX idx_landmarks_location ON landmarks USING GIST (location);
CREATE INDEX idx_landmarks_province_category ON landmarks (province_id, category, is_featured);
CREATE INDEX idx_landmarks_active ON landmarks (province_id, category, is_featured) WHERE is_active;
CREATE INDEX idx_landmarks_aliases ON landmarks USING GIN (aliases);
CREATE INDEX idx_landmarks_name_trgm ON landmarks USING GIN (name gin_trgm_ops);
```

**Seed Cần Thơ tối thiểu (Phase 2):**

| Landmark                             | Category    | Quận                | Ghi chú        |
| ------------------------------------ | ----------- | ------------------- | -------------- |
| Đại học Cần Thơ                      | UNIVERSITY  | Ninh Kiều           | Khu I, II, III |
| Đại học Y Dược Cần Thơ               | UNIVERSITY  | Ninh Kiều           |                |
| Đại học FPT Cần Thơ                  | UNIVERSITY  | Ninh Kiều/Bình Thủy |                |
| Cao đẳng Cần Thơ                     | COLLEGE     | Ninh Kiều           |                |
| Chợ Xuân Khánh                       | MARKET      | Ninh Kiều           |                |
| Chợ Cái Răng                         | MARKET      | Cái Răng            |                |
| Bệnh viện Đa khoa Trung ương Cần Thơ | HOSPITAL    | Ninh Kiều           |                |
| Bệnh viện Đại học Y Dược             | HOSPITAL    | Ninh Kiều           |                |
| Vincom Xuân Khánh                    | MALL        | Ninh Kiều           |                |
| KDC Hồng Loan                        | OTHER       | Cái Răng            |                |
| KDC Nam Long                         | OTHER       | Cái Răng            |                |
| Bến xe Trung tâm Cần Thơ             | BUS_STATION | Bình Thủy           |                |

Tọa độ seed lấy từ nguồn chính thức, làm tròn 6 chữ số; kiểm tra `ST_Y` trong [8, 24] và `ST_X` trong [102, 110.5].

## 5. Nhóm bảng: Đối tác (Chủ nhà & Môi giới liên kết)

### 5.1. `partners`

Đây là **danh bạ CRM**, không phải tài khoản đăng nhập. Mọi trường liên hệ đều được mã hóa hoặc băm.

| Cột                      | Kiểu                   | Null  | Mặc định             | Ràng buộc / ghi chú                                                                               |
| ------------------------ | ---------------------- | ----- | -------------------- | ------------------------------------------------------------------------------------------------- |
| `id`                     | `uuid`                 | Không | `uuid_generate_v7()` | PK                                                                                                |
| `code`                   | `varchar(24)`          | Không | —                    | Unique; format `PT-YYYY-NNNNNN`                                                                   |
| `type`                   | `partners_type_enum`   | Không | —                    | `OWNER`, `BROKER`, `BOTH`                                                                         |
| `full_name`              | `text`                 | Không | —                    | 2–120 ký tự; **nội bộ**                                                                           |
| `display_name`           | `text`                 | Không | —                    | Tên hiển thị nội bộ, có thể viết tắt                                                              |
| `phone_hash`             | `text`                 | Không | —                    | HMAC-SHA256(SĐT chuẩn hóa); unique partial                                                        |
| `phone_encrypted`        | `text`                 | Không | —                    | AES-256-GCM; chỉ giải mã qua reveal                                                               |
| `phone_last4`            | `varchar(4)`           | Không | —                    | 4 số cuối để nhận diện                                                                            |
| `email_hash`             | `text`                 | Có    | `NULL`               | HMAC-SHA256(email lowercase)                                                                      |
| `email_encrypted`        | `text`                 | Có    | `NULL`               | AES-256-GCM                                                                                       |
| `id_card_hash`           | `text`                 | Có    | `NULL`               | HMAC-SHA256(CCCD); chống trùng                                                                    |
| `id_card_encrypted`      | `text`                 | Có    | `NULL`               | AES-256-GCM                                                                                       |
| `id_card_last4`          | `varchar(4)`           | Có    | `NULL`               |                                                                                                   |
| `address`                | `text`                 | Có    | `NULL`               | Địa chỉ liên hệ nội bộ                                                                            |
| `province_id`            | `uuid`                 | Không | —                    | FK `provinces(id)`                                                                                |
| `district_id`            | `uuid`                 | Có    | `NULL`               | FK `districts(id)`                                                                                |
| `ward_id`                | `uuid`                 | Có    | `NULL`               | FK `wards(id)`                                                                                    |
| `commission_type`        | `commission_type_enum` | Có    | `NULL`               | `PERCENT_FIRST_MONTH`, `PERCENT_TOTAL`, `FIXED_AMOUNT`; `NULL` = dùng mặc định theo dòng sản phẩm |
| `commission_value`       | `numeric(14,2)`        | Có    | `NULL`               | % (0–100) khi type là `PERCENT_*`; VND khi `FIXED_AMOUNT` (0–5×10^9)                              |
| `commission_min_amount`  | `bigint`               | Có    | `NULL`               | Sàn hoa hồng VND, ví dụ 500.000 cho phòng trọ; chỉ áp dụng khi type `PERCENT_*`                   |
| `commission_note`        | `text`                 | Có    | `NULL`               | Thỏa thuận cụ thể; **nội bộ**                                                                     |
| `bank_name`              | `text`                 | Có    | `NULL`               |                                                                                                   |
| `bank_account_encrypted` | `text`                 | Có    | `NULL`               | AES-256-GCM                                                                                       |
| `tax_code`               | `varchar(20)`          | Có    | `NULL`               | MST cá nhân/hộ kinh doanh nếu có                                                                  |
| `source`                 | `partners_source_enum` | Không | `'FIELD_VISIT'`      | `FIELD_VISIT`, `REFERRAL`, `ZALO`, `FACEBOOK`, `WEBSITE`, `WALK_IN`, `OTHER`                      |
| `trust_score`            | `smallint`             | Không | `50`                 | 0–100; đánh giá nội bộ                                                                            |
| `notes`                  | `text`                 | Có    | `NULL`               | Ghi chú nội bộ; **không bao giờ public**                                                          |
| `created_by`             | `uuid`                 | Không | —                    | FK `users(id)`                                                                                    |
| `updated_by`             | `uuid`                 | Có    | `NULL`               | FK `users(id)`                                                                                    |
| `created_at`             | `timestamptz`          | Không | `now()`              |                                                                                                   |
| `updated_at`             | `timestamptz`          | Không | `now()`              | Trigger                                                                                           |
| `deleted_at`             | `timestamptz`          | Có    | `NULL`               | Xóa mềm                                                                                           |

**Ràng buộc:**

```sql
CREATE UNIQUE INDEX uq_partners_phone_hash_active
  ON partners (phone_hash) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_partners_code ON partners (code);
CREATE INDEX idx_partners_province ON partners (province_id, type) WHERE deleted_at IS NULL;
CREATE INDEX idx_partners_created_by ON partners (created_by);
CREATE INDEX idx_partners_id_card_hash ON partners (id_card_hash)
  WHERE id_card_hash IS NOT NULL AND deleted_at IS NULL;

ALTER TABLE partners ADD CONSTRAINT ck_partners_commission_value
  CHECK (
    commission_value IS NULL
    OR (commission_type IN ('PERCENT_FIRST_MONTH','PERCENT_TOTAL')
        AND commission_value >= 0 AND commission_value <= 100)
    OR (commission_type = 'FIXED_AMOUNT'
        AND commission_value >= 0 AND commission_value <= 5000000000)
  );
ALTER TABLE partners ADD CONSTRAINT ck_partners_commission_type_pair
  CHECK (
    (commission_type IS NULL AND commission_value IS NULL)
    OR (commission_type IS NOT NULL AND commission_value IS NOT NULL)
  );
ALTER TABLE partners ADD CONSTRAINT ck_partners_commission_min
  CHECK (commission_min_amount IS NULL OR commission_min_amount >= 0);
ALTER TABLE partners ADD CONSTRAINT ck_partners_trust_score
  CHECK (trust_score BETWEEN 0 AND 100);
ALTER TABLE partners ADD CONSTRAINT ck_partners_phone_last4
  CHECK (phone_last4 ~ '^[0-9]{4}$');
```

**Quy tắc nghiệp vụ liên quan:** BR-04 (chống trùng), BR-05 (chuẩn hóa/mã hóa), BR-18 (chỉ reveal qua lead).

**Ghi chú:** Khi `type = BOTH`, partner vừa là chủ nhà vừa môi giới; UI hiển thị cả hai nhãn. Không tạo hai bản ghi cho cùng một người.

---

## 6. Nhóm bảng: Tài sản gốc & Hạng phòng

### 6.1. `properties`

| Cột                     | Kiểu                       | Null  | Mặc định             | Ràng buộc / ghi chú                                                             |
| ----------------------- | -------------------------- | ----- | -------------------- | ------------------------------------------------------------------------------- |
| `id`                    | `uuid`                     | Không | `uuid_generate_v7()` | PK                                                                              |
| `code`                  | `varchar(24)`              | Không | —                    | Unique; format `PR-YYYY-NNNNNN`                                                 |
| `partner_id`            | `uuid`                     | Không | —                    | FK `partners(id)`; chủ sở hữu/người gửi nguồn                                   |
| `province_id`           | `uuid`                     | Không | —                    | FK `provinces(id)`                                                              |
| `district_id`           | `uuid`                     | Không | —                    | FK `districts(id)`                                                              |
| `ward_id`               | `uuid`                     | Không | —                    | FK `wards(id)`                                                                  |
| `property_category`     | `properties_category_enum` | Không | —                    | `BOARDING_ROOM`, `APARTMENT_HOUSE`, `COMMERCIAL_SPACE`, `SALE_TRANSFER`         |
| `name`                  | `text`                     | Không | —                    | Tên nội bộ, ví dụ "Khu trọ Hồng Loan A"                                         |
| `exact_address`         | `text`                     | Không | —                    | Số nhà, hẻm, đường đầy đủ; **nội bộ**                                           |
| `public_address`        | `text`                     | Không | —                    | Đường + phường + quận; đã che số nhà                                            |
| `exact_location`        | `geography(Point,4326)`    | Không | —                    | Tọa độ thật; **không bao giờ public**                                           |
| `public_location`       | `geography(Point,4326)`    | Không | —                    | Đã làm lệch 100–200m                                                            |
| `public_radius_m`       | `integer`                  | Không | `150`                | CHECK 100–200                                                                   |
| `landmark_id`           | `uuid`                     | Có    | `NULL`               | FK `landmarks(id)`; landmark gần nhất                                           |
| `total_units`           | `integer`                  | Không | `1`                  | Tổng số phòng/đơn vị; ≥ 0                                                       |
| `total_floors`          | `integer`                  | Có    | `NULL`               | ≥ 0                                                                             |
| `year_built`            | `integer`                  | Có    | `NULL`               | 1900–2100                                                                       |
| `frontage_m`            | `numeric(5,2)`             | Có    | `NULL`               | Bề ngang mặt tiền                                                               |
| `alley_width_m`         | `numeric(4,2)`             | Có    | `NULL`               | Độ rộng hẻm/lộ giới                                                             |
| `commission_type`       | `commission_type_enum`     | Có    | `NULL`               | Ghi đè mức hoa hồng của partner cho riêng tài sản này; `NULL` = kế thừa partner |
| `commission_value`      | `numeric(14,2)`            | Có    | `NULL`               | % hoặc VND theo `commission_type`; cùng ràng buộc với `partners`                |
| `commission_min_amount` | `bigint`                   | Có    | `NULL`               | Sàn hoa hồng VND khi type `PERCENT_*`                                           |
| `description_internal`  | `text`                     | Có    | `NULL`               | Ghi chú thực địa, không public                                                  |
| `status`                | `properties_status_enum`   | Không | `'ACTIVE'`           | `ACTIVE`, `INACTIVE`, `MERGED`, `ARCHIVED`                                      |
| `merged_into_id`        | `uuid`                     | Có    | `NULL`               | FK `properties(id)` khi gộp                                                     |
| `created_by`            | `uuid`                     | Không | —                    | FK `users(id)`                                                                  |
| `updated_by`            | `uuid`                     | Có    | `NULL`               | FK `users(id)`                                                                  |
| `created_at`            | `timestamptz`              | Không | `now()`              |                                                                                 |
| `updated_at`            | `timestamptz`              | Không | `now()`              | Trigger                                                                         |
| `deleted_at`            | `timestamptz`              | Có    | `NULL`               |                                                                                 |

**Ràng buộc & index:**

```sql
CREATE UNIQUE INDEX uq_properties_code ON properties (code);
CREATE INDEX idx_properties_exact_location ON properties USING GIST (exact_location);
CREATE INDEX idx_properties_public_location ON properties USING GIST (public_location);
CREATE INDEX idx_properties_partner ON properties (partner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_area ON properties (province_id, district_id, ward_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_status ON properties (status) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_landmark ON properties (landmark_id) WHERE landmark_id IS NOT NULL;

ALTER TABLE properties ADD CONSTRAINT ck_properties_radius
  CHECK (public_radius_m BETWEEN 100 AND 200);
ALTER TABLE properties ADD CONSTRAINT ck_properties_total_units
  CHECK (total_units >= 0);
ALTER TABLE properties ADD CONSTRAINT ck_properties_year
  CHECK (year_built IS NULL OR year_built BETWEEN 1900 AND 2100);
ALTER TABLE properties ADD CONSTRAINT ck_properties_frontage
  CHECK (frontage_m IS NULL OR frontage_m > 0);
ALTER TABLE properties ADD CONSTRAINT ck_properties_alley
  CHECK (alley_width_m IS NULL OR alley_width_m > 0);
ALTER TABLE properties ADD CONSTRAINT ck_properties_merge
  CHECK (
    (status = 'MERGED' AND merged_into_id IS NOT NULL AND merged_into_id <> id)
    OR (status <> 'MERGED' AND merged_into_id IS NULL)
  );
```

**Bất biến quan trọng:**

- `exact_address` và `public_address` đều NOT NULL. Khi tạo, service phải sinh `public_address` từ địa chỉ thật bằng cách bỏ số nhà/hẻm (BR-14).
- `public_location` phải được sinh trong cùng transaction với `exact_location` (BR-13).
- `ST_DWithin(exact_location, point, 50)` dùng cho chống trùng; `ST_DWithin(public_location, ...)` dùng cho tìm kiếm public.
- Không cho cập nhật `exact_location` trực tiếp bằng API nếu thiếu quyền `property:update:any`; collector chỉ được đề xuất, moderator duyệt.

**Kiểm tra khoảng cách obfuscation (chạy trong test/CI):**

```sql
SELECT id,
       ST_Distance(exact_location, public_location) AS distance_m
FROM properties
WHERE ST_Distance(exact_location, public_location) NOT BETWEEN 100 AND 200;
-- Kỳ vọng: 0 dòng
```

### 6.2. `property_units`

| Cột                         | Kiểu                                   | Null  | Mặc định             | Ràng buộc / ghi chú                                                                                                           |
| --------------------------- | -------------------------------------- | ----- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `id`                        | `uuid`                                 | Không | `uuid_generate_v7()` | PK                                                                                                                            |
| `property_id`               | `uuid`                                 | Không | —                    | FK `properties(id)`                                                                                                           |
| `code`                      | `varchar(20)`                          | Không | —                    | Mã trong property: `P101`, `STUDIO-A`                                                                                         |
| `name`                      | `text`                                 | Không | —                    | "Phòng đôi 22m²"                                                                                                              |
| `unit_category`             | `property_units_category_enum`         | Không | —                    | Xem dưới                                                                                                                      |
| `floor`                     | `integer`                              | Có    | `NULL`               | Tầng; 0 = trệt                                                                                                                |
| `area_m2`                   | `numeric(8,2)`                         | Không | —                    | > 0                                                                                                                           |
| `ceiling_height_m`          | `numeric(4,2)`                         | Có    | `NULL`               |                                                                                                                               |
| `max_occupants`             | `smallint`                             | Không | `2`                  | ≥ 1                                                                                                                           |
| `standard_rent_price`       | `bigint`                               | Có    | `NULL`               | Giá chuẩn/tháng (VND); null với unit chỉ để bán                                                                               |
| `deposit_amount`            | `bigint`                               | Có    | `NULL`               | Tiền cọc                                                                                                                      |
| `deposit_months`            | `numeric(4,2)`                         | Có    | `NULL`               | Số tháng cọc                                                                                                                  |
| `electricity_price_per_kwh` | `integer`                              | Có    | `NULL`               | VND/kWh                                                                                                                       |
| `electricity_billing_mode`  | `property_units_electricity_mode_enum` | Không | `'METER'`            | `METER`, `STATE_RATE`, `INCLUDED`, `PER_PERSON`                                                                               |
| `water_price_per_m3`        | `integer`                              | Có    | `NULL`               | VND/m³                                                                                                                        |
| `water_billing_mode`        | `property_units_water_mode_enum`       | Không | `'METER'`            | `METER`, `PER_PERSON`, `INCLUDED`                                                                                             |
| `water_price_per_person`    | `integer`                              | Có    | `NULL`               | VND/người/tháng nếu `PER_PERSON`                                                                                              |
| `internet_fee`              | `integer`                              | Không | `0`                  | VND/tháng                                                                                                                     |
| `parking_fee`               | `integer`                              | Không | `0`                  | VND/tháng                                                                                                                     |
| `service_fee`               | `integer`                              | Không | `0`                  | VND/tháng                                                                                                                     |
| `garbage_fee`               | `integer`                              | Không | `0`                  | VND/tháng                                                                                                                     |
| `furnished_level`           | `property_units_furnished_enum`        | Không | `'UNFURNISHED'`      | `UNFURNISHED`, `BASIC`, `FULL`, `LUXURY`                                                                                      |
| `amenities`                 | `jsonb`                                | Không | `'{}'`               | `{ wifi, aircon, fridge, washingMachine, privateWc, balcony, window, mezzanine, kitchen, parking, elevator, securityCamera }` |
| `total_room_count`          | `integer`                              | Không | `1`                  | Số phòng vật lý cùng hạng                                                                                                     |
| `available_room_count`      | `integer`                              | Không | `1`                  | Số phòng trống hiện tại                                                                                                       |
| `status`                    | `property_units_status_enum`           | Không | `'AVAILABLE'`        | `AVAILABLE`, `OCCUPIED`, `MAINTENANCE`, `INACTIVE`                                                                            |
| `sort_order`                | `integer`                              | Không | `0`                  |                                                                                                                               |
| `created_at`                | `timestamptz`                          | Không | `now()`              |                                                                                                                               |
| `updated_at`                | `timestamptz`                          | Không | `now()`              | Trigger                                                                                                                       |
| `deleted_at`                | `timestamptz`                          | Có    | `NULL`               |                                                                                                                               |

**Enum `property_units_category_enum`:**

`SINGLE_ROOM`, `DORM_BED`, `SLEEPBOX`, `SHARED_ROOM`, `STUDIO`, `ONE_BEDROOM`, `TWO_BEDROOM`, `THREE_BEDROOM`, `WHOLE_HOUSE`, `SHOPHOUSE`, `OFFICE_FLOOR`, `KIOSK`, `WAREHOUSE`, `LAND`, `OTHER`.

**Enum `property_units_furnished_enum`:** `UNFURNISHED`, `BASIC`, `FULL`, `LUXURY`.

**Ràng buộc & index:**

```sql
CREATE UNIQUE INDEX uq_property_units_code
  ON property_units (property_id, code) WHERE deleted_at IS NULL;
CREATE INDEX idx_property_units_property
  ON property_units (property_id, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX idx_property_units_status
  ON property_units (property_id, status);
CREATE INDEX idx_property_units_price
  ON property_units (standard_rent_price) WHERE standard_rent_price IS NOT NULL;
CREATE INDEX idx_property_units_amenities
  ON property_units USING GIN (amenities);

ALTER TABLE property_units ADD CONSTRAINT ck_property_units_area
  CHECK (area_m2 > 0);
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_occupants
  CHECK (max_occupants >= 1);
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_availability
  CHECK (
    total_room_count >= 0
    AND available_room_count >= 0
    AND available_room_count <= total_room_count
  );
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_prices
  CHECK (
    (standard_rent_price IS NULL OR standard_rent_price >= 0)
    AND (deposit_amount IS NULL OR deposit_amount >= 0)
    AND (electricity_price_per_kwh IS NULL OR electricity_price_per_kwh >= 0)
    AND (water_price_per_m3 IS NULL OR water_price_per_m3 >= 0)
    AND (water_price_per_person IS NULL OR water_price_per_person >= 0)
    AND internet_fee >= 0 AND parking_fee >= 0
    AND service_fee >= 0 AND garbage_fee >= 0
  );
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_electricity_mode
  CHECK (
    (electricity_billing_mode = 'METER' AND electricity_price_per_kwh IS NOT NULL)
    OR (electricity_billing_mode <> 'METER')
  );
ALTER TABLE property_units ADD CONSTRAINT ck_property_units_water_mode
  CHECK (
    (water_billing_mode = 'METER' AND water_price_per_m3 IS NOT NULL)
    OR (water_billing_mode = 'PER_PERSON' AND water_price_per_person IS NOT NULL)
    OR (water_billing_mode = 'INCLUDED')
  );
```

**Ghi chú nghiệp vụ:**

- Unit là nguồn giá chuẩn cho thuê. Listing có thể ghi đè `price_amount` nếu có khuyến mãi, nhưng UI hiển thị dải giá từ unit.
- `available_room_count` là số phòng trống thực tế; cập nhật bởi collector/operator sau khi chốt khách.
- Khi `available_room_count` về 0, job `sold.out.scan` (delay 15 phút) chuyển listing tương ứng sang `RENTED_SOLD` (BR-10).

---

## 7. Nhóm bảng: Tin đăng & Chi tiết mở rộng

### 7.1. `listings`

| Cột                        | Kiểu                       | Null  | Mặc định             | Ràng buộc / ghi chú                                                          |
| -------------------------- | -------------------------- | ----- | -------------------- | ---------------------------------------------------------------------------- |
| `id`                       | `uuid`                     | Không | `uuid_generate_v7()` | PK                                                                           |
| `code`                     | `varchar(24)`              | Không | —                    | Unique; `LS-YYYY-NNNNNN`                                                     |
| `property_id`              | `uuid`                     | Không | —                    | FK `properties(id)`                                                          |
| `unit_id`                  | `uuid`                     | Có    | `NULL`               | FK `property_units(id)`; bắt buộc với RENT                                   |
| `listing_type`             | `listings_type_enum`       | Không | —                    | `RENT`, `SALE`                                                               |
| `property_category`        | `listings_category_enum`   | Không | —                    | Snapshot từ property; validate BR-02                                         |
| `title`                    | `text`                     | Không | —                    | 10–200 ký tự                                                                 |
| `slug`                     | `text`                     | Không | —                    | Unique theo tỉnh; regex slug                                                 |
| `description`              | `text`                     | Không | —                    | 50–5.000 ký tự; đã loại SĐT                                                  |
| `price_amount`             | `bigint`                   | Có    | `NULL`               | VND; null chỉ khi `price_note` = "Thương lượng" và category COMMERCIAL_SPACE |
| `price_unit`               | `listings_price_unit_enum` | Không | `'PER_MONTH'`        | `PER_MONTH`, `PER_MONTH_PER_PERSON`, `TOTAL`, `PER_M2`                       |
| `deposit_amount`           | `bigint`                   | Có    | `NULL`               |                                                                              |
| `price_note`               | `text`                     | Có    | `NULL`               | "Đã gồm phí quản lý", "Thương lượng"                                         |
| `area_m2`                  | `numeric(8,2)`             | Không | —                    | > 0; snapshot từ unit/property                                               |
| `bedrooms`                 | `smallint`                 | Có    | `NULL`               | ≥ 0                                                                          |
| `bathrooms`                | `smallint`                 | Có    | `NULL`               | ≥ 0                                                                          |
| `province_id`              | `uuid`                     | Không | —                    | Denormalize để lọc                                                           |
| `district_id`              | `uuid`                     | Không | —                    |                                                                              |
| `ward_id`                  | `uuid`                     | Không | —                    |                                                                              |
| `public_address`           | `text`                     | Không | —                    | Snapshot đã che                                                              |
| `public_location`          | `geography(Point,4326)`    | Không | —                    | Snapshot từ property                                                         |
| `public_radius_m`          | `integer`                  | Không | `150`                | CHECK 100–200                                                                |
| `status`                   | `listings_status_enum`     | Không | `'DRAFT'`            | Xem dưới                                                                     |
| `is_featured`              | `boolean`                  | Không | `false`              | Tin nổi bật                                                                  |
| `published_at`             | `timestamptz`              | Có    | `NULL`               |                                                                              |
| `verified_at`              | `timestamptz`              | Có    | `NULL`               | Lần xác minh gần nhất                                                        |
| `verified_by`              | `uuid`                     | Có    | `NULL`               | FK `users(id)`; **nội bộ**                                                   |
| `expires_at`               | `timestamptz`              | Có    | `NULL`               | `verified_at + TTL`                                                          |
| `needs_verification_since` | `timestamptz`              | Có    | `NULL`               | Set khi vào NEEDS_VERIFICATION                                               |
| `rejection_reason_code`    | `text`                     | Có    | `NULL`               | Mã lý do từ chối gần nhất                                                    |
| `rejection_note`           | `text`                     | Có    | `NULL`               |                                                                              |
| `archived_reason`          | `text`                     | Có    | `NULL`               | `TTL_EXPIRED`, `SUPPLY_STOPPED`, `DUPLICATE`, `POLICY`, `OTHER`              |
| `seo_title`                | `text`                     | Có    | `NULL`               | ≤ 70 ký tự                                                                   |
| `seo_description`          | `text`                     | Có    | `NULL`               | ≤ 160 ký tự                                                                  |
| `og_image_url`             | `text`                     | Có    | `NULL`               | URL CDN                                                                      |
| `view_count`               | `bigint`                   | Không | `0`                  | Tăng không đồng bộ                                                           |
| `lead_count`               | `integer`                  | Không | `0`                  | Đếm lead không spam                                                          |
| `version`                  | `integer`                  | Không | `1`                  | Optimistic locking                                                           |
| `previous_listing_id`      | `uuid`                     | Có    | `NULL`               | Khi tạo lại từ ARCHIVED                                                      |
| `search_vector`            | `tsvector`                 | Có    | Generated            | Cho FTS                                                                      |
| `created_by`               | `uuid`                     | Không | —                    | FK `users(id)`                                                               |
| `updated_by`               | `uuid`                     | Có    | `NULL`               | FK `users(id)`                                                               |
| `created_at`               | `timestamptz`              | Không | `now()`              |                                                                              |
| `updated_at`               | `timestamptz`              | Không | `now()`              | Trigger                                                                      |
| `deleted_at`               | `timestamptz`              | Có    | `NULL`               |                                                                              |

**Enum `listings_status_enum`:** `DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `REJECTED`, `NEEDS_VERIFICATION`, `PAUSED`, `RENTED_SOLD`, `ARCHIVED`.

**Enum `listings_type_enum`:** `RENT`, `SALE`.

**Enum `listings_category_enum`:** `BOARDING_ROOM`, `APARTMENT_HOUSE`, `COMMERCIAL_SPACE`, `SALE_TRANSFER`.

**Enum `listings_price_unit_enum`:** `PER_MONTH`, `PER_MONTH_PER_PERSON`, `TOTAL`, `PER_M2`.

**Generated column FTS:**

```sql
ALTER TABLE listings
ADD COLUMN search_vector tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('simple', unaccent(coalesce(title, ''))), 'A')
  || setweight(to_tsvector('simple', unaccent(coalesce(public_address, ''))), 'B')
  || setweight(to_tsvector('simple', unaccent(coalesce(description, ''))), 'C')
) STORED;
```

> Dùng cấu hình `simple` + `unaccent` để tránh phụ thuộc dictionary tiếng Việt chưa đầy đủ. Tìm kiếm không dấu hoạt động vì `unaccent` chuẩn hóa cả hai phía.

**Ràng buộc & index:**

```sql
CREATE UNIQUE INDEX uq_listings_code ON listings (code);
CREATE UNIQUE INDEX uq_listings_province_slug
  ON listings (province_id, slug) WHERE deleted_at IS NULL;

-- BR-03: một unit chỉ có một tin RENT đang hiệu lực
CREATE UNIQUE INDEX uq_listings_active_rent_per_unit
  ON listings (unit_id)
  WHERE listing_type = 'RENT'
    AND status IN ('PUBLISHED', 'NEEDS_VERIFICATION')
    AND deleted_at IS NULL;

-- Một property chỉ có một tin SALE cấp property đang hiệu lực
CREATE UNIQUE INDEX uq_listings_active_sale_per_property
  ON listings (property_id)
  WHERE listing_type = 'SALE'
    AND unit_id IS NULL
    AND status IN ('PUBLISHED', 'NEEDS_VERIFICATION')
    AND deleted_at IS NULL;

CREATE INDEX idx_listings_public_feed
  ON listings (province_id, status, published_at DESC)
  WHERE deleted_at IS NULL AND status = 'PUBLISHED';
CREATE INDEX idx_listings_status_expires
  ON listings (status, expires_at)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_listings_area_status
  ON listings (province_id, district_id, ward_id, status)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_listings_type_category
  ON listings (listing_type, property_category, status);
CREATE INDEX idx_listings_price
  ON listings (price_amount) WHERE deleted_at IS NULL AND status = 'PUBLISHED';
CREATE INDEX idx_listings_area_m2
  ON listings (area_m2) WHERE deleted_at IS NULL AND status = 'PUBLISHED';
CREATE INDEX idx_listings_location
  ON listings USING GIST (public_location) WHERE status = 'PUBLISHED';
CREATE INDEX idx_listings_search
  ON listings USING GIN (search_vector);
CREATE INDEX idx_listings_title_trgm
  ON listings USING GIN (title gin_trgm_ops);
CREATE INDEX idx_listings_featured
  ON listings (is_featured, published_at DESC)
  WHERE status = 'PUBLISHED' AND deleted_at IS NULL;

ALTER TABLE listings ADD CONSTRAINT ck_listings_rent_unit
  CHECK (listing_type <> 'RENT' OR unit_id IS NOT NULL);
ALTER TABLE listings ADD CONSTRAINT ck_listings_price
  CHECK (price_amount IS NULL OR price_amount >= 0);
ALTER TABLE listings ADD CONSTRAINT ck_listings_area
  CHECK (area_m2 > 0);
ALTER TABLE listings ADD CONSTRAINT ck_listings_radius
  CHECK (public_radius_m BETWEEN 100 AND 200);
ALTER TABLE listings ADD CONSTRAINT ck_listings_slug_format
  CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 90);
ALTER TABLE listings ADD CONSTRAINT ck_listings_title_length
  CHECK (length(title) BETWEEN 10 AND 200);
ALTER TABLE listings ADD CONSTRAINT ck_listings_description_length
  CHECK (length(description) BETWEEN 50 AND 5000);
ALTER TABLE listings ADD CONSTRAINT ck_listings_published_dates
  CHECK (
    status <> 'PUBLISHED'
    OR (verified_at IS NOT NULL AND expires_at IS NOT NULL AND expires_at > verified_at)
  );
ALTER TABLE listings ADD CONSTRAINT ck_listings_needs_verification_since
  CHECK (
    (status = 'NEEDS_VERIFICATION' AND needs_verification_since IS NOT NULL)
    OR (status <> 'NEEDS_VERIFICATION')
  );
ALTER TABLE listings ADD CONSTRAINT ck_listings_price_null_rule
  CHECK (
    price_amount IS NOT NULL
    OR (property_category = 'COMMERCIAL_SPACE' AND price_note = 'Thương lượng')
  );
```

**Trigger đồng bộ địa chỉ/tọa độ từ property (defense in depth):**

```sql
CREATE OR REPLACE FUNCTION sync_listing_public_location()
RETURNS trigger AS $$
BEGIN
  SELECT public_location, public_address, province_id, district_id, ward_id
    INTO NEW.public_location, NEW.public_address, NEW.province_id, NEW.district_id, NEW.ward_id
  FROM properties
  WHERE id = NEW.property_id;

  IF NEW.public_location IS NULL THEN
    RAISE EXCEPTION 'PROPERTY_PUBLIC_LOCATION_MISSING';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_listings_sync_location
BEFORE INSERT OR UPDATE OF property_id ON listings
FOR EACH ROW EXECUTE FUNCTION sync_listing_public_location();
```

Service vẫn phải set tường minh; trigger chỉ là lưới an toàn.

### 7.2. `rental_listing_details` (1-1 với listing RENT)

| Cột                           | Kiểu                           | Null  | Mặc định      | Ghi chú                                         |
| ----------------------------- | ------------------------------ | ----- | ------------- | ----------------------------------------------- |
| `listing_id`                  | `uuid`                         | Không | —             | PK, FK `listings(id)` ON DELETE CASCADE         |
| `electricity_price`           | `integer`                      | Có    | `NULL`        | VND/kWh; snapshot                               |
| `electricity_billing_mode`    | `rental_electricity_mode_enum` | Không | `'METER'`     | `METER`, `STATE_RATE`, `INCLUDED`, `PER_PERSON` |
| `water_price`                 | `integer`                      | Có    | `NULL`        | VND/m³                                          |
| `water_billing_mode`          | `rental_water_mode_enum`       | Không | `'METER'`     | `METER`, `PER_PERSON`, `INCLUDED`               |
| `water_price_per_person`      | `integer`                      | Có    | `NULL`        |                                                 |
| `internet_fee`                | `integer`                      | Không | `0`           |                                                 |
| `parking_fee`                 | `integer`                      | Không | `0`           |                                                 |
| `service_fee`                 | `integer`                      | Không | `0`           |                                                 |
| `garbage_fee`                 | `integer`                      | Không | `0`           |                                                 |
| `deposit_months`              | `numeric(4,2)`                 | Có    | `NULL`        |                                                 |
| `min_lease_months`            | `smallint`                     | Không | `6`           | ≥ 1                                             |
| `max_occupants`               | `smallint`                     | Không | `2`           | ≥ 1                                             |
| `curfew_time`                 | `time`                         | Có    | `NULL`        | Giờ đóng cửa; null = không giới hạn             |
| `allow_foreigners`            | `boolean`                      | Không | `false`       |                                                 |
| `allow_pets`                  | `boolean`                      | Không | `false`       |                                                 |
| `allow_cooking`               | `boolean`                      | Không | `false`       |                                                 |
| `allow_business_registration` | `boolean`                      | Không | `false`       |                                                 |
| `has_private_wc`              | `boolean`                      | Không | `false`       |                                                 |
| `has_balcony`                 | `boolean`                      | Không | `false`       |                                                 |
| `has_window`                  | `boolean`                      | Không | `false`       |                                                 |
| `has_mezzanine`               | `boolean`                      | Không | `false`       | Gác lửng                                        |
| `parking_type`                | `rental_parking_enum`          | Không | `'MOTORBIKE'` | `MOTORBIKE`, `CAR`, `NONE`                      |
| `room_condition`              | `rental_condition_enum`        | Không | `'NORMAL'`    | `NEW`, `GOOD`, `NORMAL`, `NEEDS_RENOVATION`     |
| `handover_date`               | `date`                         | Có    | `NULL`        | Ngày có thể vào ở                               |
| `amenities`                   | `jsonb`                        | Không | `'{}'`        | Snapshot tiện ích                               |
| `furniture`                   | `jsonb`                        | Không | `'{}'`        | Danh sách nội thất                              |
| `note`                        | `text`                         | Có    | `NULL`        | Ghi chú công khai thêm                          |

**Check:** các phí ≥ 0; `min_lease_months >= 1`; `max_occupants >= 1`.

**Index:** `idx_rental_details_electricity (electricity_price)` không cần; GIN `amenities`, GIN `furniture`.

### 7.3. `sale_listing_details` (1-1 với listing SALE)

| Cột                      | Kiểu                     | Null  | Mặc định    | Ghi chú                                                  |
| ------------------------ | ------------------------ | ----- | ----------- | -------------------------------------------------------- |
| `listing_id`             | `uuid`                   | Không | —           | PK, FK `listings(id)` ON DELETE CASCADE                  |
| `land_area_m2`           | `numeric(10,2)`          | Có    | `NULL`      | Diện tích đất                                            |
| `floor_area_m2`          | `numeric(10,2)`          | Có    | `NULL`      | Diện tích sàn                                            |
| `frontage_m`             | `numeric(5,2)`           | Có    | `NULL`      | Bề ngang                                                 |
| `alley_width_m`          | `numeric(4,2)`           | Có    | `NULL`      |                                                          |
| `direction`              | `sale_direction_enum`    | Không | `'UNKNOWN'` | `N`, `S`, `E`, `W`, `NE`, `NW`, `SE`, `SW`, `UNKNOWN`    |
| `legal_status`           | `sale_legal_status_enum` | Không | —           | Xem dưới                                                 |
| `planning_status`        | `sale_planning_enum`     | Không | `'UNKNOWN'` | `CLEAR`, `PLANNED`, `CHECKING`, `UNKNOWN`                |
| `floors`                 | `smallint`               | Có    | `NULL`      | ≥ 0                                                      |
| `bedrooms`               | `smallint`               | Có    | `NULL`      |                                                          |
| `bathrooms`              | `smallint`               | Có    | `NULL`      |                                                          |
| `handover_status`        | `sale_handover_enum`     | Không | `'READY'`   | `READY`, `RENOVATING`, `BUILT_TO_ORDER`                  |
| `commission_type`        | `commission_type_enum`   | Có    | `NULL`      | Ghi đè cho tin SALE; `NULL` = kế thừa property → partner |
| `commission_value`       | `numeric(14,2)`          | Có    | `NULL`      | % hoặc VND theo type                                     |
| `commission_months`      | `numeric(4,2)`           | Có    | `NULL`      | Chỉ dùng khi môi giới thuê dài hạn quy đổi sang SALE     |
| `co_brokerage`           | `boolean`                | Không | `false`     | Có môi giới hợp tác                                      |
| `transfer_fee_bearer`    | `sale_fee_bearer_enum`   | Không | `'BUYER'`   | `BUYER`, `SELLER`, `SPLIT`                               |
| `remaining_lease_months` | `integer`                | Có    | `NULL`      | Cho sang nhượng                                          |
| `includes_equipment`     | `boolean`                | Không | `false`     |                                                          |
| `includes_inventory`     | `boolean`                | Không | `false`     |                                                          |
| `price_per_m2`           | `bigint`                 | Có    | `NULL`      | Tính sẵn để lọc/sắp xếp                                  |
| `note`                   | `text`                   | Có    | `NULL`      |                                                          |

**Enum `sale_legal_status_enum`:** `SO_HONG`, `SO_DO`, `GIAY_TAY`, `DANG_CHO_SO`, `HOP_DONG_MUA_BAN`, `VI_BANG`, `UNKNOWN`.

**Enum `sale_direction_enum`:** `N`, `S`, `E`, `W`, `NE`, `NW`, `SE`, `SW`, `UNKNOWN`.

**Enum `sale_planning_enum`:** `CLEAR`, `PLANNED`, `CHECKING`, `UNKNOWN`.

**Enum `sale_handover_enum`:** `READY`, `RENOVATING`, `BUILT_TO_ORDER`.

**Enum `sale_fee_bearer_enum`:** `BUYER`, `SELLER`, `SPLIT`.

**Check:** diện tích ≥ 0; commission 0–100; `price_per_m2 >= 0`; nếu `legal_status IN ('GIAY_TAY','VI_BANG','DANG_CHO_SO')` thì listing phải có cờ cảnh báo công khai (service set `legalWarning = true` trong DTO, không lưu cột riêng).

**Index:** `idx_sale_details_legal (legal_status)`, `idx_sale_details_direction (direction)`, `idx_sale_details_price_m2 (price_per_m2)`.

### 7.4. `listing_slug_history`

| Cột           | Kiểu          | Null  | Ghi chú             |
| ------------- | ------------- | ----- | ------------------- |
| `id`          | `uuid`        | Không | PK                  |
| `listing_id`  | `uuid`        | Không | FK `listings(id)`   |
| `province_id` | `uuid`        | Không | Để unique theo tỉnh |
| `slug`        | `text`        | Không | Slug cũ             |
| `created_at`  | `timestamptz` | Không |                     |

Unique `(province_id, slug)`. Dùng để redirect 301 khi slug đổi (BR-21). Không cho tái sử dụng slug cũ cho listing khác trong cùng tỉnh.

## 8. Nhóm bảng: Media

### 8.1. `media_assets`

Bảng đa hình (polymorphic) cho mọi tệp: ảnh, video, giấy tờ.

| Cột                 | Kiểu                    | Null  | Mặc định             | Ràng buộc / ghi chú                                                                            |
| ------------------- | ----------------------- | ----- | -------------------- | ---------------------------------------------------------------------------------------------- |
| `id`                | `uuid`                  | Không | `uuid_generate_v7()` | PK                                                                                             |
| `owner_type`        | `media_owner_type_enum` | Không | —                    | `LISTING`, `PROPERTY`, `UNIT`, `PARTNER`, `USER`                                               |
| `owner_id`          | `uuid`                  | Không | —                    | Không FK (đa hình); service kiểm tra tồn tại                                                   |
| `bucket`            | `media_bucket_enum`     | Không | —                    | `PUBLIC`, `PRIVATE`                                                                            |
| `is_private`        | `boolean`               | Không | `false`              | Phải khớp `bucket`                                                                             |
| `storage_key`       | `text`                  | Không | —                    | Unique; không bao giờ trả ra ngoài                                                             |
| `cdn_url`           | `text`                  | Có    | `NULL`               | Chỉ với PUBLIC, sau khi READY                                                                  |
| `kind`              | `media_kind_enum`       | Không | —                    | `IMAGE`, `VIDEO`, `DOCUMENT`                                                                   |
| `role`              | `media_role_enum`       | Không | —                    | `COVER`, `GALLERY`, `VIDEO_REVIEW`, `LEGAL_DOC`, `CONTRACT`, `ID_CARD`, `FLOOR_PLAN`, `AVATAR` |
| `mime_type`         | `varchar(100)`          | Không | —                    | Whitelist theo kind                                                                            |
| `size_bytes`        | `bigint`                | Không | —                    | > 0                                                                                            |
| `width`             | `integer`               | Có    | `NULL`               | Ảnh/video                                                                                      |
| `height`            | `integer`               | Có    | `NULL`               |                                                                                                |
| `duration_sec`      | `numeric(6,2)`          | Có    | `NULL`               | Video ≤ 60                                                                                     |
| `checksum_sha256`   | `char(64)`              | Có    | `NULL`               | Chống trùng/kiểm tra toàn vẹn                                                                  |
| `variants`          | `jsonb`                 | Không | `'{}'`               | Map variant → URL/kích thước                                                                   |
| `watermark_applied` | `boolean`               | Không | `false`              | Public bắt buộc true khi READY                                                                 |
| `status`            | `media_status_enum`     | Không | `'UPLOADING'`        | `UPLOADING`, `PROCESSING`, `READY`, `FAILED`                                                   |
| `processing_error`  | `text`                  | Có    | `NULL`               | Mã lỗi, không stack                                                                            |
| `sort_order`        | `integer`               | Không | `0`                  |                                                                                                |
| `alt_text`          | `text`                  | Có    | `NULL`               | SEO/accessibility                                                                              |
| `created_by`        | `uuid`                  | Không | —                    | FK `users(id)`                                                                                 |
| `created_at`        | `timestamptz`           | Không | `now()`              |                                                                                                |
| `updated_at`        | `timestamptz`           | Không | `now()`              | Trigger                                                                                        |
| `deleted_at`        | `timestamptz`           | Có    | `NULL`               |                                                                                                |

**Ràng buộc:**

```sql
CREATE UNIQUE INDEX uq_media_assets_storage_key ON media_assets (storage_key);
CREATE INDEX idx_media_assets_owner
  ON media_assets (owner_type, owner_id, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX idx_media_assets_status ON media_assets (status);
CREATE INDEX idx_media_assets_private
  ON media_assets (owner_type, owner_id) WHERE is_private = true;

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
```

**Cấu trúc `variants` jsonb:**

```json
{
  "thumb": {
    "url": "https://media.domain.com/listings/.../thumb/abc.webp",
    "width": 400,
    "height": 300,
    "format": "webp",
    "bytes": 28450
  },
  "detail": {
    "url": "https://media.domain.com/listings/.../detail/abc.webp",
    "width": 1200,
    "height": 900,
    "format": "webp",
    "bytes": 148220
  },
  "og": {
    "url": "https://media.domain.com/listings/.../og/abc.jpg",
    "width": 1200,
    "height": 630,
    "format": "jpeg",
    "bytes": 96210
  }
}
```

Video có thêm `poster` và `mp4`. Không lưu `storage_key` trong `variants`; chỉ URL CDN.

**Quy tắc:**

- `owner_type = PARTNER` và `role IN ('LEGAL_DOC','CONTRACT','ID_CARD')` bắt buộc `bucket = PRIVATE`.
- `owner_type = LISTING` và `role IN ('COVER','GALLERY','VIDEO_REVIEW')` bắt buộc `bucket = PUBLIC`.
- Khi xóa mềm media public: xóa object CDN sau 24h (job), giữ bản ghi để audit.
- Không cho `role = COVER` nhiều hơn 1 media READY trên mỗi listing; service đảm bảo, thêm partial unique index:

```sql
CREATE UNIQUE INDEX uq_media_assets_single_cover
  ON media_assets (owner_type, owner_id)
  WHERE role = 'COVER' AND status = 'READY' AND deleted_at IS NULL;
```

---

## 9. Nhóm bảng: Kiểm duyệt

### 9.1. `moderation_logs`

| Cột           | Kiểu                     | Null  | Mặc định             | Ghi chú                         |
| ------------- | ------------------------ | ----- | -------------------- | ------------------------------- |
| `id`          | `uuid`                   | Không | `uuid_generate_v7()` | PK                              |
| `listing_id`  | `uuid`                   | Không | —                    | FK `listings(id)`               |
| `action`      | `moderation_action_enum` | Không | —                    | Xem dưới                        |
| `from_status` | `listings_status_enum`   | Có    | `NULL`               |                                 |
| `to_status`   | `listings_status_enum`   | Không | —                    |                                 |
| `reason_code` | `text`                   | Có    | `NULL`               | Bắt buộc với REJECT             |
| `note`        | `text`                   | Có    | `NULL`               |                                 |
| `actor_id`    | `uuid`                   | Có    | `NULL`               | FK `users(id)`; null nếu system |
| `actor_role`  | `text`                   | Có    | `NULL`               | Snapshot role tại thời điểm     |
| `is_system`   | `boolean`                | Không | `false`              |                                 |
| `ip`          | `inet`                   | Có    | `NULL`               |                                 |
| `request_id`  | `text`                   | Có    | `NULL`               |                                 |
| `created_at`  | `timestamptz`            | Không | `now()`              |                                 |

**Enum `moderation_action_enum`:** `SUBMIT`, `APPROVE`, `REJECT`, `REQUEST_CHANGES`, `UNPUBLISH`, `REPUBLISH`, `AUTO_EXPIRE`, `REVERIFY`, `AUTO_ARCHIVE`, `AUTO_SOLD_OUT`, `ARCHIVE`, `REOPEN`.

**Index:** `idx_moderation_logs_listing (listing_id, created_at DESC)`, `idx_moderation_logs_action (action, created_at DESC)`, `idx_moderation_logs_actor (actor_id, created_at DESC)`.

**Bất biến:**

- Không UPDATE/DELETE: trigger `prevent_modification()`.
- `REJECT` bắt buộc `reason_code`; `OTHER` bắt buộc `note` ≥ 20 ký tự (service + CHECK mềm).
- `APPROVE` phải có `actor_id <> (SELECT created_by FROM listings WHERE id = listing_id)` — service chặn; thêm trigger kiểm tra cứng:

```sql
CREATE OR REPLACE FUNCTION prevent_self_approval()
RETURNS trigger AS $$
DECLARE
  creator uuid;
BEGIN
  IF NEW.action = 'APPROVE' THEN
    SELECT created_by INTO creator FROM listings WHERE id = NEW.listing_id;
    IF creator IS NOT NULL AND creator = NEW.actor_id THEN
      RAISE EXCEPTION 'SELF_APPROVAL_FORBIDDEN';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_moderation_logs_self_approval
BEFORE INSERT ON moderation_logs
FOR EACH ROW EXECUTE FUNCTION prevent_self_approval();
```

- Dual approval cho SALE ≥ 10 tỷ: service đếm `APPROVE` trong 24h gần nhất; cần 2 actor khác nhau, khác creator.

---

## 10. Nhóm bảng: Lead & chăm sóc khách

### 10.1. `leads`

| Cột                         | Kiểu                    | Null  | Mặc định             | Ràng buộc / ghi chú                                                                         |
| --------------------------- | ----------------------- | ----- | -------------------- | ------------------------------------------------------------------------------------------- |
| `id`                        | `uuid`                  | Không | `uuid_generate_v7()` | PK                                                                                          |
| `code`                      | `varchar(20)`           | Không | —                    | Unique; `LD-YYMMDD-XXXX` (base32, không dễ đoán)                                            |
| `listing_id`                | `uuid`                  | Không | —                    | FK `listings(id)`                                                                           |
| `property_id`               | `uuid`                  | Không | —                    | FK `properties(id)`; snapshot                                                               |
| `unit_id`                   | `uuid`                  | Có    | `NULL`               | FK `property_units(id)`                                                                     |
| `customer_name`             | `text`                  | Không | —                    | 2–80 ký tự                                                                                  |
| `customer_phone_hash`       | `text`                  | Không | —                    | HMAC-SHA256; chống trùng                                                                    |
| `customer_phone_encrypted`  | `text`                  | Không | —                    | AES-256-GCM                                                                                 |
| `customer_phone_last4`      | `varchar(4)`            | Không | —                    | Hiển thị mask                                                                               |
| `customer_email_encrypted`  | `text`                  | Có    | `NULL`               |                                                                                             |
| `preferred_contact_channel` | `lead_channel_enum`     | Không | `'PHONE'`            | `PHONE`, `ZALO`, `SMS`                                                                      |
| `message`                   | `text`                  | Có    | `NULL`               | ≤ 1.000 ký tự; đã loại SĐT                                                                  |
| `desired_viewing_at`        | `timestamptz`           | Có    | `NULL`               |                                                                                             |
| `status`                    | `leads_status_enum`     | Không | `'NEW'`              | Xem dưới                                                                                    |
| `source`                    | `leads_source_enum`     | Không | `'WEBSITE'`          | `WEBSITE`, `ZALO`, `FACEBOOK`, `PHONE`, `REFERRAL`, `WALK_IN`, `OTHER`                      |
| `province_id`               | `uuid`                  | Không | —                    | FK `provinces(id)`; snapshot                                                                |
| `district_id`               | `uuid`                  | Có    | `NULL`               |                                                                                             |
| `claimed_by`                | `uuid`                  | Có    | `NULL`               | FK `users(id)`                                                                              |
| `claimed_at`                | `timestamptz`           | Có    | `NULL`               |                                                                                             |
| `claim_expires_at`          | `timestamptz`           | Có    | `NULL`               | Mặc định `claimed_at + 24h`                                                                 |
| `first_contacted_at`        | `timestamptz`           | Có    | `NULL`               |                                                                                             |
| `viewing_scheduled_at`      | `timestamptz`           | Có    | `NULL`               |                                                                                             |
| `viewing_completed_at`      | `timestamptz`           | Có    | `NULL`               |                                                                                             |
| `closed_at`                 | `timestamptz`           | Có    | `NULL`               |                                                                                             |
| `closed_reason`             | `text`                  | Có    | `NULL`               |                                                                                             |
| `lost_reason`               | `lead_lost_reason_enum` | Có    | `NULL`               | Xem dưới                                                                                    |
| `deal_value`                | `bigint`                | Có    | `NULL`               | Giá trị chốt (tháng hoặc tổng)                                                              |
| `expected_commission`       | `bigint`                | Có    | `NULL`               | Hoa hồng dự kiến tại thời điểm claim, tính từ `commission_type`/`commission_value` hiệu lực |
| `actual_commission`         | `bigint`                | Có    | `NULL`               | Hoa hồng thực nhận khi `CLOSED_WON`; do Admin/Moderator xác nhận, ghi audit `LEAD_CLOSED`   |
| `commission_basis`          | `jsonb`                 | Không | `'{}'`               | Snapshot cách tính: `{ type, value, minAmount, baseAmount, source: 'PROPERTY'               | 'PARTNER' | 'DEFAULT' }` |
| `duplicate_of_lead_id`      | `uuid`                  | Có    | `NULL`               | FK `leads(id)`                                                                              |
| `utm`                       | `jsonb`                 | Không | `'{}'`               | `source`, `medium`, `campaign`, `term`, `content`                                           |
| `ip_hash`                   | `text`                  | Có    | `NULL`               | HMAC IP; không lưu IP thô                                                                   |
| `user_agent`                | `text`                  | Có    | `NULL`               | Cắt 500 ký tự                                                                               |
| `created_at`                | `timestamptz`           | Không | `now()`              |                                                                                             |
| `updated_at`                | `timestamptz`           | Không | `now()`              | Trigger                                                                                     |

**Enum `leads_status_enum`:** `NEW`, `CLAIMED`, `CONTACTED`, `VIEWING_SCHEDULED`, `VIEWING_DONE`, `CLOSED_WON`, `CLOSED_LOST`, `DUPLICATE`, `SPAM`.

> `RELEASED` là **hành động**, không phải trạng thái lưu: khi nhả/hết hạn claim, lead trở về `NEW`, `claimed_by = NULL`, và ghi `lead_activities` type `RELEASED`.

**Enum `lead_lost_reason_enum`:** `NO_RESPONSE`, `NO_DEMAND`, `PRICE_TOO_HIGH`, `LOCATION_UNSUITABLE`, `RENTED_BY_OTHER`, `DUPLICATE`, `SPAM`, `OTHER`.

**Ràng buộc & index:**

```sql
CREATE UNIQUE INDEX uq_leads_code ON leads (code);
CREATE INDEX idx_leads_queue
  ON leads (province_id, created_at ASC)
  WHERE status = 'NEW';
CREATE INDEX idx_leads_claimed
  ON leads (claimed_by, claim_expires_at)
  WHERE claimed_by IS NOT NULL AND status IN ('CLAIMED','CONTACTED','VIEWING_SCHEDULED');
CREATE INDEX idx_leads_listing ON leads (listing_id, created_at DESC);
CREATE INDEX idx_leads_phone_listing
  ON leads (customer_phone_hash, listing_id, created_at DESC);
CREATE INDEX idx_leads_status_closed
  ON leads (status, closed_at DESC) WHERE status IN ('CLOSED_WON','CLOSED_LOST');

ALTER TABLE leads ADD CONSTRAINT ck_leads_claim_consistency
  CHECK (
    (status IN ('CLAIMED','CONTACTED','VIEWING_SCHEDULED')
      AND claimed_by IS NOT NULL AND claimed_at IS NOT NULL AND claim_expires_at IS NOT NULL)
    OR (status NOT IN ('CLAIMED','CONTACTED','VIEWING_SCHEDULED'))
  );
ALTER TABLE leads ADD CONSTRAINT ck_leads_closed_at
  CHECK (
    (status IN ('CLOSED_WON','CLOSED_LOST') AND closed_at IS NOT NULL)
    OR (status NOT IN ('CLOSED_WON','CLOSED_LOST'))
  );
ALTER TABLE leads ADD CONSTRAINT ck_leads_lost_reason
  CHECK (
    (status = 'CLOSED_LOST' AND lost_reason IS NOT NULL)
    OR (status <> 'CLOSED_LOST')
  );
ALTER TABLE leads ADD CONSTRAINT ck_leads_deal_value
  CHECK (deal_value IS NULL OR deal_value >= 0);
ALTER TABLE leads ADD CONSTRAINT ck_leads_phone_last4
  CHECK (customer_phone_last4 ~ '^[0-9]{4}$');
```

**Bất biến nghiệp vụ:**

- `NEW` không có `claimed_by`.
- Chỉ một người claim tại một thời điểm (service dùng `SELECT ... FOR UPDATE`).
- `claim_expires_at = claimed_at + interval '24 hours'`.
- `CLOSED_WON` bắt buộc đã qua `CONTACTED` (kiểm tra trong service dựa trên activities).
- Không xóa cứng; ẩn danh hóa sau 24 tháng (BR-19).

### 10.2. `lead_activities`

| Cột          | Kiểu                      | Null  | Mặc định             | Ghi chú                                                    |
| ------------ | ------------------------- | ----- | -------------------- | ---------------------------------------------------------- |
| `id`         | `uuid`                    | Không | `uuid_generate_v7()` | PK                                                         |
| `lead_id`    | `uuid`                    | Không | —                    | FK `leads(id)`                                             |
| `actor_id`   | `uuid`                    | Có    | `NULL`               | FK `users(id)`; null nếu system                            |
| `actor_role` | `text`                    | Có    | `NULL`               | Snapshot                                                   |
| `type`       | `lead_activity_type_enum` | Không | —                    | Xem dưới                                                   |
| `content`    | `text`                    | Có    | `NULL`               | Nội dung ghi chú/kết quả                                   |
| `metadata`   | `jsonb`                   | Không | `'{}'`               | `{ fromStatus, toStatus, channel, viewingAt, lostReason }` |
| `is_system`  | `boolean`                 | Không | `false`              |                                                            |
| `created_at` | `timestamptz`             | Không | `now()`              |                                                            |

**Enum `lead_activity_type_enum`:** `CREATED`, `CLAIMED`, `RELEASED`, `CONTACTED`, `VIEWING_SCHEDULED`, `VIEWING_COMPLETED`, `NOTE`, `STATUS_CHANGED`, `CLOSED`, `REVEALED_CONTACT`, `DUPLICATE_MARKED`, `SPAM_MARKED`.

**Index:** `idx_lead_activities_lead (lead_id, created_at DESC)`, `idx_lead_activities_actor (actor_id, created_at DESC)`.

**Bất biến:** append-only; trigger chặn UPDATE/DELETE. Không chứa SĐT thật trong `content`/`metadata` (dùng `REVEALED_CONTACT` + `contact_reveals`).

### 10.3. `contact_reveals`

Bảng phi chuẩn hóa để kiểm soát hạn mức và báo cáo nhanh; **canonical audit vẫn nằm ở `audit_logs`**.

| Cột          | Kiểu          | Null  | Ghi chú                                                              |
| ------------ | ------------- | ----- | -------------------------------------------------------------------- |
| `id`         | `uuid`        | Không | PK                                                                   |
| `lead_id`    | `uuid`        | Không | FK `leads(id)`                                                       |
| `actor_id`   | `uuid`        | Không | FK `users(id)`                                                       |
| `partner_id` | `uuid`        | Không | FK `partners(id)`                                                    |
| `fields`     | `text[]`      | Không | Tập con `OWNER_PHONE`, `BROKER_PHONE`, `EXACT_ADDRESS`, `COMMISSION` |
| `reason`     | `text`        | Không | ≥ 10 ký tự                                                           |
| `ip`         | `inet`        | Có    |                                                                      |
| `user_agent` | `text`        | Có    |                                                                      |
| `request_id` | `text`        | Có    |                                                                      |
| `created_at` | `timestamptz` | Không |                                                                      |

**Index:** `idx_contact_reveals_actor_time (actor_id, created_at DESC)`, `idx_contact_reveals_lead (lead_id, created_at DESC)`, `idx_contact_reveals_partner (partner_id, created_at DESC)`.

**Check:**

```sql
ALTER TABLE contact_reveals ADD CONSTRAINT ck_contact_reveals_fields
  CHECK (
    fields <@ ARRAY['OWNER_PHONE','BROKER_PHONE','EXACT_ADDRESS','COMMISSION']::text[]
    AND array_length(fields, 1) >= 1
  );
ALTER TABLE contact_reveals ADD CONSTRAINT ck_contact_reveals_reason
  CHECK (length(reason) >= 10);
```

**Quy tắc:** insert trong cùng transaction với `audit_logs`; nếu một trong hai fail → rollback toàn bộ. Không cho sửa/xóa.

### 10.4. Chính sách hoa hồng (Quyết định D-04 — 17/11/2026)

Hoa hồng là dữ liệu **nội bộ tuyệt đối**. Không xuất hiện trong bất kỳ DTO public, log, hay JSON-LD.

**Enum `commission_type_enum`:** `PERCENT_FIRST_MONTH` (% tiền thuê tháng đầu), `PERCENT_TOTAL` (% tổng giá trị giao dịch), `FIXED_AMOUNT` (số tiền cố định VND).

**Thứ tự phân giải (override từ cụ thể đến mặc định):**

1. `sale_listing_details.commission_type/commission_value` (chỉ tin SALE).
2. `properties.commission_type/commission_value` (override theo tài sản).
3. `partners.commission_type/commission_value` (thỏa thuận riêng với chủ nhà/môi giới).
4. Mặc định theo `property_category` trong bảng dưới.

**Mức mặc định:**

| Dòng sản phẩm      | `commission_type`     | `commission_value`                                 | `commission_min_amount` | Ghi chú                                                          |
| ------------------ | --------------------- | -------------------------------------------------- | ----------------------- | ---------------------------------------------------------------- |
| `BOARDING_ROOM`    | `PERCENT_FIRST_MONTH` | `50`                                               | `500000`                | 50% tháng đầu, tối thiểu 500.000 VND                             |
| `APARTMENT_HOUSE`  | `PERCENT_FIRST_MONTH` | `100` nếu `min_lease_months >= 12`, ngược lại `50` | `NULL`                  | Hợp đồng 6–11 tháng áp dụng 50%                                  |
| `COMMERCIAL_SPACE` | `PERCENT_FIRST_MONTH` | `100`                                              | `NULL`                  | Mặt bằng kinh doanh                                              |
| `SALE_TRANSFER`    | `PERCENT_TOTAL`       | `2`                                                | `NULL`                  | 2% tổng giá trị; có thể thay bằng `FIXED_AMOUNT` theo thỏa thuận |

**Công thức:**

```
PERCENT_FIRST_MONTH: round_to_1000(rent_price * value / 100), tối thiểu min_amount
PERCENT_TOTAL:       round_to_1000(deal_value * value / 100)
FIXED_AMOUNT:        value
```

- `expected_commission` tính tại thời điểm claim (snapshot vào `leads.commission_basis`).
- `actual_commission` chỉ ghi khi lead chuyển `CLOSED_WON`, do `ADMIN`/`MODERATOR` xác nhận; có audit `LEAD_CLOSED`.
- Không có hóa đơn điện tử ở giai đoạn 1–2; kế toán đối soát thủ công từ `actual_commission` (Quyết định D-03).

---

## 11. Nhóm bảng: Audit

### 11.1. `audit_logs`

| Cột              | Kiểu                | Null  | Mặc định             | Ghi chú                                                                     |
| ---------------- | ------------------- | ----- | -------------------- | --------------------------------------------------------------------------- |
| `id`             | `uuid`              | Không | `uuid_generate_v7()` | PK                                                                          |
| `actor_id`       | `uuid`              | Có    | `NULL`               | FK `users(id)`; null nếu system                                             |
| `actor_role`     | `text`              | Có    | `NULL`               | Snapshot                                                                    |
| `action`         | `audit_action_enum` | Không | —                    | Xem dưới                                                                    |
| `resource_type`  | `text`              | Không | —                    | `LISTING`, `PROPERTY`, `PARTNER`, `LEAD`, `USER`, `MEDIA`, `ROLE`, `CONFIG` |
| `resource_id`    | `uuid`              | Có    | `NULL`               |                                                                             |
| `target_user_id` | `uuid`              | Có    | `NULL`               | Khi hành động lên user/role                                                 |
| `reason`         | `text`              | Có    | `NULL`               | Bắt buộc với CONTACT_REVEAL, EXPORT, ROLE_ASSIGN                            |
| `ip`             | `inet`              | Có    | `NULL`               |                                                                             |
| `user_agent`     | `text`              | Có    | `NULL`               | Cắt 500 ký tự                                                               |
| `request_id`     | `text`              | Có    | `NULL`               |                                                                             |
| `before`         | `jsonb`             | Có    | `NULL`               | Snapshot trước (không chứa PII thô)                                         |
| `after`          | `jsonb`             | Có    | `NULL`               | Snapshot sau (không chứa PII thô)                                           |
| `prev_hash`      | `char(64)`          | Có    | `NULL`               | Hash bản ghi trước                                                          |
| `entry_hash`     | `char(64)`          | Không | —                    | SHA-256 của `prev_hash + payload`                                           |
| `created_at`     | `timestamptz`       | Không | `now()`              |                                                                             |

**Enum `audit_action_enum`:**

`AUTH_LOGIN`, `AUTH_LOGIN_FAILED`, `AUTH_LOGOUT`, `AUTH_2FA_ENABLED`, `AUTH_2FA_DISABLED`, `REFRESH_REUSE_DETECTED`, `PASSWORD_CHANGED`, `USER_CREATED`, `USER_UPDATED`, `USER_SUSPENDED`, `USER_REACTIVATED`, `ROLE_ASSIGNED`, `ROLE_REVOKED`, `PROVINCE_SCOPE_CHANGED`, `PARTNER_CREATED`, `PARTNER_UPDATED`, `PARTNER_DELETED`, `PROPERTY_CREATED`, `PROPERTY_UPDATED`, `PROPERTY_MERGED`, `LISTING_CREATED`, `LISTING_UPDATED`, `LISTING_SUBMITTED`, `LISTING_APPROVED`, `LISTING_REJECTED`, `LISTING_ARCHIVED`, `LISTING_REVERIFIED`, `CONTACT_REVEAL`, `PRIVATE_DOC_ACCESS`, `MEDIA_DELETED`, `LEAD_CLAIMED`, `LEAD_RELEASED`, `LEAD_CLOSED`, `PII_EXPORT`, `AUDIT_EXPORT`, `CONFIG_CHANGED`.

**Index:**

```sql
CREATE INDEX idx_audit_logs_actor ON audit_logs (actor_id, created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs (action, created_at DESC);
CREATE INDEX idx_audit_logs_resource ON audit_logs (resource_type, resource_id, created_at DESC);
CREATE INDEX idx_audit_logs_created ON audit_logs (created_at DESC);
CREATE INDEX idx_audit_logs_request ON audit_logs (request_id);
```

**Append-only:**

```sql
CREATE OR REPLACE FUNCTION prevent_modification()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AUDIT_LOG_IMMUTABLE';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_logs_no_update
BEFORE UPDATE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_modification();

CREATE TRIGGER trg_audit_logs_no_delete
BEFORE DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_modification();
```

**Hash chain:**

```sql
CREATE OR REPLACE FUNCTION compute_audit_entry_hash()
RETURNS trigger AS $$
DECLARE
  last_hash char(64);
  payload text;
BEGIN
  -- Serialize inserts để chuỗi hash nhất quán
  PERFORM pg_advisory_xact_lock(hashtext('audit_logs_chain'));

  SELECT entry_hash INTO last_hash
  FROM audit_logs
  ORDER BY created_at DESC, id DESC
  LIMIT 1;

  NEW.prev_hash := COALESCE(last_hash, repeat('0', 64));
  payload := NEW.prev_hash || '|' ||
             NEW.action::text || '|' ||
             COALESCE(NEW.actor_id::text, '') || '|' ||
             NEW.resource_type || '|' ||
             COALESCE(NEW.resource_id::text, '') || '|' ||
             COALESCE(NEW.reason, '') || '|' ||
             NEW.created_at::text;
  NEW.entry_hash := encode(digest(payload, 'sha256'), 'hex');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_logs_hash
BEFORE INSERT ON audit_logs
FOR EACH ROW EXECUTE FUNCTION compute_audit_entry_hash();
```

**Lưu ý vận hành:**

- Insert audit tuần tự do advisory lock; chấp nhận throughput ~vài trăm/giây. Nếu cần cao hơn, chuyển sang chuỗi hash theo partition/tháng (ghi ADR mới).
- `before`/`after` chỉ chứa ID và trường không nhạy cảm; không chứa SĐT, địa chỉ thật, token.
- Khi đạt > 5 triệu bản ghi, chuyển sang bảng partitioned theo tháng với PK `(id, created_at)`; API đọc theo `id` phải kèm khoảng `created_at`.

## 12. Chiến lược Index

### 12.1. Bảng tổng hợp index quan trọng

| Index                              | Bảng                     | Cột / biểu thức                                      | Loại           | Phục vụ                               |
| ---------------------------------- | ------------------------ | ---------------------------------------------------- | -------------- | ------------------------------------- |
| `idx_properties_exact_location`    | `properties`             | `exact_location`                                     | GiST           | Chống trùng 50m, kiểm tra khoảng cách |
| `idx_properties_public_location`   | `properties`             | `public_location`                                    | GiST           | Tìm quanh landmark (nguồn phụ)        |
| `idx_listings_location`            | `listings`               | `public_location` WHERE PUBLISHED                    | GiST           | Tìm quanh landmark, bản đồ            |
| `idx_landmarks_location`           | `landmarks`              | `location`                                           | GiST           | Tâm tìm kiếm                          |
| `idx_provinces_boundary`           | `provinces`              | `boundary`                                           | GiST           | Kiểm tra điểm rơi trên đất liền       |
| `idx_listings_search`              | `listings`               | `search_vector`                                      | GIN            | Full-text search                      |
| `idx_listings_title_trgm`          | `listings`               | `title gin_trgm_ops`                                 | GIN            | Tìm gần đúng / gợi ý                  |
| `idx_landmarks_aliases`            | `landmarks`              | `aliases`                                            | GIN            | Tìm landmark theo viết tắt            |
| `idx_landmarks_name_trgm`          | `landmarks`              | `name gin_trgm_ops`                                  | GIN            | Autocomplete landmark                 |
| `idx_property_units_amenities`     | `property_units`         | `amenities`                                          | GIN            | Lọc tiện ích                          |
| `idx_rental_details_amenities`     | `rental_listing_details` | `amenities`                                          | GIN            | Lọc tiện ích trên listing             |
| `idx_listings_public_feed`         | `listings`               | `(province_id, status, published_at DESC)`           | B-tree partial | Feed trang chủ                        |
| `idx_listings_price`               | `listings`               | `price_amount` WHERE PUBLISHED                       | B-tree         | Lọc/sắp xếp giá                       |
| `idx_listings_area_m2`             | `listings`               | `area_m2` WHERE PUBLISHED                            | B-tree         | Lọc diện tích                         |
| `idx_listings_type_category`       | `listings`               | `(listing_type, property_category, status)`          | B-tree         | Bộ lọc chính                          |
| `idx_listings_status_expires`      | `listings`               | `(status, expires_at)`                               | B-tree partial | Cron TTL                              |
| `uq_listings_active_rent_per_unit` | `listings`               | `unit_id` partial                                    | Unique         | BR-03                                 |
| `uq_listings_province_slug`        | `listings`               | `(province_id, slug)`                                | Unique partial | SEO                                   |
| `idx_leads_queue`                  | `leads`                  | `(province_id, created_at)` WHERE NEW                | B-tree partial | Hàng đợi lead                         |
| `idx_leads_claimed`                | `leads`                  | `(claimed_by, claim_expires_at)`                     | B-tree partial | Claim hết hạn                         |
| `idx_leads_phone_listing`          | `leads`                  | `(customer_phone_hash, listing_id, created_at DESC)` | B-tree         | Chống trùng lead                      |
| `idx_audit_logs_resource`          | `audit_logs`             | `(resource_type, resource_id, created_at DESC)`      | B-tree         | Truy vết                              |
| `idx_media_assets_owner`           | `media_assets`           | `(owner_type, owner_id, sort_order)`                 | B-tree partial | Gallery                               |
| `uq_media_assets_single_cover`     | `media_assets`           | `(owner_type, owner_id)` WHERE COVER READY           | Unique partial | 1 cover/tin                           |
| `uq_partners_phone_hash_active`    | `partners`               | `phone_hash`                                         | Unique partial | BR-05                                 |

### 12.2. Nguyên tắc đánh index

1. **Index theo truy vấn thật**, không theo cảm tính. Mỗi index phải có query hoặc job sử dụng.
2. **Composite index** đặt cột lọc đẳng thức trước, cột sắp xếp sau: `(province_id, status, published_at DESC)`.
3. **Partial index** cho tập dữ liệu nhỏ nhưng truy vấn thường xuyên: `WHERE status = 'PUBLISHED'`.
4. **GiST** cho hình học; **GIN** cho FTS/JSONB/array; **B-tree** cho so sánh và sắp xếp.
5. Không index cột có cardinality thấp đứng một mình (ví dụ `status`) trừ khi partial.
6. Theo dõi `pg_stat_user_indexes.idx_scan`; index không dùng sau 30 ngày → xem xét bỏ.
7. Index làm chậm ghi; bảng `listings` ưu tiên đọc nên chấp nhận nhiều index hơn `audit_logs`.

### 12.3. Truy vấn mẫu & kỳ vọng

**Tìm quanh landmark:**

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT l.id, l.slug, l.title, l.price_amount,
       ST_Distance(l.public_location, lm.location) AS distance_m
FROM listings l
JOIN landmarks lm ON lm.id = $2
WHERE l.status = 'PUBLISHED'
  AND l.deleted_at IS NULL
  AND l.province_id = $1
  AND ST_DWithin(l.public_location, lm.location, $3)
ORDER BY distance_m ASC, l.is_featured DESC, l.published_at DESC
LIMIT 20 OFFSET 0;
```

Kỳ vọng: `Index Scan using idx_listings_location` hoặc Bitmap Index Scan; không `Seq Scan` khi bảng > 100k dòng.

**Chống trùng 50m:**

```sql
SELECT p.id, p.code, p.name,
       ST_Distance(p.exact_location, $1::geography) AS distance_m
FROM properties p
JOIN partners pt ON pt.id = p.partner_id
WHERE p.deleted_at IS NULL
  AND pt.phone_hash = $2
  AND p.property_category = $3
  AND ST_DWithin(p.exact_location, $1::geography, 50)
ORDER BY distance_m ASC
LIMIT 10;
```

**FTS + filter:**

```sql
SELECT l.id, l.title, ts_rank(l.search_vector, query) AS rank
FROM listings l,
     websearch_to_tsquery('simple', unaccent($1)) AS query
WHERE l.status = 'PUBLISHED'
  AND l.deleted_at IS NULL
  AND l.province_id = $2
  AND l.search_vector @@ query
ORDER BY rank DESC, l.published_at DESC
LIMIT 20;
```

**Lọc tiện ích JSONB:**

```sql
SELECT id
FROM property_units
WHERE amenities @> '{"aircon": true, "privateWc": true}'::jsonb
  AND deleted_at IS NULL;
```

---

## 13. Full-Text Search tiếng Việt

### 13.1. Cấu hình

- `unaccent` extension + cấu hình `simple`.
- `search_vector` là generated column trên `listings` (mục 7.1).
- Query được `unaccent` trước khi đưa vào `websearch_to_tsquery`.
- Với cụm từ người dùng, dùng `websearch_to_tsquery` (an toàn với ký tự đặc biệt) thay vì `to_tsquery`.
- Tìm gần đúng (typo) dùng `pg_trgm` với `similarity(title, $1) > 0.3` hoặc `title % $1`.

### 13.2. Từ đồng nghĩa & mở rộng truy vấn (tầng ứng dụng)

| Người dùng gõ                 | Mở rộng                                               |
| ----------------------------- | ----------------------------------------------------- |
| `trọ`, `phòng trọ`, `nha tro` | `phong tro`, `ky tuc xa`, `ktx`, `sleepbox`           |
| `ktx`                         | `ky tuc xa`, `ký túc xá`, `dorm`                      |
| `căn hộ`, `chung cư`          | `can ho`, `studio`, `apartment`                       |
| `mặt bằng`, `mb`              | `mat bang`, `shophouse`, `kiosk`, `van phong`         |
| `gần đh ct`, `đhct`           | `dai hoc can tho`                                     |
| `y dược`, `đhyd`              | `dai hoc y duoc`                                      |
| `2tr`, `2 triệu`, `2tr5`      | chuẩn hóa thành `2000000`, `2500000` (parser số tiền) |

Bảng mở rộng đặt trong `apps/api/src/modules/search/synonyms.ts` (không hardcode rải rác). Khi thêm tỉnh mới, bổ sung alias landmark tương ứng.

### 13.3. Xếp hạng

```
score = 0.45 * ts_rank(search_vector, query)
      + 0.20 * freshness(published_at)       // giảm dần theo ngày
      + 0.15 * is_featured
      + 0.10 * lead_count_norm
      + 0.10 * distance_score (nếu tìm quanh landmark)
```

- `freshness`: `1 / (1 + days_since_published / 7)`.
- `lead_count_norm`: `min(lead_count / 50, 1)`.
- Không đưa `view_count` vào xếp hạng để tránh hiệu ứng giàu càng giàu.
- Điểm số không trả ra API; chỉ dùng để sắp xếp.

### 13.4. Giới hạn

- Truy vấn ≤ 200 ký tự.
- Tối đa 100 kết quả/trang; khuyến nghị 20.
- `OFFSET` tối đa 2.000; sâu hơn dùng keyset pagination (`cursor`) ở Phase 5 nếu cần.
- Cache Redis 60 giây theo hash filter; invalidate khi có listing publish/archive trong tỉnh.

---

## 14. Migration, seed & môi trường

### 14.1. Quy ước migration

```
packages/db/drizzle/
├── 0000_extensions.sql
├── 0001_enums_and_functions.sql
├── 0002_auth.sql
├── 0003_geo.sql
├── 0004_partners.sql
├── 0005_properties_units.sql
├── 0006_listings_details.sql
├── 0007_media.sql
├── 0008_moderation.sql
├── 0009_leads.sql
├── 0010_audit.sql
├── 0011_indexes_fts.sql
└── 0012_seed_reference.sql   # chỉ idempotent reference data, không seed demo
```

**Quy tắc:**

1. Mỗi migration có `up` và `down`; `down` phải chạy được trên DB đã có dữ liệu tuân thủ ràng buộc.
2. Không sửa migration đã merge; sửa bằng migration mới.
3. Thay đổi phá vỡ (drop cột/bảng) theo quy trình **expand → migrate → contract** qua 2 release.
4. Migration PostGIS/FTS/trigger viết SQL tay; Drizzle chỉ quản lý phần nó sinh đúng.
5. Tên file có số thứ tự; không dùng timestamp ngẫu nhiên.
6. Test migration: chạy trên DB trống + DB có seed; đo thời gian; migration > 30 giây phải ghi chú và chạy ngoài giờ.

### 14.2. Seed

| Loại       | Nội dung                                             | Môi trường  | Idempotent                    |
| ---------- | ---------------------------------------------------- | ----------- | ----------------------------- |
| Reference  | 5 role, 63 tỉnh/thành, quận/huyện, phường/xã Cần Thơ | Tất cả      | Có (`ON CONFLICT DO NOTHING`) |
| Landmark   | 12+ điểm mốc Cần Thơ                                 | Tất cả      | Có                            |
| Demo       | 10 partner, 8 property, 20 unit, 15 listing, 30 lead | Dev/staging | Có (theo `code`)              |
| Media demo | Ảnh mẫu + video mẫu                                  | Dev/staging | Có                            |

**Cấm seed demo ở production.** Script kiểm tra `NODE_ENV` và `ALLOW_DEMO_SEED=true` mới chạy.

### 14.3. Kiểm tra toàn vẹn định kỳ (job hằng ngày)

```sql
-- 1. Obfuscation sai khoảng
SELECT count(*) FROM properties
WHERE ST_Distance(exact_location, public_location) NOT BETWEEN 100 AND 200;

-- 2. Listing PUBLISHED thiếu ngày
SELECT count(*) FROM listings
WHERE status = 'PUBLISHED' AND (verified_at IS NULL OR expires_at IS NULL);

-- 3. Unit vượt sức chứa
SELECT count(*) FROM property_units WHERE available_room_count > total_room_count;

-- 4. Lead đã claim nhưng thiếu hạn
SELECT count(*) FROM leads
WHERE status IN ('CLAIMED','CONTACTED','VIEWING_SCHEDULED')
  AND (claimed_by IS NULL OR claim_expires_at IS NULL);

-- 5. Media public READY thiếu watermark
SELECT count(*) FROM media_assets
WHERE bucket = 'PUBLIC' AND status = 'READY' AND watermark_applied = false;

-- 6. Media private nằm nhầm bucket
SELECT count(*) FROM media_assets
WHERE is_private = true AND bucket <> 'PRIVATE';

-- 7. Audit chain (chạy function verify, xem mục 11)
```

Mỗi query trả > 0 → alert P2 (trừ audit chain → P1).

---

## 15. Lưu trữ, ẩn danh & xóa dữ liệu

| Dữ liệu                                   | Thời gian lưu            | Sau đó                                                                                                                         |
| ----------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `leads` (đã đóng)                         | 24 tháng                 | Ẩn danh: `customer_name = 'Khách'`, `customer_phone_encrypted = NULL`, `customer_email_encrypted = NULL`; giữ hash để thống kê |
| `lead_activities`                         | 24 tháng                 | Xóa nội dung `content` chứa PII, giữ metadata trạng thái                                                                       |
| `audit_logs`                              | 24 tháng                 | Chuyển file nén + hash manifest sang R2 private; xóa khỏi DB sau xác nhận                                                      |
| `contact_reveals`                         | 24 tháng                 | Xóa (audit vẫn còn)                                                                                                            |
| `media_assets` private                    | Theo hợp đồng + 24 tháng | Xóa object + bản ghi mềm                                                                                                       |
| `media_assets` public original            | 90 ngày                  | Xóa original, giữ variants                                                                                                     |
| Log ứng dụng                              | 30 ngày                  | Xóa                                                                                                                            |
| Soft-deleted partners/properties/listings | 90 ngày                  | Xóa cứng nếu không có ràng buộc lịch sử; audit giữ                                                                             |

**Yêu cầu xóa của khách:** nhận qua hotline/email nội bộ; xác minh danh tính; ẩn danh trong 72 giờ; ghi audit `PII_EXPORT`/`PII_DELETE`. Không xóa lead đang gắn tranh chấp hoa hồng (giữ hash + trạng thái, ẩn PII).

## 16. Quy ước hợp đồng API

### 16.1. Nguyên tắc chung

| Hạng mục        | Quy ước                                                                |
| --------------- | ---------------------------------------------------------------------- |
| Base URL        | `https://api.domain.com/api/v1`                                        |
| Public prefix   | `/public/*` — không cần đăng nhập, rate limit theo IP                  |
| Internal prefix | `/internal/*` — yêu cầu session cookie + CSRF                          |
| Version         | Trong path (`/v1`); breaking change → `/v2`, không dùng header version |
| Content-Type    | `application/json; charset=utf-8`                                      |
| Encoding        | UTF-8; tiếng Việt giữ dấu trong `title`/`description`                  |
| Date/time       | ISO-8601 UTC: `2026-11-17T08:30:00.000Z`                               |
| Tiền            | Số nguyên VND: `2500000`                                               |
| Diện tích       | Số thực 2 chữ số: `22.5`                                               |
| Enum            | `SCREAMING_SNAKE_CASE`                                                 |
| Null            | Trả `null` tường minh cho field có thể null; không bỏ field tùy tiện   |
| Field naming    | `camelCase` trong JSON                                                 |
| Request ID      | Header `X-Request-Id` (client có thể gửi; server sinh nếu thiếu)       |
| Trace           | Header `X-Trace-Id` nội bộ, không trả chi tiết cho client              |

### 16.2. Envelope

**Thành công — một đối tượng:**

```json
{
  "data": {},
  "meta": {
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AB"
  }
}
```

**Thành công — danh sách:**

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 137,
    "totalPages": 7,
    "hasNext": true,
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AB"
  }
}
```

**Lỗi:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu không hợp lệ.",
    "details": [{ "field": "priceMin", "code": "TOO_SMALL", "message": "Giá tối thiểu phải ≥ 0." }],
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AB"
  }
}
```

### 16.3. Xác thực nội bộ

- Access token trong cookie `__Host-rental_at` (HttpOnly, Secure, SameSite=Lax, Path=/).
- Refresh token trong cookie `__Host-rental_rt` (HttpOnly, Secure, SameSite=Lax, Path=/).
- CSRF: cookie `rental_csrf` (không HttpOnly) + header `X-CSRF-Token` cho mọi `POST/PATCH/PUT/DELETE`.
- Admin SPA gọi `fetch` với `credentials: 'include'`.
- Không chấp nhận token qua query string hoặc `Authorization: Bearer` cho admin (trừ service-to-service có API key riêng, chưa mở ở Phase 1).
- Endpoint public không đọc cookie; nếu có cookie thì bỏ qua.

### 16.4. Idempotency

- Bắt buộc với `POST /public/leads` và `POST /internal/leads/:id/contact-reveal`.
- Header `Idempotency-Key`: chuỗi 16–64 ký tự, client sinh (UUID v4).
- Lưu Redis `idem:{scope}:{key}` → hash request + response, TTL 24h.
- Cùng key + cùng payload → trả lại response cũ (200/201 như lần đầu), header `Idempotency-Replayed: true`.
- Cùng key + payload khác → `409 IDEMPOTENCY_CONFLICT`.
- Thiếu key với endpoint bắt buộc → `400 IDEMPOTENCY_KEY_REQUIRED`.

### 16.5. Phân trang & sắp xếp

| Tham số    | Kiểu    | Mặc định | Giới hạn                                                                             |
| ---------- | ------- | -------- | ------------------------------------------------------------------------------------ |
| `page`     | integer | 1        | ≥ 1, tối đa 100                                                                      |
| `pageSize` | integer | 20       | 1–100                                                                                |
| `sort`     | enum    | `newest` | `newest`, `price_asc`, `price_desc`, `area_asc`, `area_desc`, `distance`, `featured` |

- `sort=distance` chỉ hợp lệ khi có `landmarkId` hoặc `landmarkSlug`.
- Khi vượt `page` tối đa → `422 PAGINATION_LIMIT`.
- Không trả `total` chính xác cho truy vấn quá nặng; dùng `totalIsEstimate: true` (Phase 5 nếu cần).

### 16.6. Lọc công khai

| Tham số                       | Kiểu                    | Ghi chú                                                                 |
| ----------------------------- | ----------------------- | ----------------------------------------------------------------------- |
| `province`                    | string (code hoặc slug) | Bắt buộc ở production; mặc định `can-tho` nếu thiếu                     |
| `district`                    | string (code hoặc slug) |                                                                         |
| `ward`                        | string (code hoặc slug) |                                                                         |
| `category`                    | enum, lặp lại hoặc phẩy | `BOARDING_ROOM`, `APARTMENT_HOUSE`, `COMMERCIAL_SPACE`, `SALE_TRANSFER` |
| `listingType`                 | enum                    | `RENT`, `SALE`                                                          |
| `priceMin` / `priceMax`       | integer (VND)           | `priceMin ≤ priceMax`                                                   |
| `areaMin` / `areaMax`         | number (m²)             |                                                                         |
| `bedroomsMin`                 | integer                 | 0–10                                                                    |
| `amenities`                   | danh sách               | AND; ví dụ `aircon,privateWc,parking`                                   |
| `furnished`                   | enum                    | `UNFURNISHED`, `BASIC`, `FULL`, `LUXURY`                                |
| `landmarkId` / `landmarkSlug` | uuid / string           | Tìm quanh điểm mốc                                                      |
| `radiusM`                     | integer                 | 100–10.000; mặc định 2.000 khi có landmark                              |
| `q`                           | string                  | ≤ 200 ký tự; FTS + trigram                                              |
| `hasVideo`                    | boolean                 |                                                                         |
| `verifiedOnly`                | boolean                 | Mặc định `true` — chỉ tin còn hạn                                       |
| `featured`                    | boolean                 |                                                                         |

**Quy tắc:** `verifiedOnly=false` không được phép trên public; chỉ internal dùng để xem tin `NEEDS_VERIFICATION`.

### 16.7. Cache & headers

| Endpoint                     | Cache-Control                                      |
| ---------------------------- | -------------------------------------------------- |
| `GET /public/listings`       | `public, s-maxage=60, stale-while-revalidate=300`  |
| `GET /public/listings/:slug` | `public, s-maxage=300, stale-while-revalidate=600` |
| `GET /public/landmarks`      | `public, s-maxage=3600`                            |
| `POST /public/leads`         | `no-store`                                         |
| Toàn bộ `/internal/*`        | `no-store`                                         |
| `contact-reveal`             | `no-store`, `Pragma: no-cache`                     |

- Trả `ETag` cho GET public; hỗ trợ `If-None-Match` → 304.
- Nén Brotli/gzip cho JSON > 1KB.
- Không cache response có Set-Cookie.

### 16.8. Rate limit headers

```
X-RateLimit-Limit: 120
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1763366400
Retry-After: 30
```

Không tiết lộ thuật toán; chỉ trả số còn lại tương đối.

---

## 17. Danh mục Endpoint

### 17.1. Public API

| #    | Method | Path                                          | Mô tả                                                   | Auth  | Rate limit           |
| ---- | ------ | --------------------------------------------- | ------------------------------------------------------- | ----- | -------------------- |
| P-01 | GET    | `/public/listings`                            | Tìm/lọc danh sách tin                                   | Không | 120/phút/IP          |
| P-02 | GET    | `/public/listings/:slug`                      | Chi tiết tin theo slug                                  | Không | 60/phút/IP           |
| P-03 | GET    | `/public/listings/:id/similar`                | Tin tương tự                                            | Không | 60/phút/IP           |
| P-04 | GET    | `/public/listings/map`                        | Danh sách rút gọn cho bản đồ (bbox hoặc landmark)       | Không | 60/phút/IP           |
| P-05 | GET    | `/public/landmarks`                           | Danh sách điểm mốc theo tỉnh/quận                       | Không | 120/phút/IP          |
| P-06 | GET    | `/public/landmarks/:slug`                     | Chi tiết điểm mốc + số tin quanh                        | Không | 60/phút/IP           |
| P-07 | GET    | `/public/locations/provinces`                 | Tỉnh/thành đang hoạt động                               | Không | 60/phút/IP           |
| P-08 | GET    | `/public/locations/provinces/:code/districts` | Quận/huyện                                              | Không | 120/phút/IP          |
| P-09 | GET    | `/public/locations/districts/:code/wards`     | Phường/xã                                               | Không | 120/phút/IP          |
| P-10 | GET    | `/public/home`                                | Dữ liệu trang chủ (featured, theo khu vực, theo trường) | Không | 60/phút/IP           |
| P-11 | GET    | `/public/search/suggestions`                  | Gợi ý từ khóa/landmark                                  | Không | 60/phút/IP           |
| P-12 | POST   | `/public/leads`                               | Tạo yêu cầu đặt lịch/tư vấn                             | Không | 5/phút/IP, 20/giờ/IP |
| P-13 | POST   | `/public/leads/lookup`                        | Tra cứu trạng thái lead bằng mã + 4 số cuối             | Không | 5/phút/IP            |
| P-14 | GET    | `/public/sitemap-index.xml`                   | Sitemap index (hoặc do web sinh)                        | Không | 10/phút/IP           |
| P-15 | GET    | `/public/health`                              | Health công khai tối giản                               | Không | 60/phút/IP           |

### 17.2. Internal API — Auth & User

| #    | Method | Path                                  | Mô tả                        | Permission        |
| ---- | ------ | ------------------------------------- | ---------------------------- | ----------------- |
| A-01 | POST   | `/internal/auth/login`                | Đăng nhập bước 1             | Public nội bộ     |
| A-02 | POST   | `/internal/auth/2fa/verify`           | Xác thực TOTP/recovery       | MFA challenge     |
| A-03 | POST   | `/internal/auth/2fa/setup`            | Tạo secret + QR              | Đã đăng nhập      |
| A-04 | POST   | `/internal/auth/2fa/enable`           | Xác nhận bật 2FA             | Đã đăng nhập      |
| A-05 | POST   | `/internal/auth/2fa/disable`          | Tắt 2FA (cần mật khẩu + 2FA) | Đã đăng nhập      |
| A-06 | POST   | `/internal/auth/refresh`              | Xoay refresh token           | Refresh cookie    |
| A-07 | POST   | `/internal/auth/logout`               | Thu hồi session hiện tại     | Đã đăng nhập      |
| A-08 | POST   | `/internal/auth/logout-all`           | Thu hồi mọi session          | Đã đăng nhập      |
| A-09 | GET    | `/internal/auth/me`                   | Thông tin user + quyền       | Đã đăng nhập      |
| A-10 | POST   | `/internal/auth/password/change`      | Đổi mật khẩu                 | Đã đăng nhập      |
| A-11 | GET    | `/internal/auth/sessions`             | Danh sách session            | Đã đăng nhập      |
| A-12 | DELETE | `/internal/auth/sessions/:id`         | Thu hồi session cụ thể       | Chủ sở hữu        |
| U-01 | GET    | `/internal/users`                     | Danh sách nhân sự            | `user:read`       |
| U-02 | POST   | `/internal/users`                     | Tạo nhân sự                  | `user:create`     |
| U-03 | GET    | `/internal/users/:id`                 | Chi tiết nhân sự             | `user:read`       |
| U-04 | PATCH  | `/internal/users/:id`                 | Cập nhật hồ sơ               | `user:update`     |
| U-05 | POST   | `/internal/users/:id/roles`           | Gán role                     | `role:assign`     |
| U-06 | DELETE | `/internal/users/:id/roles/:roleCode` | Thu hồi role                 | `role:assign`     |
| U-07 | POST   | `/internal/users/:id/deactivate`      | Vô hiệu hóa                  | `user:deactivate` |
| U-08 | POST   | `/internal/users/:id/reactivate`      | Kích hoạt lại                | `user:update`     |
| U-09 | PUT    | `/internal/users/:id/province-scopes` | Gán phạm vi tỉnh             | `role:assign`     |

### 17.3. Internal API — Partner, Property, Unit

| #    | Method | Path                                   | Mô tả                        | Permission                |
| ---- | ------ | -------------------------------------- | ---------------------------- | ------------------------- |
| N-01 | GET    | `/internal/partners`                   | Danh sách partner (mask SĐT) | `partner:read:masked`     |
| N-02 | POST   | `/internal/partners`                   | Tạo partner                  | `partner:create`          |
| N-03 | GET    | `/internal/partners/:id`               | Chi tiết (mask SĐT)          | `partner:read:masked`     |
| N-04 | PATCH  | `/internal/partners/:id`               | Cập nhật                     | `partner:update`          |
| N-05 | DELETE | `/internal/partners/:id`               | Xóa mềm                      | `partner:delete`          |
| N-06 | POST   | `/internal/partners/check-duplicate`   | Kiểm tra trùng SĐT           | `partner:create`          |
| R-01 | GET    | `/internal/properties`                 | Danh sách tài sản            | `property:read:internal`  |
| R-02 | POST   | `/internal/properties`                 | Tạo tài sản                  | `property:create`         |
| R-03 | GET    | `/internal/properties/:id`             | Chi tiết (có exact, nội bộ)  | `property:read:internal`  |
| R-04 | PATCH  | `/internal/properties/:id`             | Cập nhật                     | `property:update:own/any` |
| R-05 | DELETE | `/internal/properties/:id`             | Xóa mềm                      | `property:update:any`     |
| R-06 | POST   | `/internal/properties/check-duplicate` | Kiểm tra trùng 50m + SĐT     | `property:create`         |
| R-07 | POST   | `/internal/properties/:id/merge`       | Gộp tài sản trùng            | `property:merge`          |
| R-08 | GET    | `/internal/properties/:id/units`       | Danh sách unit               | `property:read:internal`  |
| R-09 | POST   | `/internal/properties/:id/units`       | Tạo unit                     | `property:create`         |
| R-10 | PATCH  | `/internal/units/:id`                  | Cập nhật unit                | `property:update:own/any` |
| R-11 | DELETE | `/internal/units/:id`                  | Xóa mềm unit                 | `property:update:any`     |

### 17.4. Internal API — Listing & Moderation

| #    | Method | Path                                                | Mô tả                                    | Permission               |
| ---- | ------ | --------------------------------------------------- | ---------------------------------------- | ------------------------ |
| L-01 | GET    | `/internal/listings`                                | Danh sách nội bộ, filter theo trạng thái | `listing:read:internal`  |
| L-02 | POST   | `/internal/listings`                                | Tạo DRAFT                                | `listing:create`         |
| L-03 | GET    | `/internal/listings/:id`                            | Chi tiết nội bộ                          | `listing:read:internal`  |
| L-04 | PATCH  | `/internal/listings/:id`                            | Cập nhật                                 | `listing:update:own/any` |
| L-05 | DELETE | `/internal/listings/:id`                            | Xóa mềm (chỉ DRAFT)                      | `listing:update:own/any` |
| L-06 | POST   | `/internal/listings/:id/submit`                     | Gửi duyệt                                | `listing:submit`         |
| L-07 | POST   | `/internal/listings/:id/duplicate`                  | Nhân bản thành DRAFT mới                 | `listing:create`         |
| L-08 | GET    | `/internal/listings/:id/preview`                    | Xem trước như public                     | `listing:read:internal`  |
| M-01 | GET    | `/internal/moderation/queue`                        | Hàng đợi duyệt                           | `moderation:queue`       |
| M-02 | GET    | `/internal/moderation/listings/:id`                 | Chi tiết để duyệt + checklist            | `moderation:review`      |
| M-03 | POST   | `/internal/moderation/listings/:id/approve`         | Duyệt                                    | `listing:approve`        |
| M-04 | POST   | `/internal/moderation/listings/:id/reject`          | Từ chối                                  | `listing:reject`         |
| M-05 | POST   | `/internal/moderation/listings/:id/request-changes` | Yêu cầu sửa                              | `listing:reject`         |
| M-06 | POST   | `/internal/moderation/listings/:id/unpublish`       | Tạm ẩn                                   | `listing:archive`        |
| M-07 | POST   | `/internal/moderation/listings/:id/republish`       | Hiện lại                                 | `listing:archive`        |
| M-08 | POST   | `/internal/moderation/listings/:id/reverify`        | Xác minh lại                             | `listing:reverify`       |
| M-09 | POST   | `/internal/moderation/listings/:id/archive`         | Lưu trữ                                  | `listing:archive`        |
| M-10 | POST   | `/internal/moderation/listings/:id/reopen`          | Mở lại từ RENTED_SOLD                    | `listing:archive`        |
| M-11 | GET    | `/internal/moderation/listings/:id/history`         | Lịch sử duyệt                            | `moderation:audit:read`  |

### 17.5. Internal API — Lead, Media, Audit

| #    | Method | Path                                 | Mô tả                        | Permission             |
| ---- | ------ | ------------------------------------ | ---------------------------- | ---------------------- |
| D-01 | GET    | `/internal/leads`                    | Hàng đợi lead                | `lead:read:queue`      |
| D-02 | GET    | `/internal/leads/:id`                | Chi tiết lead (SĐT mask)     | `lead:read:queue`      |
| D-03 | POST   | `/internal/leads/:id/claim`          | Nhận xử lý 24h               | `lead:claim`           |
| D-04 | POST   | `/internal/leads/:id/release`        | Nhả lead                     | `lead:update:own`      |
| D-05 | PATCH  | `/internal/leads/:id/status`         | Chuyển trạng thái            | `lead:update:own`      |
| D-06 | POST   | `/internal/leads/:id/activities`     | Ghi hoạt động                | `lead:update:own`      |
| D-07 | POST   | `/internal/leads/:id/contact-reveal` | Mở khóa SĐT/địa chỉ/hoa hồng | `lead:contact:reveal`  |
| D-08 | POST   | `/internal/leads/:id/mark-duplicate` | Đánh dấu trùng               | `lead:update:own`      |
| D-09 | POST   | `/internal/leads/:id/mark-spam`      | Đánh dấu spam                | `lead:update:own`      |
| D-10 | GET    | `/internal/leads/:id/activities`     | Lịch sử chăm sóc             | `lead:read:queue`      |
| D-11 | GET    | `/internal/leads/export`             | Export CSV (mask PII)        | `lead:read:all`        |
| E-01 | POST   | `/internal/media/presign`            | Lấy URL upload               | `media:upload`         |
| E-02 | POST   | `/internal/media/:id/complete`       | Xác nhận upload              | `media:upload`         |
| E-03 | GET    | `/internal/media/:id`                | Metadata media               | `media:upload`         |
| E-04 | DELETE | `/internal/media/:id`                | Xóa mềm                      | `media:delete:own/any` |
| E-05 | POST   | `/internal/media/reorder`            | Sắp xếp gallery              | `media:upload`         |
| E-06 | GET    | `/internal/media/:id/private-url`    | Signed URL ≤ 300s            | `media:private:read`   |
| T-01 | GET    | `/internal/audit/logs`               | Truy vấn audit               | `audit:read`           |
| T-02 | GET    | `/internal/audit/contact-reveals`    | Báo cáo reveal               | `audit:read`           |
| T-03 | POST   | `/internal/audit/export`             | Export audit                 | `audit:export`         |

### 17.6. Health & vận hành

| Method | Path            | Mô tả                    | Auth          |
| ------ | --------------- | ------------------------ | ------------- |
| GET    | `/health`       | Liveness (không chạm DB) | Không         |
| GET    | `/health/ready` | Readiness (DB + Redis)   | Nội bộ        |
| GET    | `/metrics`      | Prometheus metrics       | Nội bộ / mTLS |

## 18. Đặc tả chi tiết một số endpoint cốt lõi

### 18.1. `GET /public/listings`

**Mục đích:** Tìm kiếm/lọc danh sách tin công khai.

**Query mẫu:**

```
GET /api/v1/public/listings
  ?province=can-tho
  &district=ninh-kieu
  &category=BOARDING_ROOM
  &listingType=RENT
  &priceMin=1000000
  &priceMax=3000000
  &areaMin=12
  &amenities=aircon,privateWc,parking
  &landmarkSlug=dai-hoc-y-duoc-can-tho
  &radiusM=2000
  &sort=distance
  &page=1
  &pageSize=20
```

**Response 200:**

```json
{
  "data": [
    {
      "id": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
      "slug": "phong-tro-gan-dai-hoc-y-duoc-can-tho-2-trieu",
      "title": "Phòng trọ gần Đại học Y Dược Cần Thơ, 2 triệu/tháng",
      "listingType": "RENT",
      "propertyCategory": "BOARDING_ROOM",
      "priceAmount": 2000000,
      "priceUnit": "PER_MONTH",
      "depositAmount": 2000000,
      "priceNote": "Đã gồm internet, chưa gồm điện nước",
      "currency": "VND",
      "areaM2": 18.5,
      "bedrooms": 1,
      "bathrooms": 1,
      "publicAddress": "Đường Trần Nam Phú, Phường An Khánh, Quận Ninh Kiều, Cần Thơ",
      "publicLat": 10.034512,
      "publicLng": 105.773421,
      "publicRadiusM": 150,
      "isVerified": true,
      "verifiedAt": "2026-11-16T03:20:00.000Z",
      "isFeatured": false,
      "badges": ["VERIFIED", "VIDEO", "PRIVATE_WC"],
      "coverImage": {
        "url": "https://media.domain.com/listings/0193a1b2/thumb/cover.webp",
        "alt": "Phòng trọ có cửa sổ, gần ĐH Y Dược",
        "width": 400,
        "height": 300
      },
      "mediaCount": 8,
      "hasVideo": true,
      "landmark": {
        "name": "Đại học Y Dược Cần Thơ",
        "slug": "dai-hoc-y-duoc-can-tho",
        "distanceM": 780
      },
      "unitSummary": [
        {
          "unitId": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c",
          "name": "Phòng đơn có cửa sổ",
          "unitCategory": "SINGLE_ROOM",
          "areaM2": 18.5,
          "priceAmount": 2000000,
          "available": true
        }
      ],
      "publishedAt": "2026-11-16T03:20:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 37,
    "totalPages": 2,
    "hasNext": true,
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AB"
  }
}
```

**Bất biến:** Không có `exactAddress`, `exactLat`, `exactLng`, `ownerPhone`, `brokerPhone`, `commissionRate`, `partnerId`, `createdBy`, `verifiedBy`, `storageKey`.

### 18.2. `GET /public/listings/:slug`

**Response 200 (rút gọn phần lặp):**

```json
{
  "data": {
    "id": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
    "slug": "phong-tro-gan-dai-hoc-y-duoc-can-tho-2-trieu",
    "title": "Phòng trọ gần Đại học Y Dược Cần Thơ, 2 triệu/tháng",
    "description": "Phòng mới sơn, có cửa sổ thoáng, WC riêng, chỗ để xe trong nhà. Cách ĐH Y Dược khoảng 800m, đi bộ 10 phút. Giờ giấc tự do, không chung chủ. Điện 3.500đ/kWh, nước 15.000đ/m³.",
    "listingType": "RENT",
    "propertyCategory": "BOARDING_ROOM",
    "priceAmount": 2000000,
    "priceUnit": "PER_MONTH",
    "depositAmount": 2000000,
    "depositMonths": 1,
    "priceNote": "Đã gồm internet, chưa gồm điện nước",
    "currency": "VND",
    "areaM2": 18.5,
    "bedrooms": 1,
    "bathrooms": 1,
    "publicAddress": "Đường Trần Nam Phú, Phường An Khánh, Quận Ninh Kiều, Cần Thơ",
    "publicLat": 10.034512,
    "publicLng": 105.773421,
    "publicRadiusM": 150,
    "isVerified": true,
    "verifiedAt": "2026-11-16T03:20:00.000Z",
    "isFeatured": false,
    "badges": ["VERIFIED", "VIDEO", "PRIVATE_WC", "FREE_HOURS"],
    "coverImage": {
      "url": "https://media.domain.com/listings/0193a1b2/detail/cover.webp",
      "alt": "Phòng trọ có cửa sổ",
      "width": 1200,
      "height": 900
    },
    "gallery": [
      {
        "url": "https://media.domain.com/listings/0193a1b2/detail/1.webp",
        "thumbUrl": "https://media.domain.com/listings/0193a1b2/thumb/1.webp",
        "alt": "Phòng ngủ",
        "width": 1200,
        "height": 900,
        "sortOrder": 0
      },
      {
        "url": "https://media.domain.com/listings/0193a1b2/detail/2.webp",
        "thumbUrl": "https://media.domain.com/listings/0193a1b2/thumb/2.webp",
        "alt": "WC riêng",
        "width": 1200,
        "height": 900,
        "sortOrder": 1
      }
    ],
    "video": {
      "url": "https://media.domain.com/listings/0193a1b2/video/review.mp4",
      "posterUrl": "https://media.domain.com/listings/0193a1b2/video/poster.jpg",
      "durationSec": 42.5,
      "width": 720,
      "height": 1280
    },
    "amenities": ["aircon", "privateWc", "window", "parking", "wifi"],
    "rentalDetails": {
      "electricityPrice": 3500,
      "electricityBillingMode": "METER",
      "waterPrice": 15000,
      "waterBillingMode": "METER",
      "internetFee": 0,
      "parkingFee": 100000,
      "serviceFee": 0,
      "garbageFee": 20000,
      "minLeaseMonths": 6,
      "maxOccupants": 2,
      "curfewTime": null,
      "allowPets": false,
      "allowCooking": true,
      "allowForeigners": false,
      "hasPrivateWc": true,
      "hasBalcony": false,
      "hasWindow": true,
      "hasMezzanine": false,
      "parkingType": "MOTORBIKE",
      "furnishedLevel": "BASIC",
      "handoverDate": "2026-12-01"
    },
    "saleDetails": null,
    "landmark": {
      "name": "Đại học Y Dược Cần Thơ",
      "slug": "dai-hoc-y-duoc-can-tho",
      "distanceM": 780
    },
    "nearbyLandmarks": [
      {
        "name": "Đại học Y Dược Cần Thơ",
        "slug": "dai-hoc-y-duoc-can-tho",
        "category": "UNIVERSITY",
        "distanceM": 780
      },
      {
        "name": "Chợ An Khánh",
        "slug": "cho-an-khanh",
        "category": "MARKET",
        "distanceM": 1200
      }
    ],
    "unitSummary": [
      {
        "unitId": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c",
        "name": "Phòng đơn có cửa sổ",
        "unitCategory": "SINGLE_ROOM",
        "areaM2": 18.5,
        "priceAmount": 2000000,
        "available": true
      }
    ],
    "publishedAt": "2026-11-16T03:20:00.000Z",
    "updatedAt": "2026-11-16T03:20:00.000Z"
  },
  "meta": {
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AC"
  }
}
```

**Response 410 khi tin hết hạn:**

```json
{
  "error": {
    "code": "LISTING_GONE",
    "message": "Tin đăng đã hết hạn xác minh. Vui lòng xem các tin tương tự.",
    "details": [
      {
        "field": "similarUrl",
        "code": "INFO",
        "message": "/api/v1/public/listings?district=ninh-kieu&category=BOARDING_ROOM"
      }
    ],
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AD"
  }
}
```

Header `X-Robots-Tag: noindex` kèm response 410.

### 18.3. `POST /public/leads`

**Headers bắt buộc:**

```
Content-Type: application/json
Idempotency-Key: 3f1c2b9e-7a6d-4c8f-9e21-5b0a7d3c1e42
```

**Request:**

```json
{
  "listingId": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  "unitId": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c",
  "customerName": "Nguyễn Thị Lan",
  "customerPhone": "0909123456",
  "preferredContactChannel": "ZALO",
  "message": "Em muốn xem phòng chiều thứ 7 này, khoảng 3 giờ.",
  "desiredViewingAt": "2026-11-21T08:00:00.000Z",
  "consent": true,
  "utm": {
    "source": "google",
    "medium": "organic",
    "campaign": "phong-tro-ninh-kieu"
  },
  "website": ""
}
```

- `website` là honeypot; nếu có giá trị → giả lập thành công nhưng đánh dấu `SPAM`, không tạo lead thật.
- `consent` phải `true` (đồng ý xử lý dữ liệu theo chính sách).
- `message` bị loại bỏ SĐT/URL trước khi lưu; nếu chứa SĐT, trả `422 PHONE_IN_MESSAGE` yêu cầu bỏ.
- `listingId` phải đang `PUBLISHED` và chưa hết hạn.
- `unitId` nếu có phải thuộc listing đó.

**Response 201:**

```json
{
  "data": {
    "code": "LD-261117-7K2M",
    "status": "NEW",
    "createdAt": "2026-11-17T09:12:33.000Z",
    "customerPhoneMasked": "0909***456",
    "listing": {
      "slug": "phong-tro-gan-dai-hoc-y-duoc-can-tho-2-trieu",
      "title": "Phòng trọ gần Đại học Y Dược Cần Thơ, 2 triệu/tháng"
    },
    "nextStep": "Nhân viên sẽ liên hệ trong vòng 30 phút trong giờ làm việc."
  },
  "meta": {
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AE"
  }
}
```

Không trả SĐT đầy đủ, không trả ID nội bộ của partner.

**Lỗi thường gặp:**

| HTTP | Code                       | Khi nào                                    |
| ---- | -------------------------- | ------------------------------------------ |
| 400  | `IDEMPOTENCY_KEY_REQUIRED` | Thiếu header                               |
| 409  | `IDEMPOTENCY_CONFLICT`     | Cùng key, payload khác                     |
| 410  | `LISTING_GONE`             | Tin hết hạn/không PUBLISHED                |
| 422  | `VALIDATION_ERROR`         | Thiếu trường, SĐT sai                      |
| 422  | `PHONE_IN_MESSAGE`         | Message chứa SĐT                           |
| 429  | `RATE_LIMITED`             | Quá 5/phút/IP                              |
| 409  | `DUPLICATE_LEAD`           | Cùng SĐT + listing trong 24h (trả lead cũ) |

### 18.4. `POST /internal/leads/:id/claim`

**Request:**

```json
{
  "expectedVersion": 1
}
```

**Response 200:**

```json
{
  "data": {
    "leadId": "0193b2c3-d4e5-7f60-8a1b-2c3d4e5f6a7b",
    "code": "LD-261117-7K2M",
    "status": "CLAIMED",
    "claimedAt": "2026-11-17T09:20:00.000Z",
    "claimExpiresAt": "2026-11-18T09:20:00.000Z",
    "customer": {
      "name": "Nguyễn Thị Lan",
      "phoneMasked": "0909***456",
      "phoneLast4": "3456",
      "preferredContactChannel": "ZALO"
    },
    "listing": {
      "id": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
      "slug": "phong-tro-gan-dai-hoc-y-duoc-can-tho-2-trieu",
      "title": "Phòng trọ gần Đại học Y Dược Cần Thơ, 2 triệu/tháng"
    },
    "owner": {
      "displayName": "Chủ nhà An Khánh",
      "phoneMasked": "0918***789"
    }
  },
  "meta": {
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AF"
  }
}
```

**Lỗi:** `409 LEAD_ALREADY_CLAIMED` (kèm tên người đã claim? Không; chỉ trạng thái), `403 PROVINCE_SCOPE_FORBIDDEN`, `409 LEAD_CLOSED`, `404 LEAD_NOT_FOUND`.

**Ghi chú:** Claim là thao tác nguyên tử:

```sql
BEGIN;
SELECT id, status, claimed_by, version
FROM leads
WHERE id = $1
FOR UPDATE;

-- kiểm tra status IN ('NEW') và claimed_by IS NULL
UPDATE leads
SET status = 'CLAIMED',
    claimed_by = $2,
    claimed_at = now(),
    claim_expires_at = now() + interval '24 hours',
    version = version + 1
WHERE id = $1 AND version = $3;

INSERT INTO lead_activities (lead_id, actor_id, actor_role, type, metadata)
VALUES ($1, $2, $4, 'CLAIMED', jsonb_build_object('claimExpiresAt', now() + interval '24 hours'));

INSERT INTO audit_logs (...) VALUES (...);
COMMIT;
```

### 18.5. `POST /internal/leads/:id/contact-reveal`

**Headers:** `Idempotency-Key`, `X-CSRF-Token`.

**Request:**

```json
{
  "fields": ["OWNER_PHONE", "EXACT_ADDRESS"],
  "reason": "Khách đặt lịch xem chiều 21/11, cần gọi chủ nhà xác nhận phòng còn trống."
}
```

**Response 200:**

```json
{
  "data": {
    "leadId": "0193b2c3-d4e5-7f60-8a1b-2c3d4e5f6a7b",
    "leadCode": "LD-261117-7K2M",
    "revealedAt": "2026-11-17T09:25:10.000Z",
    "auditId": "0193c4d5-e6f7-7a80-9b2c-3d4e5f6a7b8c",
    "partner": {
      "id": "0193d5e6-f7a8-7b90-8c3d-4e5f6a7b8c9d",
      "displayName": "Chủ nhà An Khánh",
      "type": "OWNER"
    },
    "fields": {
      "ownerPhone": "0918123456",
      "brokerPhone": null,
      "exactAddress": "123/45 Hẻm 6, đường Trần Nam Phú, phường An Khánh, quận Ninh Kiều, Cần Thơ",
      "commissionRate": null
    }
  },
  "meta": {
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AG"
  }
}
```

**Headers response:**

```
Cache-Control: no-store
Pragma: no-cache
```

**Điều kiện & lỗi:**

| HTTP | Code                     | Khi nào                                     |
| ---- | ------------------------ | ------------------------------------------- |
| 403  | `CLAIM_REQUIRED`         | Lead chưa được claim bởi caller             |
| 403  | `CLAIM_EXPIRED`          | `claim_expires_at <= now()`                 |
| 409  | `LEAD_STATUS_INVALID`    | Trạng thái không cho reveal                 |
| 422  | `REVEAL_REASON_REQUIRED` | Thiếu reason hoặc < 10 ký tự                |
| 422  | `REVEAL_FIELDS_INVALID`  | Field ngoài danh sách                       |
| 429  | `REVEAL_RATE_LIMITED`    | Quá 30/giờ hoặc 200/ngày                    |
| 500  | `AUDIT_WRITE_FAILED`     | Ghi audit thất bại → rollback, không trả số |

**Tuyệt đối không** trả SĐT nếu thiếu bất kỳ điều kiện nào; test bảo mật chạy cho cả 4 nhánh.

### 18.6. `POST /internal/listings`

**Request:**

```json
{
  "propertyId": "0193e6f7-a8b9-7c01-8d4e-5f6a7b8c9d0e",
  "unitId": "0193f7a8-b9c0-7d12-8e5f-6a7b8c9d0e1f",
  "listingType": "RENT",
  "propertyCategory": "BOARDING_ROOM",
  "title": "Phòng trọ gần Đại học Y Dược Cần Thơ, 2 triệu/tháng",
  "description": "Phòng mới sơn, có cửa sổ thoáng, WC riêng, chỗ để xe trong nhà. Cách ĐH Y Dược khoảng 800m, đi bộ 10 phút. Giờ giấc tự do, không chung chủ. Điện 3.500đ/kWh, nước 15.000đ/m³.",
  "priceAmount": 2000000,
  "priceUnit": "PER_MONTH",
  "depositAmount": 2000000,
  "priceNote": "Đã gồm internet, chưa gồm điện nước",
  "areaM2": 18.5,
  "bedrooms": 1,
  "bathrooms": 1,
  "seoTitle": "Phòng trọ gần ĐH Y Dược Cần Thơ 2 triệu",
  "seoDescription": "Phòng trọ 18,5m², WC riêng, cách ĐH Y Dược 800m, giá 2 triệu/tháng.",
  "rentalDetails": {
    "electricityPrice": 3500,
    "electricityBillingMode": "METER",
    "waterPrice": 15000,
    "waterBillingMode": "METER",
    "internetFee": 0,
    "parkingFee": 100000,
    "serviceFee": 0,
    "garbageFee": 20000,
    "depositMonths": 1,
    "minLeaseMonths": 6,
    "maxOccupants": 2,
    "curfewTime": null,
    "allowPets": false,
    "allowCooking": true,
    "allowForeigners": false,
    "hasPrivateWc": true,
    "hasBalcony": false,
    "hasWindow": true,
    "hasMezzanine": false,
    "parkingType": "MOTORBIKE",
    "roomCondition": "GOOD",
    "furnishedLevel": "BASIC",
    "handoverDate": "2026-12-01",
    "amenities": {
      "aircon": true,
      "wifi": true,
      "privateWc": true,
      "window": true,
      "parking": true
    }
  }
}
```

**Response 201:** `{ data: { id, code, status: "DRAFT", slug, createdAt, version: 1 } }`.

**Quy tắc validate:**

- `unitId` bắt buộc với `RENT`; phải thuộc `propertyId`.
- `propertyCategory` phải khớp property.
- `priceAmount` bắt buộc trừ COMMERCIAL_SPACE + "Thương lượng".
- `description` 50–5.000 ký tự, không chứa SĐT/URL (regex + kiểm tra).
- Slug sinh tự động; nếu trùng thêm `-2`.
- `rentalDetails` bắt buộc với RENT; `saleDetails` bắt buộc với SALE.
- Không cho tạo listing nếu property `status != 'ACTIVE'`.

### 18.7. `POST /internal/properties/check-duplicate`

**Request:**

```json
{
  "exactLng": 105.770321,
  "exactLat": 10.030112,
  "phone": "0909123456",
  "propertyCategory": "BOARDING_ROOM",
  "excludePropertyId": null
}
```

**Response 200:**

```json
{
  "data": {
    "hasStrongMatch": true,
    "hasSuspect": false,
    "candidates": [
      {
        "id": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
        "code": "PR-2026-000042",
        "name": "Khu trọ Hồng Loan A",
        "partnerDisplayName": "Chủ nhà An Khánh",
        "phoneMasked": "0918***789",
        "distanceM": 18.4,
        "matchType": "STRONG",
        "category": "BOARDING_ROOM",
        "activeListingCount": 3
      }
    ]
  },
  "meta": {
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AH"
  }
}
```

**Quy tắc:** `distanceM` làm tròn 0,1m cho nội bộ; public không bao giờ thấy. Nếu `hasStrongMatch = true`, client **bắt buộc** gửi `duplicateAcknowledged: true` + `duplicateReason` khi tạo property, nếu không API trả `409 DUPLICATE_PROPERTY`.

### 18.8. `POST /internal/moderation/listings/:id/approve`

**Request:**

```json
{
  "expectedVersion": 3,
  "note": "Đã kiểm tra ảnh, giá và địa chỉ. Chủ nhà xác nhận còn 2 phòng trống.",
  "checklist": {
    "duplicateChecked": true,
    "priceReasonable": true,
    "mediaReal": true,
    "addressMasked": true,
    "legalDocsChecked": false
  }
}
```

**Response 200:**

```json
{
  "data": {
    "listingId": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
    "status": "PUBLISHED",
    "publishedAt": "2026-11-17T10:00:00.000Z",
    "verifiedAt": "2026-11-17T10:00:00.000Z",
    "expiresAt": "2026-11-24T10:00:00.000Z",
    "approvalsRequired": 1,
    "approvalsReceived": 1,
    "auditId": "0193c4d5-e6f7-7a80-9b2c-3d4e5f6a7b8d"
  },
  "meta": {
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AI"
  }
}
```

**Lỗi:** `403 SELF_APPROVAL_FORBIDDEN`, `409 DUAL_APPROVAL_REQUIRED`, `409 INVALID_STATUS_TRANSITION`, `422 CHECKLIST_INCOMPLETE`, `409 STALE_VERSION`.

### 18.9. `POST /internal/media/presign`

**Request:**

```json
{
  "ownerType": "LISTING",
  "ownerId": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  "fileName": "phong-01.jpg",
  "mimeType": "image/jpeg",
  "sizeBytes": 4281930,
  "role": "GALLERY"
}
```

**Response 200:**

```json
{
  "data": {
    "mediaId": "0193d5e6-f7a8-7b90-8c3d-4e5f6a7b8c9e",
    "uploadUrl": "https://<account>.r2.cloudflarestorage.com/public-media/listings/0193a1b2/original/0193d5e6.jpg?X-Amz-Algorithm=...",
    "method": "PUT",
    "headers": {
      "Content-Type": "image/jpeg",
      "Cache-Control": "no-store"
    },
    "expiresAt": "2026-11-17T10:05:00.000Z",
    "maxSizeBytes": 15728640
  },
  "meta": {
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AJ"
  }
}
```

**Lỗi:** `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `409 MEDIA_QUOTA_EXCEEDED`, `403 OWNER_NOT_EDITABLE`.

### 18.10. `POST /internal/media/:id/complete`

**Request:**

```json
{
  "checksumSha256": "9f2c1d7e5b3a...64-hex"
}
```

**Response 202:**

```json
{
  "data": {
    "mediaId": "0193d5e6-f7a8-7b90-8c3d-4e5f6a7b8c9e",
    "status": "PROCESSING",
    "jobId": "media:0193d5e6:image"
  },
  "meta": {
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0AK"
  }
}
```

Worker cập nhật `READY`; UI poll `GET /internal/media/:id` mỗi 2 giây, tối đa 30 lần.

## 19. So sánh `PublicListingResponseDto` và `InternalListingResponseDto`

Đây là hợp đồng quan trọng nhất của hệ thống. Hai DTO **không được kế thừa lẫn nhau** để tránh vô tình mang trường nội bộ ra public. Chúng độc lập, chỉ chia sẻ type nguyên thủy.

### 19.1. Public DTO — JSON đầy đủ (rút gọn phần lặp)

```json
{
  "id": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  "slug": "phong-tro-gan-dai-hoc-y-duoc-can-tho-2-trieu",
  "title": "Phòng trọ gần Đại học Y Dược Cần Thơ, 2 triệu/tháng",
  "description": "Phòng mới sơn, có cửa sổ thoáng, WC riêng...",
  "listingType": "RENT",
  "propertyCategory": "BOARDING_ROOM",
  "priceAmount": 2000000,
  "priceUnit": "PER_MONTH",
  "depositAmount": 2000000,
  "priceNote": "Đã gồm internet, chưa gồm điện nước",
  "currency": "VND",
  "areaM2": 18.5,
  "bedrooms": 1,
  "bathrooms": 1,
  "publicAddress": "Đường Trần Nam Phú, Phường An Khánh, Quận Ninh Kiều, Cần Thơ",
  "publicLat": 10.034512,
  "publicLng": 105.773421,
  "publicRadiusM": 150,
  "isVerified": true,
  "verifiedAt": "2026-11-16T03:20:00.000Z",
  "isFeatured": false,
  "badges": ["VERIFIED", "VIDEO"],
  "coverImage": {
    "url": "https://media.domain.com/...",
    "alt": "...",
    "width": 400,
    "height": 300
  },
  "gallery": [],
  "video": null,
  "amenities": ["aircon", "privateWc"],
  "rentalDetails": { "electricityPrice": 3500, "minLeaseMonths": 6 },
  "saleDetails": null,
  "landmark": {
    "name": "Đại học Y Dược Cần Thơ",
    "slug": "dai-hoc-y-duoc-can-tho",
    "distanceM": 780
  },
  "nearbyLandmarks": [],
  "unitSummary": [],
  "publishedAt": "2026-11-16T03:20:00.000Z",
  "updatedAt": "2026-11-16T03:20:00.000Z"
}
```

### 19.2. Internal DTO — JSON đầy đủ

```json
{
  "id": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  "code": "LS-2026-000123",
  "version": 3,
  "status": "PUBLISHED",
  "title": "Phòng trọ gần Đại học Y Dược Cần Thơ, 2 triệu/tháng",
  "slug": "phong-tro-gan-dai-hoc-y-duoc-can-tho-2-trieu",
  "description": "Phòng mới sơn, có cửa sổ thoáng, WC riêng...",
  "listingType": "RENT",
  "propertyCategory": "BOARDING_ROOM",
  "property": {
    "id": "0193e6f7-a8b9-7c01-8d4e-5f6a7b8c9d0e",
    "code": "PR-2026-000042",
    "name": "Khu trọ Hồng Loan A",
    "category": "BOARDING_ROOM",
    "exactAddress": "123/45 Hẻm 6, đường Trần Nam Phú, phường An Khánh, quận Ninh Kiều, Cần Thơ",
    "publicAddress": "Đường Trần Nam Phú, Phường An Khánh, Quận Ninh Kiều, Cần Thơ",
    "exactLat": 10.030112,
    "exactLng": 105.770321,
    "publicLat": 10.034512,
    "publicLng": 105.773421,
    "publicRadiusM": 150,
    "landmark": { "id": "0193...", "name": "Đại học Y Dược Cần Thơ", "distanceM": 780 },
    "partner": {
      "id": "0193d5e6-f7a8-7b90-8c3d-4e5f6a7b8c9d",
      "code": "PT-2026-000017",
      "displayName": "Chủ nhà An Khánh",
      "type": "OWNER",
      "phoneMasked": "0918***789",
      "phoneLast4": "6789",
      "commissionType": "PERCENT_FIRST_MONTH",
      "commissionValue": 50,
      "commissionMinAmount": 500000,
      "trustScore": 72
    }
  },
  "unit": {
    "id": "0193f7a8-b9c0-7d12-8e5f-6a7b8c9d0e1f",
    "code": "P201",
    "name": "Phòng đơn có cửa sổ",
    "unitCategory": "SINGLE_ROOM",
    "floor": 2,
    "areaM2": 18.5,
    "totalRoomCount": 4,
    "availableRoomCount": 2,
    "status": "AVAILABLE"
  },
  "priceAmount": 2000000,
  "priceUnit": "PER_MONTH",
  "depositAmount": 2000000,
  "priceNote": "Đã gồm internet, chưa gồm điện nước",
  "areaM2": 18.5,
  "bedrooms": 1,
  "bathrooms": 1,
  "province": { "id": "0193...", "code": "CT", "name": "Cần Thơ" },
  "district": { "id": "0193...", "code": "NK", "name": "Ninh Kiều" },
  "ward": { "id": "0193...", "code": "AK", "name": "An Khánh" },
  "media": {
    "cover": { "id": "0193...", "url": "https://media.domain.com/...", "status": "READY" },
    "galleryCount": 8,
    "videoCount": 1,
    "privateDocuments": [
      { "id": "0193...", "role": "LEGAL_DOC", "mimeType": "application/pdf", "status": "READY" }
    ]
  },
  "rentalDetails": {
    "electricityPrice": 3500,
    "electricityBillingMode": "METER",
    "waterPrice": 15000,
    "waterBillingMode": "METER",
    "internetFee": 0,
    "parkingFee": 100000,
    "serviceFee": 0,
    "garbageFee": 20000,
    "depositMonths": 1,
    "minLeaseMonths": 6,
    "maxOccupants": 2,
    "curfewTime": null,
    "allowPets": false,
    "allowCooking": true,
    "allowForeigners": false,
    "hasPrivateWc": true,
    "hasBalcony": false,
    "hasWindow": true,
    "hasMezzanine": false,
    "parkingType": "MOTORBIKE",
    "roomCondition": "GOOD",
    "furnishedLevel": "BASIC",
    "handoverDate": "2026-12-01",
    "amenities": { "aircon": true, "wifi": true, "privateWc": true }
  },
  "saleDetails": null,
  "moderation": {
    "lastAction": "APPROVE",
    "lastActorName": "Trần Minh Khoa",
    "lastReasonCode": null,
    "lastApprovedAt": "2026-11-16T03:20:00.000Z",
    "approvalsRequired": 1,
    "approvalsReceived": 1
  },
  "workflow": {
    "createdBy": { "id": "0193...", "fullName": "Lê Văn Hùng" },
    "updatedBy": { "id": "0193...", "fullName": "Lê Văn Hùng" },
    "verifiedBy": { "id": "0193...", "fullName": "Trần Minh Khoa" },
    "verifiedAt": "2026-11-16T03:20:00.000Z",
    "expiresAt": "2026-11-23T03:20:00.000Z",
    "needsVerificationSince": null,
    "publishedAt": "2026-11-16T03:20:00.000Z"
  },
  "createdAt": "2026-11-15T09:00:00.000Z",
  "updatedAt": "2026-11-16T03:20:00.000Z"
}
```

### 19.3. Bảng đối chiếu

| Nhóm trường                                                                   | Public    | Internal      | Ghi chú                                  |
| ----------------------------------------------------------------------------- | --------- | ------------- | ---------------------------------------- |
| `id`, `slug`, `title`, `description`                                          | Có        | Có            |                                          |
| `listingType`, `propertyCategory`                                             | Có        | Có            |                                          |
| `priceAmount`, `priceUnit`, `depositAmount`, `priceNote`                      | Có        | Có            |                                          |
| `areaM2`, `bedrooms`, `bathrooms`                                             | Có        | Có            |                                          |
| `publicAddress`, `publicLat`, `publicLng`, `publicRadiusM`                    | Có        | Có            | Đã làm lệch                              |
| `exactAddress`, `exactLat`, `exactLng`                                        | **Không** | Có            | Chỉ nội bộ                               |
| `property.partner.phoneMasked`                                                | **Không** | Có            | Mask, không phải số thật                 |
| `property.partner.commissionType` / `commissionValue` / `commissionMinAmount` | **Không** | Có điều kiện  | Chỉ `partner:read:full`; mặc định `null` |
| `property.partner.phone` (raw)                                                | **Không** | **Không**     | Chỉ qua `contact-reveal`                 |
| `unit.totalRoomCount`, `availableRoomCount`                                   | **Không** | Có            | Public chỉ `available: boolean`          |
| `media.privateDocuments`                                                      | **Không** | Metadata only | Không URL, không storage key             |
| `moderation.*`                                                                | **Không** | Có            |                                          |
| `workflow.createdBy`, `verifiedBy`                                            | **Không** | Có            |                                          |
| `workflow.expiresAt`                                                          | **Không** | Có            | Public chỉ `verifiedAt`                  |
| `version`                                                                     | **Không** | Có            | Optimistic locking                       |
| `code` (`LS-...`)                                                             | **Không** | Có            | Tránh lộ số lượng tin                    |
| `deletedAt`                                                                   | **Không** | **Không**     | Không trả ở cả hai                       |
| `searchVector`                                                                | **Không** | **Không**     | Cột kỹ thuật                             |
| `storageKey`                                                                  | **Không** | **Không**     | Chỉ service nội bộ dùng                  |

### 19.4. Quy tắc cài đặt

1. Hai file DTO riêng: `public-listing-response.dto.ts`, `internal-listing-response.dto.ts`. Không dùng `extends` hay `Partial<Internal>`.
2. Mapper riêng: `toPublicListingDto()`, `toInternalListingDto(actor, row)`.
3. Internal mapper nhận `actor` để quyết định có trả `commissionRate` hay không.
4. Public mapper **không nhận** `actor` và **không có quyền truy cập** các cột nhạy cảm: query chỉ SELECT các cột cần thiết, không `SELECT *`.
5. Test DTO chạy trên response HTTP thật, không chỉ trên mapper.
6. Nếu một field mới được thêm vào bảng, nó **không tự động** vào DTO; phải sửa mapper + DTO + test.

### 19.5. Test bảo mật DTO (bắt buộc)

```ts
const FORBIDDEN_KEYS = [
  'exactAddress',
  'exactLat',
  'exactLng',
  'exactLocation',
  'ownerPhone',
  'brokerPhone',
  'partnerPhone',
  'phone',
  'phoneHash',
  'phoneEncrypted',
  'commissionRate',
  'commissionMonths',
  'commissionType',
  'commissionValue',
  'commissionMinAmount',
  'commission_type',
  'commission_value',
  'commission_min_amount',
  'internalNote',
  'notes',
  'partnerId',
  'createdBy',
  'verifiedBy',
  'storageKey',
  'ownerIdCard',
  'idCard',
  'contractUrl',
  'legalDocumentUrl',
];

const PHONE_REGEX = /(0|\+84)(\d[\s.-]?){9,10}/;
const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

it('public listing không rò rỉ khóa cấm', async () => {
  const res = await request(app.getHttpServer())
    .get('/api/v1/public/listings/phong-tro-gan-dai-hoc-y-duoc-can-tho-2-trieu')
    .expect(200);

  const body = JSON.stringify(res.body);
  for (const key of FORBIDDEN_KEYS) {
    expect(body).not.toContain(`"${key}"`);
  }
  expect(body).not.toMatch(PHONE_REGEX);
  expect(body).not.toMatch(EMAIL_REGEX);

  const lat = res.body.data.publicLat;
  const lng = res.body.data.publicLng;
  const distance = haversine(lat, lng, EXACT_LAT, EXACT_LNG);
  expect(distance).toBeGreaterThanOrEqual(100);
  expect(distance).toBeLessThanOrEqual(200);
});
```

---

## 20. Mã lỗi chuẩn

### 20.1. Chung

| HTTP | Code                       | Message mặc định                                         |
| ---- | -------------------------- | -------------------------------------------------------- |
| 400  | `BAD_REQUEST`              | Yêu cầu không hợp lệ.                                    |
| 400  | `IDEMPOTENCY_KEY_REQUIRED` | Thiếu Idempotency-Key.                                   |
| 401  | `UNAUTHENTICATED`          | Vui lòng đăng nhập.                                      |
| 401  | `INVALID_CREDENTIALS`      | Email hoặc mật khẩu không đúng.                          |
| 401  | `TOKEN_EXPIRED`            | Phiên đăng nhập đã hết hạn.                              |
| 401  | `MFA_REQUIRED`             | Cần xác thực hai lớp.                                    |
| 401  | `MFA_INVALID`              | Mã xác thực không đúng.                                  |
| 403  | `FORBIDDEN`                | Bạn không có quyền thực hiện thao tác này.               |
| 403  | `CSRF_INVALID`             | Phiên không hợp lệ, vui lòng tải lại trang.              |
| 403  | `SELF_APPROVAL_FORBIDDEN`  | Không thể tự duyệt tin do mình tạo.                      |
| 403  | `PROVINCE_SCOPE_FORBIDDEN` | Bạn không phụ trách tỉnh này.                            |
| 403  | `CLAIM_REQUIRED`           | Bạn cần nhận xử lý lead trước khi xem thông tin liên hệ. |
| 404  | `NOT_FOUND`                | Không tìm thấy dữ liệu.                                  |
| 404  | `LISTING_NOT_FOUND`        | Không tìm thấy tin đăng.                                 |
| 409  | `CONFLICT`                 | Dữ liệu đã thay đổi, vui lòng thử lại.                   |
| 409  | `IDEMPOTENCY_CONFLICT`     | Khóa idempotency đã dùng với dữ liệu khác.               |
| 409  | `STALE_VERSION`            | Dữ liệu đã được người khác cập nhật.                     |
| 410  | `LISTING_GONE`             | Tin đăng đã hết hạn xác minh.                            |
| 422  | `VALIDATION_ERROR`         | Dữ liệu không hợp lệ.                                    |
| 429  | `RATE_LIMITED`             | Bạn thao tác quá nhanh, vui lòng thử lại sau.            |
| 500  | `INTERNAL_ERROR`           | Đã có lỗi xảy ra, vui lòng thử lại.                      |
| 503  | `SERVICE_UNAVAILABLE`      | Hệ thống đang bảo trì.                                   |

### 20.2. Nghiệp vụ

| HTTP | Code                            | Khi nào                                                       |
| ---- | ------------------------------- | ------------------------------------------------------------- |
| 409  | `DUPLICATE_PROPERTY`            | Trùng mạnh 50m + cùng SĐT + cùng category                     |
| 409  | `DUPLICATE_SUSPECTED`           | Trùng vừa, cần xác nhận                                       |
| 409  | `DUPLICATE_ACTIVE_LISTING`      | Đã có tin RENT hiệu lực cho unit                              |
| 409  | `LEAD_ALREADY_CLAIMED`          | Lead đã có người claim                                        |
| 409  | `LEAD_CLOSED`                   | Lead đã đóng                                                  |
| 409  | `CLAIM_EXPIRED`                 | Claim quá 24h                                                 |
| 409  | `INVALID_STATUS_TRANSITION`     | Chuyển trạng thái không hợp lệ                                |
| 409  | `DUAL_APPROVAL_REQUIRED`        | Giao dịch ≥ 10 tỷ cần 2 người duyệt                           |
| 409  | `LISTING_HAS_ACTIVE_LEADS`      | Không thể archive khi còn lead mở (cảnh báo, có thể override) |
| 422  | `LISTING_REQUIRES_UNIT`         | RENT thiếu unit                                               |
| 422  | `UNIT_PROPERTY_MISMATCH`        | Unit không thuộc property                                     |
| 422  | `CATEGORY_TYPE_MISMATCH`        | BR-02                                                         |
| 422  | `PRICE_REQUIRED`                | Thiếu giá với loại không cho thương lượng                     |
| 422  | `PRICE_ANOMALY_REASON_REQUIRED` | Giá ngoài biên, thiếu lý do                                   |
| 422  | `AVAILABLE_EXCEEDS_TOTAL`       | Số phòng trống > tổng                                         |
| 422  | `REVEAL_REASON_REQUIRED`        | Thiếu lý do reveal                                            |
| 422  | `REVEAL_FIELDS_INVALID`         | Field reveal không hợp lệ                                     |
| 422  | `MEDIA_REQUIRED`                | Thiếu ảnh bắt buộc trước khi duyệt                            |
| 422  | `LEGAL_DOC_REQUIRED`            | SALE_TRANSFER thiếu giấy tờ private                           |
| 422  | `CHECKLIST_INCOMPLETE`          | Moderator chưa tick đủ checklist                              |
| 422  | `PHONE_IN_MESSAGE`              | Nội dung chứa SĐT                                             |
| 422  | `SLUG_RESERVED`                 | Slug trùng lịch sử                                            |
| 429  | `REVEAL_RATE_LIMITED`           | Vượt hạn mức reveal                                           |

### 20.3. Media & hệ thống

| HTTP | Code                      | Khi nào                       |
| ---- | ------------------------- | ----------------------------- |
| 413  | `FILE_TOO_LARGE`          | Vượt dung lượng               |
| 415  | `UNSUPPORTED_MEDIA_TYPE`  | MIME không cho phép           |
| 409  | `MEDIA_QUOTA_EXCEEDED`    | Vượt số lượng media/listing   |
| 409  | `MEDIA_NOT_READY`         | Dùng media chưa xử lý xong    |
| 403  | `PRIVATE_MEDIA_FORBIDDEN` | Không có quyền đọc giấy tờ    |
| 410  | `SIGNED_URL_EXPIRED`      | Signed URL hết hạn            |
| 500  | `AUDIT_WRITE_FAILED`      | Ghi audit thất bại (rollback) |
| 500  | `MEDIA_PROCESSING_FAILED` | Job media thất bại            |
| 503  | `DATABASE_UNAVAILABLE`    | DB không sẵn sàng             |
| 503  | `QUEUE_UNAVAILABLE`       | Redis/BullMQ không sẵn sàng   |

---

## 21. OpenAPI, SDK và quy trình thay đổi hợp đồng

### 21.1. Sinh OpenAPI

- NestJS `SwaggerModule` xuất spec tại `/api/v1/openapi.json` (chỉ môi trường nội bộ/staging; production giới hạn IP hoặc tắt).
- Mỗi controller/DTO có `@ApiOperation`, `@ApiResponse`, `@ApiProperty` (hoặc plugin tự sinh từ Zod).
- `pnpm openapi:generate` ghi `packages/api-client/openapi.json`.
- `pnpm api-client:generate` chạy `openapi-typescript` + `openapi-fetch` sinh type và client.
- CI chạy lại generate và `git diff --exit-code packages/api-client` để đảm bảo spec khớp code.

### 21.2. Quy tắc thay đổi

| Loại thay đổi                    | Phiên bản | Ghi chú                          |
| -------------------------------- | --------- | -------------------------------- |
| Thêm field optional vào response | Minor     | Không phá client                 |
| Thêm endpoint                    | Minor     |                                  |
| Thêm enum value                  | Minor     | Client phải chịu được unknown    |
| Đổi tên/xóa field                | Major     | `/v2`, giữ `/v1` ít nhất 90 ngày |
| Đổi kiểu field                   | Major     |                                  |
| Đổi ý nghĩa field                | Major     |                                  |
| Thêm field bắt buộc vào request  | Major     |                                  |

- Không bao giờ xóa field khỏi public DTO mà không có deprecation.
- Field deprecated có header `Deprecation` và `Sunset` trong response.
- SDK client phải compile với `strict`.

### 21.3. Hợp đồng client

```ts
import createClient from 'openapi-fetch';
import type { paths } from '@rental/api-client';

export const api = createClient<paths>({
  baseUrl: process.env.NEXT_PUBLIC_API_URL,
  credentials: 'include',
});

const { data, error } = await api.GET('/api/v1/public/listings', {
  params: { query: { province: 'can-tho', page: 1, pageSize: 20 } },
});
```

Frontend **không** tự viết interface trùng với API; dùng type sinh ra. Nếu cần view model, map từ type sinh ra, không định nghĩa lại.

---

## 22. Truy vết quy tắc nghiệp vụ → Schema/API/Test

| Quy tắc | Thực thi chính                                     | Test                                             |
| ------- | -------------------------------------------------- | ------------------------------------------------ |
| BR-01   | FK + CHECK RENT unit + trigger sync                | `listing-rent-requires-unit.spec.ts`             |
| BR-02   | CHECK/Zod category-type                            | `category-type-matrix.spec.ts`                   |
| BR-03   | `uq_listings_active_rent_per_unit`                 | `duplicate-active-listing.spec.ts`               |
| BR-04   | `ST_DWithin(...,50)` + phone hash + endpoint check | `property-duplicate.spec.ts`                     |
| BR-05   | `phone_hash` unique + AES-GCM                      | `partner-phone.spec.ts`                          |
| BR-06   | Policy + trigger self-approval + dual approval     | `self-approval.spec.ts`, `dual-approval.spec.ts` |
| BR-07   | `expires_at` + TTL service                         | `ttl-compute.spec.ts`                            |
| BR-08   | Cron + `idx_listings_status_expires` + 410         | `ttl-cron.spec.ts`                               |
| BR-09   | Reverification evidence + policy                   | `reverify.spec.ts`                               |
| BR-10   | CHECK availability + job sold-out                  | `sold-out.spec.ts`                               |
| BR-11   | Zod price + anomaly + DTO                          | `price-rules.spec.ts`                            |
| BR-12   | Public DTO + test regex                            | `dto-leak.spec.ts`                               |
| BR-13   | `public_location` + obfuscation test               | `obfuscation.spec.ts`                            |
| BR-14   | `public_address` mapper + regex                    | `address-mask.spec.ts`                           |
| BR-15   | Media pipeline + watermark CHECK                   | `media-watermark.spec.ts`                        |
| BR-16   | `is_private` + bucket + signed URL + audit         | `media-private.spec.ts`                          |
| BR-17   | Claim transaction + expiry job                     | `lead-claim.spec.ts`                             |
| BR-18   | `contact-reveal` + audit + rate limit              | `contact-reveal.spec.ts`                         |
| BR-19   | Logger redaction + retention script                | `log-redaction.spec.ts`                          |
| BR-20   | `province_id` + composite unique + scope           | `province-scope.spec.ts`                         |
| BR-21   | Slug service + history + sitemap                   | `slug-seo.spec.ts`                               |
| BR-22   | Zod theo category + media/doc requirement          | `category-requirements.spec.ts`                  |

---

## 23. Changelog API

| Phiên bản | Ngày       | Thay đổi                                                                                                                                                                                                               |
| --------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1.0.0`   | 17/11/2026 | Phiên bản đầu tiên của hợp đồng API: public listings, landmarks, locations, leads; internal auth, users, partners, properties, units, listings, moderation, leads, media, audit. Chưa có endpoint thanh toán/hợp đồng. |

**Quy ước ghi changelog:** mỗi PR thay đổi OpenAPI phải thêm dòng vào bảng này, ghi rõ endpoint/field và lý do.

---

## 24. Liên kết

- Nghiệp vụ & state machine: [`01-system-overview-and-business-rules.md`](./01-system-overview-and-business-rules.md)
- Kiến trúc & bảo mật: [`02-system-architecture-and-security.md`](./02-system-architecture-and-security.md)
- ADR: [`04-adr-decisions.md`](./04-adr-decisions.md)
- Tiến độ: [`AGENT_PROGRESS.md`](./AGENT_PROGRESS.md)
