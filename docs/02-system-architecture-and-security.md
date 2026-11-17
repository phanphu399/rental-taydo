# 02 — Kiến trúc hệ thống & Thiết kế bảo mật

> **Phiên bản:** 1.0.0 — 17/11/2026
> **Trạng thái:** Đã chốt cho Phase 1 → 6
> **Liên quan:** [`01`](./01-system-overview-and-business-rules.md) · [`03`](./03-database-and-api-design.md) · [`04`](./04-adr-decisions.md) · [`AGENTS.md`](../AGENTS.md)

---

## 1. Nguyên tắc kiến trúc

1. **Modular Monolith trước, Microservices sau.** Một deployable API, module hóa theo domain, ranh giới rõ để tách sau nếu cần.
2. **Type-safe xuyên suốt.** TypeScript strict, Drizzle suy ra kiểu từ schema, Zod validate ở biên, OpenAPI sinh SDK.
3. **Bảo mật theo chiều sâu (Defense in Depth).** Không tin bất kỳ tầng nào; mỗi dữ liệu nhạy cảm có ít nhất 2 lớp bảo vệ.
4. **Allow-list, không deny-list.** DTO public liệt kê chính xác cái được trả; mọi thứ khác mặc định bị chặn.
5. **Bất đồng bộ cho việc nặng.** Upload, nén ảnh, video, cron TTL chạy ngoài request cycle.
6. **Idempotent mặc định.** Job, webhook, tạo lead, thanh toán (sau này) đều có khóa idempotency.
7. **Quan sát được (Observable).** Mọi request có `request_id`; mọi hành động nhạy cảm có audit; mọi job có log kết quả.

---

## 2. Cấu trúc Monorepo

### 2.1. Cây thư mục tổng thể

```
rental/
├── .github/
│   └── workflows/
│       ├── ci.yml                     # lint, typecheck, test, security test
│       ├── deploy-staging.yml
│       └── deploy-production.yml
├── .changeset/                        # quản lý version package nội bộ
├── apps/
│   ├── web/                           # Next.js 15 App Router — khách hàng
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (public)/
│   │   │   │   │   ├── page.tsx                     # trang chủ
│   │   │   │   │   ├── can-ho/[...slug]/page.tsx
│   │   │   │   │   ├── phong-tro/[...slug]/page.tsx
│   │   │   │   │   ├── mat-bang/[...slug]/page.tsx
│   │   │   │   │   ├── mua-ban/[...slug]/page.tsx
│   │   │   │   │   ├── tim-phong/page.tsx           # kết quả tìm kiếm
│   │   │   │   │   ├── gan-truong/[landmark]/page.tsx
│   │   │   │   │   ├── khu-vuc/[province]/[district]/page.tsx
│   │   │   │   │   └── tin/[slug]/page.tsx          # chi tiết tin
│   │   │   │   ├── api/
│   │   │   │   │   ├── revalidate/route.ts          # ISR webhook nội bộ
│   │   │   │   │   └── lead/route.ts                # BFF proxy tạo lead
│   │   │   │   ├── sitemap.ts
│   │   │   │   ├── robots.ts
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── not-found.tsx
│   │   │   │   └── error.tsx
│   │   │   ├── components/
│   │   │   │   ├── listing/            # card, gallery, video 9:16, price
│   │   │   │   ├── filters/            # price, area, amenity, landmark
│   │   │   │   ├── map/                # MapLibre + vòng tròn public
│   │   │   │   ├── lead/               # form, success state
│   │   │   │   └── ui/                 # shadcn/ui wrappers
│   │   │   ├── lib/
│   │   │   │   ├── api.ts              # api-client instance
│   │   │   │   ├── seo.ts              # metadata, JSON-LD
│   │   │   │   ├── format.ts           # giá, diện tích, khoảng cách
│   │   │   │   └── analytics.ts
│   │   │   ├── hooks/
│   │   │   ├── styles/
│   │   │   └── env.ts                  # Zod validate NEXT_PUBLIC_*
│   │   ├── public/
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   │
│   ├── admin/                         # React + Vite SPA — nội bộ
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── router.tsx
│   │   │   │   ├── providers.tsx       # QueryClient, Auth, Toaster
│   │   │   │   └── guards/             # RequireAuth, RequireRole
│   │   │   ├── pages/
│   │   │   │   ├── login/
│   │   │   │   ├── two-factor/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── partners/           # list, detail, create
│   │   │   │   ├── properties/         # list, detail, units
│   │   │   │   ├── listings/           # list, editor, preview
│   │   │   │   ├── moderation/         # queue, review, history
│   │   │   │   ├── leads/              # queue, claim, detail
│   │   │   │   ├── media/              # upload, gallery manager
│   │   │   │   ├── users/              # admin only
│   │   │   │   └── audit/              # admin only
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   ├── partners/
│   │   │   │   ├── properties/
│   │   │   │   ├── listings/
│   │   │   │   ├── moderation/
│   │   │   │   ├── leads/
│   │   │   │   └── media/
│   │   │   ├── components/
│   │   │   │   ├── forms/              # field thực địa, chụp ảnh
│   │   │   │   ├── tables/
│   │   │   │   └── ui/
│   │   │   ├── lib/
│   │   │   └── styles/
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   └── package.json
│   │
│   └── api/                           # NestJS Modular Monolith
│       ├── src/
│       │   ├── main.ts                # HTTP entrypoint
│       │   ├── worker.ts              # Worker entrypoint (BullMQ + Cron)
│       │   ├── app.module.ts
│       │   ├── modules/               # chi tiết ở mục 3
│       │   ├── common/
│       │   ├── config/
│       │   ├── database/
│       │   └── jobs/
│       ├── test/
│       │   ├── integration/
│       │   ├── security/
│       │   │   ├── dto-leak.spec.ts
│       │   │   ├── obfuscation.spec.ts
│       │   │   ├── authz-matrix.spec.ts
│       │   │   ├── self-approval.spec.ts
│       │   │   └── contact-reveal.spec.ts
│       │   └── factories/
│       ├── drizzle.config.ts
│       ├── nest-cli.json
│       └── package.json
│
├── packages/
│   ├── shared-types/                  # enum, union, interface dùng chung
│   │   ├── src/
│   │   │   ├── enums/                 # ListingStatus, LeadStatus, Role...
│   │   │   ├── dto/                   # type DTO public/internal
│   │   │   ├── errors/                # ErrorCode
│   │   │   └── index.ts
│   │   └── package.json
│   ├── validation/                    # Zod schemas dùng chung
│   │   ├── src/
│   │   │   ├── auth.schema.ts
│   │   │   ├── partner.schema.ts
│   │   │   ├── property.schema.ts
│   │   │   ├── listing.schema.ts
│   │   │   ├── lead.schema.ts
│   │   │   ├── media.schema.ts
│   │   │   └── common.schema.ts       # pagination, coordinates, phone
│   │   └── package.json
│   ├── api-client/                    # SDK sinh từ OpenAPI
│   │   ├── src/
│   │   │   ├── generated/
│   │   │   └── client.ts
│   │   └── package.json
│   ├── db/                            # Drizzle schema + migrations
│   │   ├── src/
│   │   │   ├── schema/
│   │   │   │   ├── auth.schema.ts
│   │   │   │   ├── geo.schema.ts
│   │   │   │   ├── partner.schema.ts
│   │   │   │   ├── property.schema.ts
│   │   │   │   ├── listing.schema.ts
│   │   │   │   ├── media.schema.ts
│   │   │   │   ├── lead.schema.ts
│   │   │   │   ├── moderation.schema.ts
│   │   │   │   ├── audit.schema.ts
│   │   │   │   └── relations.ts
│   │   │   ├── client.ts
│   │   │   ├── seed/
│   │   │   │   ├── provinces.ts       # Cần Thơ + lân cận
│   │   │   │   ├── landmarks.ts       # ĐH Cần Thơ, Y Dược, FPT...
│   │   │   │   └── demo.ts
│   │   │   └── index.ts
│   │   ├── drizzle/                   # migration SQL
│   │   └── package.json
│   └── config/                        # ESLint, TS, Tailwind, Prettier
│       ├── eslint/
│       ├── typescript/
│       ├── tailwind/
│       └── package.json
│
├── infra/
│   ├── docker/
│   │   ├── postgres/
│   │   │   └── init.sql               # CREATE EXTENSION postgis, unaccent...
│   │   ├── redis/
│   │   └── minio/                     # S3 dev thay R2
│   ├── compose/
│   │   ├── docker-compose.dev.yml
│   │   └── docker-compose.test.yml
│   ├── cloudflare/
│   │   ├── r2-buckets.md
│   │   └── cdn-rules.md
│   └── scripts/
│       ├── backup.sh
│       └── restore.sh
│
├── docs/                              # nguồn chân lý (xem README)
├── AGENTS.md
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── .env.example
├── .gitignore
├── .nvmrc
└── README.md
```

### 2.2. Quy ước package nội bộ

| Package                 | Tên import             | Trách nhiệm                                     | Không được chứa          |
| ----------------------- | ---------------------- | ----------------------------------------------- | ------------------------ |
| `packages/shared-types` | `@rental/shared-types` | Enum, union, interface, error code              | Logic runtime, import DB |
| `packages/validation`   | `@rental/validation`   | Zod schema input/output, transform              | Kết nối DB, HTTP client  |
| `packages/api-client`   | `@rental/api-client`   | SDK sinh tự động, type từ OpenAPI               | Logic nghiệp vụ          |
| `packages/db`           | `@rental/db`           | Drizzle schema, client factory, migration, seed | Business rule, HTTP      |
| `packages/config`       | `@rental/config/*`     | Cấu hình lint/TS/Tailwind                       | Code ứng dụng            |

**Quy tắc:** `apps/*` được import `packages/*`; `packages/*` **không** được import `apps/*`. `shared-types` không import `db` để tránh vòng lặp; kiểu entity suy ra từ `db` chỉ dùng trong `apps/api`.

### 2.3. Turborepo pipeline

| Task            | dependsOn       | outputs                  | cache                   |
| --------------- | --------------- | ------------------------ | ----------------------- |
| `build`         | `^build`        | `dist/**`, `.next/**`    | Có                      |
| `lint`          | `^build` (type) | —                        | Có                      |
| `typecheck`     | `^build`        | —                        | Có                      |
| `test`          | `^build`        | `coverage/**`            | Có                      |
| `test:security` | `build`         | —                        | Không (chạy mọi CI)     |
| `db:generate`   | —               | `packages/db/drizzle/**` | Không                   |
| `db:migrate`    | `build`         | —                        | Không                   |
| `dev`           | —               | —                        | Persistent, không cache |

Biến môi trường ảnh hưởng cache phải khai báo trong `turbo.json` (`globalEnv`, `env`). Không bao giờ cache task `db:migrate` hoặc `test:security`.

---

## 3. Module trong `apps/api`

### 3.1. Cây module chi tiết

```
apps/api/src/
├── main.ts
├── worker.ts
├── app.module.ts
├── common/
│   ├── decorators/
│   │   ├── public.decorator.ts          # @Public() bỏ qua auth
│   │   ├── roles.decorator.ts           # @Roles('ADMIN', ...)
│   │   ├── require-2fa.decorator.ts
│   │   ├── current-user.decorator.ts
│   │   ├── audit-action.decorator.ts
│   │   └── idempotency-key.decorator.ts
│   ├── guards/
│   │   ├── jwt-auth.guard.ts
│   │   ├── roles.guard.ts
│   │   ├── two-factor.guard.ts
│   │   ├── resource-policy.guard.ts
│   │   └── csrf.guard.ts
│   ├── interceptors/
│   │   ├── serialize.interceptor.ts     # DTO allow-list
│   │   ├── audit.interceptor.ts
│   │   ├── request-id.interceptor.ts
│   │   ├── logging.interceptor.ts       # mask PII
│   │   └── timeout.interceptor.ts
│   ├── filters/
│   │   ├── domain-exception.filter.ts
│   │   ├── validation-exception.filter.ts
│   │   └── unknown-exception.filter.ts
│   ├── pipes/
│   │   ├── zod-validation.pipe.ts
│   │   └── parse-uuid.pipe.ts
│   ├── policies/
│   │   ├── policy.interface.ts
│   │   └── policy-registry.ts
│   ├── serializers/
│   │   ├── public-listing.serializer.ts
│   │   ├── internal-listing.serializer.ts
│   │   ├── partner.serializer.ts        # mask/decrypt có kiểm soát
│   │   └── lead.serializer.ts
│   ├── utils/
│   │   ├── geo.util.ts                  # lng/lat, obfuscate, distance
│   │   ├── phone.util.ts                # normalize, mask, hash
│   │   ├── crypto.util.ts               # AES-256-GCM
│   │   ├── slug.util.ts
│   │   ├── price.util.ts
│   │   ├── pagination.util.ts
│   │   └── redact.util.ts               # mask log
│   ├── constants/
│   │   ├── security.constants.ts
│   │   ├── ttl.constants.ts
│   │   └── pagination.constants.ts
│   └── errors/
│       ├── domain.error.ts
│       ├── error-codes.ts
│       └── http-mapping.ts
├── config/
│   ├── app.config.ts
│   ├── database.config.ts
│   ├── redis.config.ts
│   ├── storage.config.ts
│   ├── auth.config.ts
│   ├── media.config.ts
│   └── env.schema.ts                    # Zod validate toàn bộ env
├── database/
│   ├── database.module.ts
│   ├── database.provider.ts
│   └── transaction.manager.ts
├── jobs/
│   ├── queues.ts                        # tên queue + job options
│   ├── bull.module.ts
│   ├── schedulers/
│   │   ├── listing-ttl.scheduler.ts
│   │   ├── lead-claim-expiry.scheduler.ts
│   │   ├── lead-stale.scheduler.ts
│   │   ├── sold-out.scheduler.ts
│   │   └── sitemap.scheduler.ts
│   └── processors/
│       ├── image.processor.ts
│       ├── video.processor.ts
│       ├── listing-ttl.processor.ts
│       └── notification.processor.ts
└── modules/
```

### 3.2. Mười ba module nghiệp vụ

| Module       | Trách nhiệm                                             | Bảng chính                                                                           | Endpoint tiêu biểu                                           | Phụ thuộc                     |
| ------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------ | ----------------------------- |
| `auth`       | Đăng nhập, refresh, logout, 2FA, session, CSRF          | `users`, `refresh_tokens`, `user_roles`                                              | `POST /internal/auth/login`, `/refresh`, `/logout`, `/2fa/*` | users                         |
| `users`      | CRUD nhân sự, gán role, scope tỉnh, trạng thái          | `users`, `roles`, `user_roles`, `user_province_scopes`                               | `GET/POST/PATCH /internal/users`                             | auth, audit                   |
| `partners`   | Chủ nhà/môi giới, chống trùng SĐT, hoa hồng, ghi chú    | `partners`                                                                           | `GET/POST/PATCH /internal/partners`                          | audit, geo                    |
| `properties` | Tài sản gốc, tọa độ thật/public, units, chống trùng 50m | `properties`, `property_units`, `provinces`, `districts`, `wards`                    | `POST /internal/properties/check-duplicate`                  | partners, geo, audit          |
| `listings`   | Tin đăng, slug, giá, TTL, state machine, public search  | `listings`, `rental_listing_details`, `sale_listing_details`, `listing_slug_history` | `GET /public/listings`, `POST /internal/listings`            | properties, media, moderation |
| `landmarks`  | Điểm mốc (trường, chợ, bệnh viện), tìm quanh            | `landmarks`                                                                          | `GET /public/landmarks`                                      | geo                           |
| `leads`      | Tạo lead, claim, release, reveal, activity, trạng thái  | `leads`, `lead_activities`                                                           | `POST /public/leads`, `POST /internal/leads/:id/claim`       | listings, partners, audit     |
| `moderation` | Hàng đợi duyệt, approve/reject, dual approval, log      | `moderation_logs`, `listings`                                                        | `GET /internal/moderation/queue`                             | listings, audit               |
| `media`      | Presign, upload, variant, watermark, private doc        | `media_assets`                                                                       | `POST /internal/media/presign`                               | storage, jobs                 |
| `audit`      | Ghi/đọc audit, hash chain, export                       | `audit_logs`                                                                         | `GET /internal/audit/logs`                                   | —                             |
| `geo`        | Tỉnh/quận/phường, tìm kiếm không gian, obfuscation      | `provinces`, `districts`, `wards`                                                    | `GET /public/locations/*`                                    | —                             |
| `search`     | Ghép filter + FTS + PostGIS, cache, gợi ý               | đọc từ listings/properties                                                           | `GET /public/search/suggestions`                             | listings, geo, landmarks      |
| `health`     | Liveness, readiness, metrics                            | —                                                                                    | `GET /health`, `/health/ready`, `/metrics`                   | db, redis                     |

**Quy tắc phụ thuộc giữa module:**

```mermaid
graph TD
    AUTH[auth] --> USERS[users]
    USERS --> AUDIT[audit]
    PARTNERS[partners] --> AUDIT
    PROPERTIES[properties] --> PARTNERS
    PROPERTIES --> GEO[geo]
    PROPERTIES --> AUDIT
    LISTINGS[listings] --> PROPERTIES
    LISTINGS --> MEDIA[media]
    LISTINGS --> MODERATION[moderation]
    LEADS[leads] --> LISTINGS
    LEADS --> AUDIT
    MODERATION --> LISTINGS
    MODERATION --> AUDIT
    SEARCH[search] --> LISTINGS
    SEARCH --> LANDMARKS[landmarks]
    LANDMARKS --> GEO
    MEDIA --> JOBS[jobs]
```

- Không có phụ thuộc vòng. `listings` không import `moderation`; `moderation` gọi service của `listings`.
- `audit` là module lá, không phụ thuộc module nghiệp vụ nào.
- `media` không biết `listings`; nó chỉ quản lý `owner_type`/`owner_id` dạng generic.

### 3.3. Hai entrypoint, một codebase

```mermaid
graph LR
    subgraph Image["Một Docker image"]
        MAIN["main.ts<br/>Nest HTTP + Fastify"]
        WORK["worker.ts<br/>Nest standalone + BullMQ"]
    end
    MAIN --> PG[(PostgreSQL)]
    MAIN --> REDIS[(Redis)]
    MAIN --> R2[(R2)]
    WORK --> PG
    WORK --> REDIS
    WORK --> R2
    LB["Load Balancer"] --> MAIN
    CRON["Scheduler / Replica 1"] --> WORK
```

**Lý do chọn worker process trong `apps/api` thay vì `apps/worker` riêng:**

- Dùng chung domain service, transaction manager, config, schema — không lặp logic.
- Tránh import chéo giữa hai app (vi phạm ranh giới monorepo).
- Vẫn scale độc lập: HTTP chạy N replica, worker chạy 1–2 replica với `concurrency` riêng.
- Cùng image, khác command: `node dist/main.js` và `node dist/worker.js`.

Chi tiết quyết định: [ADR-001](./04-adr-decisions.md#adr-001--modular-monolith-nestjs--monorepo-thay-vì-microservices).

---

## 4. Mô hình bảo mật nhiều lớp (Defense in Depth)

### 4.1. Sơ đồ lớp bảo vệ

```mermaid
graph TB
    REQ["Request"] --> L1["L1 — Cloudflare WAF<br/>DDoS, bot, rate limit biên"]
    L1 --> L2["L2 — HTTPS + HSTS<br/>TLS 1.3"]
    L2 --> L3["L3 — CORS allow-list<br/>CSRF double-submit"]
    L3 --> L4["L4 — Authentication<br/>JWT access + refresh rotation"]
    L4 --> L5["L5 — 2FA Guard<br/>TOTP cho role nhạy cảm"]
    L5 --> L6["L6 — RBAC Guard<br/>role × permission"]
    L6 --> L7["L7 — Resource Policy<br/>ownership, claim, province scope"]
    L7 --> L8["L8 — Validation<br/>Zod input"]
    L8 --> L9["L9 — Service + Transaction<br/>business invariant"]
    L9 --> L10["L10 — Serialization<br/>allow-list DTO"]
    L10 --> L11["L11 — Audit<br/>append-only hash chain"]
    L11 --> RES["Response"]
```

**Nguyên tắc:** mỗi lớp phải tự đứng vững. Nếu L6 bị bypass do lỗi cấu hình, L7 vẫn phải chặn. Nếu L10 bị bỏ sót, test DTO vẫn phải fail CI.

### 4.2. Threat model tóm tắt

| Tài sản           | Mối đe dọa                      | Kẻ tấn công                   | Kiểm soát chính                            | Kiểm soát phụ                   |
| ----------------- | ------------------------------- | ----------------------------- | ------------------------------------------ | ------------------------------- |
| SĐT chủ nhà       | Cắt cầu, spam, tống tiền        | Môi giới ngoài, nhân viên xấu | Không trả public; reveal cần claim + audit | Rate limit, mask log, 2FA       |
| Địa chỉ thật      | Tìm đến nhà, tranh nguồn        | Đối thủ                       | Chỉ lưu nội bộ; public_address che số nhà  | Obfuscation, DTO test           |
| Tọa độ thật       | Suy ra vị trí qua nhiều lần gọi | Đối thủ kỹ thuật              | Public dùng điểm lệch deterministic        | Không trả khoảng cách chính xác |
| Giấy tờ pháp lý   | Rò rỉ, tống tiền                | Insider, lỗi cấu hình bucket  | Private bucket + signed URL 300s           | Audit mỗi lần truy cập          |
| Tài khoản nhân sự | Chiếm quyền, nâng quyền         | Phishing, lộ mật khẩu         | 2FA bắt buộc, refresh rotation             | Session limit, anomaly alert    |
| Audit log         | Xóa dấu vết                     | Insider có DB access          | Append-only trigger, hash chain            | Backup immutable, export        |
| Lead              | Tranh khách, bán data           | Sale xấu                      | Claim độc quyền, audit reveal              | Rate limit, anomaly detection   |
| Hoa hồng          | Lộ biên lợi nhuận               | Đối thủ, chủ nhà              | Không có trong DTO public                  | Cột riêng, policy               |
| Hình ảnh          | Lấy cắp, giả mạo                | Đối thủ                       | Watermark, CDN hotlink protection          | EXIF strip, checksum            |
| API               | DDoS, scraping                  | Bot                           | WAF, rate limit, pagination cap            | Bot detection, honeypot         |

### 4.3. Xác thực: JWT + HttpOnly Cookie + Refresh Rotation + 2FA

#### 4.3.1. Token

| Token         | Định dạng                                           | Nơi lưu                                                       | Thời hạn                      | Nội dung                                                   |
| ------------- | --------------------------------------------------- | ------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------- |
| Access        | JWT HS256 (Phase 2)                                 | Cookie `__Host-rental_at` (HttpOnly, Secure, SameSite=Lax)    | 15 phút                       | `sub`, `sid`, `roles`, `scope`, `ver`, `jti`, `iat`, `exp` |
| Refresh       | Chuỗi ngẫu nhiên 256-bit (opaque), lưu hash SHA-256 | Cookie `__Host-rental_rt` (HttpOnly, Secure, SameSite=Lax)    | 7 ngày, rotation mỗi lần dùng | Không chứa dữ liệu, chỉ là handle                          |
| CSRF          | Chuỗi ngẫu nhiên 128-bit                            | Cookie `rental_csrf` (không HttpOnly) + header `X-CSRF-Token` | Theo phiên                    | Double-submit                                              |
| MFA challenge | JWT ngắn                                            | Response body (không cookie)                                  | 5 phút                        | `sub`, `purpose=mfa`, `jti`                                |

**Không** dùng `localStorage`/`sessionStorage` cho bất kỳ token nào. Admin SPA giữ state trong memory; khi reload, gọi `/auth/refresh` để lấy access mới.

> **Ghi nhận triển khai Phase 2 (17/11/2026).** Bản Phase 2 ký access token bằng **HS256** với `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` đã có trong `packages/validation/src/env.ts`, không dùng cặp khoá ES256 vì chưa có KMS/secret manager để xoay khoá không downtime. Hệ quả bảo mật: bí mật nằm trong env của cả `api` và worker; khi scale ngang phải phân phối qua secret manager. Việc chuyển sang ES256 + `kid` được giữ nguyên là mục tiêu Phase 5 (xem `docs/AGENT_PROGRESS.md` mục 6.2, mục "Sai lệch có chủ đích"). Mọi endpoint verify đều ghim `algorithms: ['HS256']`, `issuer`, `audience` để không chấp nhận token thuật toán khác.

**Cookie `__Host-`:** yêu cầu `Secure`, `Path=/`, không `Domain`. Vì API ở `api.domain.com`, cookie được set và gửi tới đúng host đó; admin ở `admin.domain.com` gọi cross-origin với `credentials: 'include'` và CORS allow-list.

> **Ghi nhận triển khai Phase 2.** Cờ `Secure` chỉ tắt khi `NODE_ENV` là `development`/`test` (chạy `http://localhost`, trình duyệt sẽ loại bỏ cookie `Secure`). Staging/production luôn bật. Điều này không thay đổi hợp đồng cookie ở môi trường thật.

#### 4.3.2. Luồng đăng nhập

```mermaid
sequenceDiagram
    autonumber
    participant A as Admin SPA
    participant API as apps/api/auth
    participant DB as PostgreSQL
    participant R as Redis

    A->>API: POST /internal/auth/login {email, password}
    API->>R: rate limit theo IP + email
    API->>DB: SELECT user + roles + 2FA
    API->>API: Argon2id verify (constant time)
    alt Sai mật khẩu
        API->>DB: tăng failed_login_count, có thể lock
        API-->>A: 401 INVALID_CREDENTIALS (message chung)
    else 2FA bật
        API->>DB: tạo mfa_challenge (jti, hết hạn 5m)
        API-->>A: 200 {mfaRequired: true, mfaToken}
        A->>API: POST /internal/auth/2fa/verify {mfaToken, code}
        API->>DB: verify TOTP window ±1, chống replay
        API->>DB: tạo session + refresh token family
        API-->>A: Set-Cookie at, rt, csrf
    else 2FA tắt và role bắt buộc
        API-->>A: 403 MFA_ENROLLMENT_REQUIRED {enrollToken}
    else Thành công
        API->>DB: tạo session + refresh family
        API-->>A: Set-Cookie at, rt, csrf
    end
```

**Chi tiết bảo vệ:**

- Hash mật khẩu: **Argon2id** (memory 64MB, iterations 3, parallelism 1). Không dùng bcrypt cho mật khẩu mới.
- Chống user enumeration: cùng message và cùng thời gian phản hồi cho email không tồn tại và sai mật khẩu.
- Lock tạm: 5 lần sai trong 15 phút → khóa 15 phút; 10 lần → khóa 1 giờ + cảnh báo Admin.
- Session lưu `sid`; access token chứa `sid`; logout thu hồi session + refresh family.
- Tối đa 5 session hoạt động/user; phiên cũ nhất bị thu hồi khi vượt.
- Refresh rotation: mỗi lần refresh, token cũ bị đánh dấu `revoked_at` và sinh token mới cùng `family_id`.
- **Reuse detection:** nếu token đã revoke được dùng lại → thu hồi toàn bộ family, ghi audit `REFRESH_REUSE_DETECTED`, gửi cảnh báo.
- JWT `ver` (token version) tăng khi đổi mật khẩu/thu hồi toàn bộ; guard so `ver` với DB.
- Clock skew cho phép ±30 giây.

#### 4.3.3. 2FA

- TOTP RFC 6238, secret 160-bit, lưu mã hóa AES-256-GCM (`two_factor_secret_encrypted`).
- Bắt buộc: `SUPER_ADMIN`, `ADMIN`, `MODERATOR`. Khuyến nghị: `CONTACT_OPERATOR`.
- Grace period: 7 ngày kể từ lần đăng nhập đầu; hết hạn mà chưa bật → chặn truy cập module nhạy cảm (moderation, users, audit, contact-reveal).
- Recovery codes: 10 mã một lần, lưu hash, hiển thị một lần khi tạo.
- Chống replay: lưu `last_used_totp_counter` theo user; code đã dùng không dùng lại.
- Yêu cầu 2FA lại (step-up) khi: đổi mật khẩu, gán role `SUPER_ADMIN`, export PII, xóa/merge property.

### 4.4. Ma trận RBAC

#### 4.4.1. Permission

| Nhóm       | Permission                                                                                                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Listing    | `listing:create`, `listing:read:internal`, `listing:update:own`, `listing:update:any`, `listing:submit`, `listing:approve`, `listing:reject`, `listing:reverify`, `listing:archive` |
| Property   | `property:create`, `property:read:internal`, `property:update:own`, `property:update:any`, `property:merge`                                                                         |
| Partner    | `partner:create`, `partner:read:masked`, `partner:read:full`, `partner:update`, `partner:delete`                                                                                    |
| Lead       | `lead:read:queue`, `lead:claim`, `lead:update:own`, `lead:contact:reveal`, `lead:read:all`                                                                                          |
| Moderation | `moderation:queue`, `moderation:review`, `moderation:audit:read`                                                                                                                    |
| Media      | `media:upload`, `media:delete:own`, `media:delete:any`, `media:private:read`                                                                                                        |
| User       | `user:read`, `user:create`, `user:update`, `user:deactivate`, `role:assign`                                                                                                         |
| Audit      | `audit:read`, `audit:export`                                                                                                                                                        |
| System     | `system:config`, `system:province:manage`                                                                                                                                           |

#### 4.4.2. Ma trận role × permission

| Permission               | Visitor | Collector     | Moderator              | Operator         | Admin         | Super Admin |
| ------------------------ | ------- | ------------- | ---------------------- | ---------------- | ------------- | ----------- |
| `listing:create`         | —       | ✓             | —                      | —                | ✓             | ✓           |
| `listing:read:internal`  | —       | ✓             | ✓                      | ✓                | ✓             | ✓           |
| `listing:update:own`     | —       | ✓             | —                      | —                | ✓             | ✓           |
| `listing:update:any`     | —       | —             | △ (chỉ nội dung duyệt) | —                | ✓             | ✓           |
| `listing:submit`         | —       | ✓             | —                      | —                | ✓             | ✓           |
| `listing:approve`        | —       | —             | ✓                      | —                | ✓             | ✓           |
| `listing:reject`         | —       | —             | ✓                      | —                | ✓             | ✓           |
| `listing:reverify`       | —       | △ (được giao) | ✓                      | —                | ✓             | ✓           |
| `listing:archive`        | —       | —             | ✓                      | —                | ✓             | ✓           |
| `property:create`        | —       | ✓             | —                      | —                | ✓             | ✓           |
| `property:read:internal` | —       | ✓             | ✓                      | △ (chỉ của lead) | ✓             | ✓           |
| `property:update:own`    | —       | ✓             | —                      | —                | ✓             | ✓           |
| `property:update:any`    | —       | —             | —                      | —                | ✓             | ✓           |
| `property:merge`         | —       | —             | —                      | —                | ✓             | ✓           |
| `partner:create`         | —       | ✓             | —                      | —                | ✓             | ✓           |
| `partner:read:masked`    | —       | ✓             | ✓                      | ✓                | ✓             | ✓           |
| `partner:read:full`      | —       | —             | —                      | △ (qua reveal)   | ✓             | ✓           |
| `partner:update`         | —       | △ (own)       | —                      | —                | ✓             | ✓           |
| `lead:read:queue`        | —       | —             | —                      | ✓                | ✓             | ✓           |
| `lead:claim`             | —       | —             | —                      | ✓                | ✓             | ✓           |
| `lead:update:own`        | —       | —             | —                      | ✓                | ✓             | ✓           |
| `lead:contact:reveal`    | —       | —             | —                      | ✓                | ✓             | ✓           |
| `lead:read:all`          | —       | —             | —                      | —                | ✓             | ✓           |
| `moderation:queue`       | —       | —             | ✓                      | —                | ✓             | ✓           |
| `moderation:review`      | —       | —             | ✓                      | —                | ✓             | ✓           |
| `media:upload`           | —       | ✓             | —                      | —                | ✓             | ✓           |
| `media:delete:own`       | —       | ✓             | —                      | —                | ✓             | ✓           |
| `media:delete:any`       | —       | —             | ✓                      | —                | ✓             | ✓           |
| `media:private:read`     | —       | —             | ✓                      | —                | ✓             | ✓           |
| `user:read`              | —       | —             | —                      | —                | ✓             | ✓           |
| `user:create`            | —       | —             | —                      | —                | ✓             | ✓           |
| `user:update`            | —       | —             | —                      | —                | ✓ (trừ Super) | ✓           |
| `role:assign`            | —       | —             | —                      | —                | —             | ✓           |
| `audit:read`             | —       | —             | △ (own listing)        | —                | ✓             | ✓           |
| `audit:export`           | —       | —             | —                      | —                | △ (không PII) | ✓           |
| `system:config`          | —       | —             | —                      | —                | △ (vận hành)  | ✓           |

**Ghi chú:** `△` = có điều kiện theo resource policy bên dưới.

#### 4.4.3. Resource-level policy

RBAC chỉ trả lời "role này có quyền làm loại hành động này không". Policy trả lời "trên bản ghi cụ thể này có được không".

| Policy                          | Quy tắc                                                                                                      | Mã lỗi                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `ListingPolicy.canEdit`         | Collector chỉ sửa `created_by = self` và status ∈ {DRAFT, NEEDS_VERIFICATION}; Admin sửa mọi trừ khi bị khóa | `LISTING_EDIT_FORBIDDEN`                            |
| `ListingPolicy.canApprove`      | Không phải người tạo; status = PENDING_REVIEW; nếu giá ≥ 10 tỷ cần approval thứ hai khác người thứ nhất      | `SELF_APPROVAL_FORBIDDEN`, `DUAL_APPROVAL_REQUIRED` |
| `ListingPolicy.canViewInternal` | Collector chỉ thấy listing mình tạo/được giao; Operator chỉ thấy listing gắn lead mình claim                 | `FORBIDDEN`                                         |
| `PropertyPolicy.canEdit`        | Giống Listing, dựa `created_by`                                                                              | `PROPERTY_EDIT_FORBIDDEN`                           |
| `PropertyPolicy.canMerge`       | Chỉ Admin; không merge nếu có listing PUBLISHED ở cả hai; phải giữ bản ghi chính                             | `MERGE_CONFLICT`                                    |
| `PartnerPolicy.canViewFull`     | Chỉ Admin, hoặc Operator đang có lead claim hợp lệ qua `reveal` (không qua GET thường)                       | `CONTACT_NOT_CLAIMED`                               |
| `PartnerPolicy.canUpdate`       | Collector chỉ sửa partner mình tạo; không sửa `commission_rate` (Admin only)                                 | `COMMISSION_UPDATE_FORBIDDEN`                       |
| `LeadPolicy.canClaim`           | Role hợp lệ; lead status = NEW/RELEASED; province nằm trong scope; không phải lead mình đã đóng              | `LEAD_ALREADY_CLAIMED`                              |
| `LeadPolicy.canReveal`          | `claimed_by = self`; status ∈ {CLAIMED, CONTACTED, VIEWING_SCHEDULED}; claim còn hạn; reason hợp lệ          | `CLAIM_REQUIRED`, `CLAIM_EXPIRED`                   |
| `LeadPolicy.canUpdate`          | Người claim hoặc Admin                                                                                       | `LEAD_NOT_CLAIMED_BY_YOU`                           |
| `UserPolicy.canManage`          | Admin không quản lý Super Admin; không tự đổi role mình; không tự vô hiệu hóa mình                           | `USER_MANAGE_FORBIDDEN`                             |
| `ProvinceScopePolicy`           | Nếu user có scope, mọi resource phải cùng `province_id`                                                      | `PROVINCE_SCOPE_FORBIDDEN`                          |
| `MediaPolicy.canReadPrivate`    | Chỉ Moderator/Admin; mỗi lần đọc sinh signed URL + audit                                                     | `PRIVATE_MEDIA_FORBIDDEN`                           |

**Cài đặt:** mỗi policy là pure function nhận `(actor, resource, action, context)` trả `true` hoặc ném domain error. Guard gọi policy registry theo metadata `@Policy(ListingPolicy, 'canApprove')`.

### 4.5. DTO Stripping & Serialization Interceptor

#### 4.5.1. Ba lớp chống rò rỉ

```mermaid
flowchart LR
    A["Repository row<br/>(có cột nhạy cảm)"] --> B["Service mapper<br/>mapPublicListing()"]
    B --> C["Response DTO<br/>allow-list field"]
    C --> D["SerializeInterceptor<br/>class-transformer excludeExtraneousValues"]
    D --> E["Zod output schema<br/>validate ở test/staging"]
    E --> F["JSON trả client"]
    F --> G["Security test<br/>quét khóa cấm + regex SĐT"]
```

1. **Mapper tường minh:** service không trả row; gọi `toPublicListingDto(row)` được viết tay, liệt kê từng field.
2. **Interceptor toàn cục:** `SerializeInterceptor` dùng `class-transformer` với `excludeExtraneousValues: true` trên class DTO có `@Expose()`. Field không `@Expose` bị loại bỏ, kể cả nếu service lỡ trả thừa.
3. **Zod output validation:** ở `NODE_ENV != production` (và luôn ở test), response được parse bằng schema; nếu có field lạ hoặc thiếu field bắt buộc → 500 và log lỗi (fail fast, không gửi dữ liệu bẩn).

**Ví dụ mapper:**

```ts
// apps/api/src/modules/listings/serializers/public-listing.serializer.ts
export function toPublicListingDto(row: PublicListingRow): PublicListingResponseDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    listingType: row.listingType,
    propertyCategory: row.propertyCategory,
    priceAmount: row.priceAmount,
    priceUnit: row.priceUnit,
    areaM2: row.areaM2,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    publicAddress: row.publicAddress,
    publicLat: row.publicLat,
    publicLng: row.publicLng,
    publicRadiusM: row.publicRadiusM,
    coverImageUrl: row.coverImageUrl,
    verifiedAt: row.verifiedAt,
    isVerified: true,
    unitSummary: row.unitSummary,
  };
}
```

Không có `...row`, không `Object.assign(dto, row)`, không `JSON.parse(JSON.stringify(row))`.

#### 4.5.2. Danh sách khóa cấm (fail CI nếu xuất hiện)

```
exact_address, exact_location, exact_lat, exact_lng,
owner_phone, broker_phone, partner_phone, phone_hash, phone_encrypted,
commission_type, commission_value, commission_min_amount, commissionValue, commissionType, commissionMinAmount, internal_note,
owner_id_card, contract_url, legal_document_url, storage_key,
partner_id, created_by, verified_by, deleted_at
```

**Lưu ý:** `partner_id` bị cấm vì có thể dùng để suy ra danh tính/hoa hồng qua endpoint khác. Nếu UI cần badge "chính chủ", dùng cờ `isVerifiedOwner` thay vì ID.

#### 4.5.3. Kiến trúc test

- `apps/api/test/security/dto-leak.spec.ts`: gọi tất cả endpoint public với fixture đầy đủ; assert không có khóa cấm; assert không khớp regex SĐT/CCCD/email.
- Test chạy trên response thật qua `supertest`, không chỉ unit mapper.
- Test cả HTML render của `apps/web` ở Phase 5: fetch trang chi tiết, kiểm tra `__NEXT_DATA__`, JSON-LD, meta tags.
- CI **fail** nếu test bị skip hoặc số assertion giảm bất thường.

### 4.6. Làm lệch tọa độ (Coordinate Obfuscation)

#### 4.6.1. Yêu cầu

- Khoảng cách `d ∈ [100m, 200m]`.
- Deterministic theo `property_id` + `salt` → cùng một property luôn ra cùng một điểm public (không jitter qua từng request, tránh suy luận bằng trung bình cộng nhiều lần gọi).
- Không suy ra được hướng thật từ điểm public.
- Điểm public phải nằm trên đất liền (kiểm tra thô bằng polygon tỉnh hoặc khoảng cách tới bờ; nếu rơi ra ngoài, thử hướng khác).
- Khi `exact_location` thay đổi, sinh lại trong cùng transaction.

#### 4.6.2. Thuật toán

```
Input: propertyId (uuid), exactLng, exactLat, obfuscationSalt (secret)
1. seed = HMAC-SHA256(obfuscationSalt, propertyId) → 32 bytes
2. u1 = uint32(seed[0..4]) / 2^32
3. u2 = uint32(seed[4..8]) / 2^32
4. d  = 100 + 100 * sqrt(u1)          // phân bố đều theo diện tích vành khuyên
5. bearing = 2π * u2                   // 0..360°
6. destination = pointAtDistance(exactLat, exactLng, d, bearing)
7. Nếu destination ngoài polygon tỉnh/đất liền:
     lặp bearing += 15° tối đa 8 lần, d giảm 10m mỗi vòng
8. Trả (publicLng, publicLat, radius=150)
```

**Công thức destination (haversine):**

```
lat2 = asin( sin(lat1)*cos(d/R) + cos(lat1)*sin(d/R)*cos(bearing) )
lng2 = lng1 + atan2( sin(bearing)*sin(d/R)*cos(lat1),
                     cos(d/R) - sin(lat1)*sin(lat2) )
R = 6_371_008.8 m
```

**Lưu ý thứ tự:** input `lng, lat`; output `lng2, lat2`; khi ghi DB dùng `ST_MakePoint(lng2, lat2)`. Tuyệt đối không đảo.

#### 4.6.3. Vì sao dùng `sqrt(u1)`

Nếu dùng `d = 100 + 100*u1`, mật độ điểm sẽ tập trung ở vành trong (diện tích vành khuyên tăng theo bán kính). `sqrt` giúp phân bố đều trên diện tích, kẻ tấn công không thể suy ra hướng bằng cách lấy trung bình hình học.

#### 4.6.4. Kiểm thử

- Với 10.000 property ngẫu nhiên: 100% khoảng cách trong [100, 200].
- Cùng property gọi 1.000 lần: 1.000 điểm giống nhau.
- Khác property: khoảng cách giữa các điểm public không tương quan với khoảng cách thật (kiểm tra hệ số tương quan < 0.1).
- Điểm public không bao giờ trùng `exact_location`.
- Test với property ven biển Cần Thơ (Cái Răng, Bình Thủy) để đảm bảo không rơi xuống sông.

#### 4.6.5. Hiển thị bản đồ

**Quyết định D-01 (17/11/2026):** dùng **MapLibre GL JS** với tile **OpenFreeMap / OpenStreetMap** (miễn phí) ở giai đoạn 1–2. Không dùng Vietmap cho đến khi có license và có yêu cầu nghiệp vụ cụ thể.

| Hạng mục          | Quyết định                                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| Thư viện          | `maplibre-gl` (web), không dùng Leaflet để tránh hai hệ tọa độ/projection khác nhau                       |
| Nguồn tile        | OpenFreeMap (`https://tiles.openfreemap.org/...`) hoặc tile OSM tự host                                   |
| Cấu hình          | **Chỉ** qua biến `NEXT_PUBLIC_MAP_TILE_URL` + `NEXT_PUBLIC_MAP_STYLE_URL`; component không hardcode URL   |
| Đổi nhà cung cấp  | Đổi biến môi trường, không sửa code component; style JSON phải là MapLibre style spec                     |
| Tìm theo bán kính | Truy vấn trực tiếp bảng `landmarks` trên PostGIS nội bộ (`ST_DWithin`), **không** gọi API geocoding ngoài |
| Geocoding ngược   | Không gọi từ client với tọa độ thật; nếu cần hiển thị địa danh, dùng `public_address` đã lưu sẵn trong DB |
| Attribution       | Bắt buộc hiển thị "© OpenStreetMap contributors" theo ODbL                                                |

**Hiển thị:**

- `Circle` bán kính `public_radius_m` (150m) tại `public_location`, không marker chính xác.
- Popup ghi "Vị trí tương đối — cách trung tâm khu vực khoảng X m".
- Không nhúng tọa độ thật vào URL ảnh tĩnh bản đồ hay query string.
- Khi chuyển sang Vietmap: thêm biến `NEXT_PUBLIC_MAP_TILE_URL` mới + style JSON tương ứng; không đổi schema, không đổi API.

### 4.7. Kiến trúc lưu trữ Cloudflare R2

**Quyết định D-02 (17/11/2026):** **không dùng Cloudflare Images** (dịch vụ trả phí). Toàn bộ xử lý ảnh chạy trong worker nội bộ bằng `sharp`; lưu trữ trên Cloudflare R2 qua S3-compatible SDK. Môi trường local dùng **MinIO** với cùng API S3, cùng tên bucket, chỉ khác endpoint.

#### 4.7.1. Hai bucket

| Thuộc tính | `taydo-public-media`                                 | `taydo-private-docs`                      |
| ---------- | ---------------------------------------------------- | ----------------------------------------- |
| Nội dung   | Ảnh phòng, video review, OG image                    | Sổ hồng, CCCD, hợp đồng ký gửi, giấy phép |
| Truy cập   | CDN công khai qua `media.taydo.vn`                   | Không public; chỉ signed URL              |
| ACL        | Không public bucket; chỉ qua CDN + token             | Private hoàn toàn                         |
| Cache      | `Cache-Control: public, max-age=31536000, immutable` | `no-store`                                |
| Watermark  | Có                                                   | Không                                     |
| Lifecycle  | Giữ bản gốc 90 ngày, giữ variant vô thời hạn         | Giữ theo hợp đồng + 24 tháng              |
| Hotlink    | Chặn qua Referer + signed CDN token (tùy chọn)       | Không áp dụng                             |
| Audit      | Không cần từng lần đọc                               | Bắt buộc mỗi lần sinh URL                 |

Tên bucket là hằng số dùng chung, khai báo một lần trong `packages/shared-types` (hoặc `packages/config`) để API, worker, seed và Docker init script không lệch nhau.

#### 4.7.2. Quy ước key

```
taydo-public-media/
  listings/{listingId}/original/{mediaId}.{ext}
  listings/{listingId}/thumb/{mediaId}.webp
  listings/{listingId}/detail/{mediaId}.webp
  listings/{listingId}/og/{mediaId}.jpg
  listings/{listingId}/video/{mediaId}.mp4
  listings/{listingId}/video/{mediaId}.jpg        # poster
  properties/{propertyId}/...
taydo-private-docs/
  partners/{partnerId}/legal/{mediaId}.{ext}
  properties/{propertyId}/contracts/{mediaId}.{ext}
  users/{userId}/identity/{mediaId}.{ext}
```

- Không dùng tên file gốc của người dùng (chống path traversal, lộ thông tin).
- `mediaId` là UUID v7.
- Không bao giờ trả `storage_key` ra ngoài; DTO chỉ trả URL CDN đã build.

#### 4.7.3. Luồng upload

```mermaid
sequenceDiagram
    autonumber
    participant U as Admin UI
    participant API as apps/api/media
    participant R2 as R2
    participant Q as BullMQ
    participant W as Worker

    U->>API: POST /internal/media/presign {fileName, mimeType, size, ownerType, ownerId, isPrivate}
    API->>API: Validate MIME + size + quyền + quota
    API->>R2: Tạo presigned PUT (5 phút)
    API->>API: INSERT media_assets (status=UPLOADING)
    API-->>U: {mediaId, uploadUrl, headers}
    U->>R2: PUT file trực tiếp
    U->>API: POST /internal/media/:id/complete {checksum}
    API->>R2: HEAD object, kiểm tra size + magic bytes
    API->>API: UPDATE status=PROCESSING
    API->>Q: enqueue media.image hoặc media.video
    Q->>W: job
    W->>R2: GET original
    W->>W: strip EXIF → resize → watermark → encode
    W->>R2: PUT variants
    W->>API: UPDATE status=READY + variants
    API-->>U: (poll hoặc webhook) READY
```

**Giới hạn:**

| Loại    | MIME cho phép                                         | Dung lượng tối đa | Số lượng   |
| ------- | ----------------------------------------------------- | ----------------- | ---------- |
| Ảnh     | `image/jpeg`, `image/png`, `image/webp`, `image/heic` | 15 MB             | 20/listing |
| Video   | `video/mp4`, `video/quicktime`                        | 150 MB, ≤ 60s     | 2/listing  |
| Giấy tờ | `application/pdf`, `image/jpeg`, `image/png`          | 25 MB             | 10/partner |

- Kiểm tra magic bytes, không tin `Content-Type`.
- Presigned URL chỉ cho đúng key đã đăng ký, không cho ghi đè key khác.
- Virus scan (ClamAV) ở Phase 4 cho giấy tờ; nếu nhiễm → `status=FAILED`, xóa object, cảnh báo.

#### 4.7.4. Signed URL

- Chỉ dùng cho `taydo-private-docs`.
- TTL tối đa 300 giây, mặc định 120 giây.
- Endpoint `GET /internal/media/:id/private-url` kiểm tra `MediaPolicy.canReadPrivate`, ghi audit `PRIVATE_DOC_ACCESS` với `mediaId`, `ownerType`, `ownerId`, `reason`.
- Response header `Cache-Control: no-store`.
- Không log URL đã ký (chứa chữ ký).

### 4.8. Pipeline media với BullMQ + Sharp/FFmpeg

**Quyết định D-02:** tự vận hành pipeline, **không** dùng Cloudflare Images. Lý do: watermark thương hiệu "TayDo Rental" phải áp dụng nhất quán, giấy tờ pháp lý phải nằm ở bucket private, và chi phí biến đổi theo số ảnh là không phù hợp ở giai đoạn tăng trưởng. `sharp` dùng libvips (native, nhanh) và chạy trong cùng `worker.ts` đã có, không cần thêm dịch vụ.

#### 4.8.1. Queue

| Queue          | Job                 | Concurrency | Retry | Backoff         | Timeout |
| -------------- | ------------------- | ----------- | ----- | --------------- | ------- |
| `media.image`  | `image.process`     | 4           | 3     | exponential 5s  | 120s    |
| `media.video`  | `video.process`     | 1           | 2     | exponential 30s | 600s    |
| `listing.ttl`  | `listing.ttl.scan`  | 1           | 3     | fixed 60s       | 300s    |
| `lead.claim`   | `lead.claim.expire` | 1           | 3     | fixed 30s       | 60s     |
| `lead.stale`   | `lead.stale.scan`   | 1           | 2     | fixed 300s      | 120s    |
| `notification` | `notification.send` | 5           | 5     | exponential 10s | 30s     |
| `sitemap`      | `sitemap.refresh`   | 1           | 2     | fixed 300s      | 180s    |

**Cấu hình chung:** `removeOnComplete: { age: 86400, count: 1000 }`, `removeOnFail: false` (giữ để điều tra), `attempts` như trên, `jobId` idempotent.

#### 4.8.2. Ảnh

```
Input: original (JPEG/PNG/HEIC/WebP)
1. sharp(buffer).rotate()                     # tự xoay theo EXIF
2. .withMetadata({})                          # xóa toàn bộ metadata, gồm GPS
3. Tạo các variant:
   - thumb:  resize(400, null, fit inside), webp q=72, avif q=50
   - detail: resize(1200, null, fit inside), webp q=78, avif q=58
   - og:     resize(1200, 630, fit cover), jpeg q=80
4. Watermark:
   - composite SVG logo + chữ "TayDo Rental" góc dưới phải
   - opacity 0.55, margin 24px, scale theo cạnh ngắn (8%)
   - không áp dụng cho media private (giấy tờ, CCCD, hợp đồng)
5. Output buffer → R2 public với Content-Type đúng
6. UPDATE media_assets SET status=READY, variants={...}, width, height, checksum
```

**Quy tắc watermark:**

- Không đè lên mặt người/biển số (không tự phát hiện ở Phase 1; đặt góc cố định).
- Với ảnh quá nhỏ (< 200px), watermark scale 12% và margin 8px.
- Logo dùng PNG nền trong suốt, không dùng chữ mờ khó đọc.
- Video: overlay logo tĩnh góc dưới phải, hiển thị suốt thời lượng, opacity 0.55.

#### 4.8.3. Video

```
Input: MP4/MOV ≤ 60s
1. ffprobe: kiểm tra duration, codec, resolution, có audio không
2. ffmpeg:
   - scale + pad: 720x1280 (9:16), pad màu đen nếu khác tỉ lệ
   - codec: libx264, preset medium, crf 23, profile high, level 4.0
   - audio: aac 128k, 44.1kHz, stereo (nếu có)
   - faststart
   - watermark overlay (logo PNG, bottom-right)
   - strip metadata: -map_metadata -1
3. Tạo poster JPEG từ frame 1s
4. Upload variant + poster
5. UPDATE media_assets status=READY
```

**Giới hạn:** từ chối video > 60s hoặc > 150MB; từ chối video có resolution gốc < 480p (cảnh báo chất lượng).

#### 4.8.4. Idempotency & lỗi

- `jobId = media:{mediaId}:{variant}` để retry không tạo bản ghi mới.
- Nếu job chạy lại sau khi đã READY: kiểm tra `status` và `checksum`; bỏ qua nếu không đổi.
- Lỗi tạm thời (R2 5xx, timeout): retry.
- Lỗi vĩnh viễn (file hỏng, MIME sai): `status=FAILED`, `processing_error` lưu mã lỗi (không lưu stack), thông báo UI.
- Dead-letter: sau số lần retry tối đa, job vào `failed`; alert nếu > 5 job failed/giờ.

### 4.9. Cron & job nền

| Job                  | Lịch            | Việc làm                                              | Idempotent                    | Alert                   |
| -------------------- | --------------- | ----------------------------------------------------- | ----------------------------- | ----------------------- |
| `listing.ttl.scan`   | Mỗi giờ, phút 5 | Chuyển tin hết hạn, archive sau 72h, gửi nhắc T−48h   | Có (theo status + expires_at) | Nếu không chạy > 2h     |
| `lead.claim.expire`  | Mỗi 10 phút     | Release lead hết hạn claim                            | Có                            | Nếu > 20% lead hết hạn  |
| `lead.stale.scan`    | Mỗi 6 giờ       | Cảnh báo lead NEW > 48h, đóng lead > 7 ngày           | Có                            | Có                      |
| `sold.out.scan`      | Mỗi 15 phút     | Chuyển listing RENTED_SOLD khi hết phòng (delay 15m)  | Có                            | Không                   |
| `sitemap.refresh`    | Mỗi 6 giờ       | Sinh sitemap theo tỉnh, ping search engine            | Có                            | Nếu lỗi 2 lần liên tiếp |
| `audit.chain.verify` | Mỗi ngày 02:00  | Kiểm tra hash chain audit                             | Có                            | Ngay nếu lệch           |
| `media.cleanup`      | Mỗi ngày 03:00  | Xóa original public > 90 ngày, orphan UPLOADING > 24h | Có                            | Không                   |

**Khóa chống chạy trùng:** `pg_advisory_lock` cho job toàn cục; BullMQ repeatable job với `jobId` cố định. Worker chỉ chạy cron trên một replica được chỉ định (`WORKER_ROLE=cron`).

### 4.10. Tìm kiếm & cache

- **Nguồn chuẩn:** PostgreSQL. Không dùng Elasticsearch ở giai đoạn 1.
- **FTS tiếng Việt:** cột generated `search_vector tsvector` từ `unaccent(title || ' ' || description || ' ' || public_address || ' ' || array_to_string(aliases, ' '))`, cấu hình `simple`, kèm `pg_trgm` cho tìm gần đúng.
- **Không gian:** `ST_DWithin(public_location, landmark.location, radius)`; sắp xếp theo `ST_Distance`.
- **Cache:** Redis key `search:v1:{province}:{hash(filters)}` TTL 60 giây; invalidate theo tag khi listing publish/update/archive.
- **ISR web:** trang chi tiết revalidate 300 giây; trang danh sách 60 giây; webhook `revalidate` khi trạng thái listing đổi.
- **Chống cache rò rỉ:** không cache response nội bộ; public response có `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`; riêng lead `no-store`.

---

## 5. Bảo mật API chi tiết

### 5.1. Middleware/Guard order

```
1. RequestIdInterceptor        → gắn X-Request-Id
2. LoggerInterceptor           → log method, path, status, duration (mask)
3. RateLimitGuard              → Redis sliding window
4. CsrfGuard                   → chỉ với method không an toàn + cookie auth
5. JwtAuthGuard                → verify access token, load session
6. TwoFactorGuard              → kiểm tra enrollment/step-up
7. RolesGuard                  → permission từ role
8. ResourcePolicyGuard         → policy theo metadata
9. ZodValidationPipe           → body/query/params
10. Controller → Service
11. SerializeInterceptor       → DTO allow-list
12. AuditInterceptor           → ghi audit nếu có metadata
13. ExceptionFilter            → format lỗi, không lộ stack
```

### 5.2. Rate limit

| Nhóm endpoint                             | Giới hạn                   | Khóa             |
| ----------------------------------------- | -------------------------- | ---------------- |
| `POST /public/leads`                      | 5/phút/IP, 20/giờ/IP       | IP + fingerprint |
| `GET /public/listings`                    | 120/phút/IP                | IP               |
| `GET /public/listings/:slug`              | 60/phút/IP                 | IP               |
| `POST /internal/auth/login`               | 20/15 phút/IP              | IP               |
| `POST /internal/auth/refresh`             | 60/15 phút/IP              | IP               |
| `POST /internal/leads/:id/contact-reveal` | 30/giờ/user, 200/ngày/user | user             |
| `POST /internal/media/presign`            | 100/giờ/user               | user             |
| Toàn bộ internal                          | 600/phút/user              | user             |
| Toàn bộ public                            | 3000/phút/IP               | IP               |

Vượt giới hạn → `429 RATE_LIMITED` + `Retry-After`. Không tiết lộ ngưỡng chính xác trong message.

> **Ghi nhận triển khai Phase 2 (17/11/2026).** `apps/api` dùng `RateLimitService` — cửa sổ trượt **trong tiến trình** (`Map`), chưa dùng Redis. Giới hạn hiện áp dụng: login 20/15 phút/IP, refresh 60/15 phút/IP, 2FA verify dùng chung bucket refresh. Bù lại việc không có rate limit theo email, cơ chế khoá tài khoản theo `failed_login_count` (5 lần → khoá 15 phút, 10 lần → khoá 1 giờ) vẫn bảo vệ brute force. Khi chạy nhiều instance hoặc sau Phase 3, phải chuyển bộ đếm sang Redis để giới hạn có hiệu lực toàn cụm — ghi ở `docs/AGENT_PROGRESS.md` mục 6.2.

### 5.3. Headers bảo mật

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Content-Security-Policy: default-src 'self'; img-src 'self' https://media.domain.com data:; media-src 'self' https://media.domain.com; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(self), microphone=(), geolocation=(self), payment=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-site
```

- CSP không dùng `unsafe-eval`; nếu thư viện bắt buộc, ghi ADR.
- Nonce cho inline script nếu cần (Next.js hỗ trợ).
- Admin SPA và web dùng CSP riêng.

### 5.4. Validation & injection

- Mọi input qua Zod; không tin `req.body` sau khi parse nếu chưa qua schema.
- Drizzle dùng parameterized query mặc định; **cấm** nối chuỗi SQL với input người dùng.
- `ORDER BY` động chỉ cho phép tập cột whitelist (`price`, `area`, `created_at`, `distance`).
- `LIKE`/`ILIKE` escape `%`, `_`, `\`.
- Giới hạn `pageSize ≤ 100`, `page ≥ 1`, chuỗi tìm kiếm ≤ 200 ký tự.
- Upload: kiểm tra magic bytes, không dùng tên file làm path.
- SSRF: không fetch URL do người dùng nhập; media chỉ upload trực tiếp.

### 5.5. Xử lý lỗi

Format:

```json
{
  "error": {
    "code": "LISTING_NOT_FOUND",
    "message": "Không tìm thấy tin đăng.",
    "details": [],
    "requestId": "01J8Z9K3M4N5P6Q7R8S9T0"
  }
}
```

- `message` tiếng Việt, thân thiện; `code` ổn định cho client.
- Không trả tên bảng, câu SQL, stack, phiên bản thư viện.
- Lỗi validation trả `details: [{field, code, message}]`.
- 500 luôn generic; chi tiết vào Sentry với `requestId`.

### 5.6. Bảo vệ audit log

- `audit_logs` chỉ INSERT; trigger chặn UPDATE/DELETE.
- Mỗi bản ghi có `prev_hash` (hash bản ghi trước) và `entry_hash = SHA256(prev_hash || canonical_json(payload))`.
- Job `audit.chain.verify` kiểm tra toàn chuỗi; nếu lệch → alert P1, khóa export.
- Ở giai đoạn 1–2 bảng chưa partition; khi vượt 5 triệu bản ghi, chuyển sang partition theo tháng với PK `(id, created_at)`, retention 24 tháng; partition cũ chuyển sang storage lạnh (R2) dưới dạng file nén + hash manifest.
- Quyền DB: role ứng dụng chỉ có `INSERT` trên `audit_logs`, không `UPDATE`/`DELETE`; role migration mới có DDL.
- Export audit cần `audit:export` + 2FA step-up + ghi audit mới.

### 5.7. Quản lý bí mật

| Bí mật                                       | Nơi lưu                      | Xoay vòng                                                           |
| -------------------------------------------- | ---------------------------- | ------------------------------------------------------------------- |
| `DATABASE_URL`                               | Secret manager               | 180 ngày                                                            |
| `REDIS_URL`                                  | Secret manager               | 180 ngày                                                            |
| `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` (ES256) | Secret manager               | 365 ngày, có `kid` để xoay không downtime                           |
| `PHONE_HASH_PEPPER`                          | Secret manager, tách khỏi DB | 365 ngày (rehash có kế hoạch)                                       |
| `PII_ENCRYPTION_KEY` (AES-256-GCM)           | KMS/secret manager           | 365 ngày, hỗ trợ nhiều key version                                  |
| `R2_ACCESS_KEY` / `R2_SECRET_KEY`            | Secret manager               | 90 ngày                                                             |
| `CSRF_SECRET`                                | Secret manager               | 180 ngày                                                            |
| `OBFUSCATION_SALT`                           | Secret manager               | 365 ngày (đổi sẽ đổi toàn bộ public_location — cần job re-generate) |

**Quy tắc:** không có bí mật trong `.env.example`; chỉ tên biến. Không log bí mật. Không đưa bí mật vào build arg Docker.

---

## 6. Biến môi trường

### 6.1. Chung

| Biến         | Bắt buộc | Mô tả                                             |
| ------------ | -------- | ------------------------------------------------- |
| `NODE_ENV`   | Có       | `development` / `test` / `staging` / `production` |
| `APP_PORT`   | Có       | Mặc định 3001                                     |
| `APP_URL`    | Có       | URL public của web                                |
| `API_URL`    | Có       | URL public của API                                |
| `ADMIN_URL`  | Có       | URL admin                                         |
| `LOG_LEVEL`  | Có       | `debug` / `info` / `warn` / `error`               |
| `SENTRY_DSN` | Không    | Bật ở staging/production                          |

### 6.2. Database & Redis

| Biến                | Bắt buộc | Mô tả            |
| ------------------- | -------- | ---------------- |
| `DATABASE_URL`      | Có       | `postgres://...` |
| `DATABASE_POOL_MIN` | Không    | Mặc định 2       |
| `DATABASE_POOL_MAX` | Không    | Mặc định 20      |
| `REDIS_URL`         | Có       | `redis://...`    |
| `REDIS_PREFIX`      | Không    | Tiền tố key      |

### 6.3. Auth

| Biến                 | Bắt buộc | Mô tả                       |
| -------------------- | -------- | --------------------------- |
| `JWT_PRIVATE_KEY`    | Có       | PEM ES256                   |
| `JWT_PUBLIC_KEY`     | Có       | PEM ES256                   |
| `JWT_ACCESS_TTL`     | Có       | `900` (giây)                |
| `JWT_REFRESH_TTL`    | Có       | `604800` (giây)             |
| `JWT_ISSUER`         | Có       | `rental-api`                |
| `JWT_AUDIENCE`       | Có       | `rental-admin`              |
| `PHONE_HASH_PEPPER`  | Có       | Chuỗi ≥ 32 byte             |
| `PII_ENCRYPTION_KEY` | Có       | Base64 32 byte              |
| `PII_KEY_VERSION`    | Có       | Số nguyên, mặc định 1       |
| `OBFUSCATION_SALT`   | Có       | Chuỗi ≥ 32 byte             |
| `COOKIE_DOMAIN`      | Không    | Để trống nếu dùng `__Host-` |

### 6.4. Storage

Cùng một bộ biến cho R2 (staging/production) và MinIO (local). Chỉ `S3_ENDPOINT` thay đổi.

| Biến                      | Bắt buộc | Mô tả                                                                                   |
| ------------------------- | -------- | --------------------------------------------------------------------------------------- |
| `S3_ENDPOINT`             | Có       | Local: `http://localhost:9000`; R2: `https://<account>.r2.cloudflarestorage.com`        |
| `S3_REGION`               | Có       | `auto` với R2; `us-east-1` với MinIO                                                    |
| `S3_ACCESS_KEY`           | Có       |                                                                                         |
| `S3_SECRET_KEY`           | Có       |                                                                                         |
| `S3_FORCE_PATH_STYLE`     | Không    | `true` với MinIO, `false` với R2                                                        |
| `S3_PUBLIC_BUCKET`        | Có       | `taydo-public-media`                                                                    |
| `S3_PRIVATE_BUCKET`       | Có       | `taydo-private-docs`                                                                    |
| `S3_PUBLIC_BASE_URL`      | Có       | Local: `http://localhost:9000/taydo-public-media`; production: `https://media.taydo.vn` |
| `MEDIA_MAX_IMAGE_MB`      | Không    | 15                                                                                      |
| `MEDIA_MAX_VIDEO_MB`      | Không    | 150                                                                                     |
| `MEDIA_WATERMARK_TEXT`    | Không    | `TayDo Rental`                                                                          |
| `MEDIA_VARIANT_THUMB_PX`  | Không    | 400                                                                                     |
| `MEDIA_VARIANT_DETAIL_PX` | Không    | 1200                                                                                    |

### 6.5. Frontend

| Biến                          | Bắt buộc   | Mô tả                                                                  |
| ----------------------------- | ---------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`         | Có         | URL API cho web                                                        |
| `NEXT_PUBLIC_MEDIA_URL`       | Có         | CDN media                                                              |
| `NEXT_PUBLIC_MAP_TILE_URL`    | Có         | Tile server; mặc định OpenFreeMap, đổi sang Vietmap không cần sửa code |
| `NEXT_PUBLIC_MAP_STYLE_URL`   | Có         | MapLibre style JSON tương ứng tile server                              |
| `NEXT_PUBLIC_MAP_ATTRIBUTION` | Không      | Mặc định "© OpenStreetMap contributors"                                |
| `NEXT_PUBLIC_SITE_URL`        | Có         | Canonical site                                                         |
| `VITE_API_URL`                | Có (admin) | URL API cho admin                                                      |
| `REVALIDATE_SECRET`           | Có         | Webhook ISR                                                            |

**Validate bằng Zod lúc khởi động:** thiếu biến bắt buộc → process exit với message rõ ràng. Không có fallback bí mật trong code.

---

## 7. Triển khai & vận hành

### 7.1. Môi trường

| Môi trường | Mục đích     | Dữ liệu                               | Truy cập               |
| ---------- | ------------ | ------------------------------------- | ---------------------- |
| Local      | Phát triển   | Seed giả + vài tin mẫu                | Developer              |
| Test (CI)  | Test tự động | Container PostGIS tạm                 | CI                     |
| Staging    | UAT, demo    | Dữ liệu ẩn danh, có thể dùng seed lớn | Nội bộ                 |
| Production | Khách thật   | Dữ liệu thật                          | Công khai có kiểm soát |

### 7.2. Topology production

```mermaid
graph TB
    CF["Cloudflare<br/>DNS + WAF + CDN"] --> WEB["apps/web<br/>2+ replica"]
    CF --> ADMIN["apps/admin<br/>static + Cloudflare Access"]
    CF --> API["apps/api HTTP<br/>2+ replica"]
    API --> PGPRIMARY[("PostgreSQL Primary<br/>PostGIS")]
    PGPRIMARY --> PGREPLICA[("Read Replica<br/>search/report")]
    API --> REDIS[("Redis<br/>Managed")]
    API --> R2P[("R2 public")]
    API --> R2X[("R2 private")]
    WORKER["apps/api worker<br/>1-2 replica"] --> PGPRIMARY
    WORKER --> REDIS
    WORKER --> R2P
    WORKER --> R2X
    API --> SENTRY["Sentry"]
    WORKER --> SENTRY
    API --> OTEL["OpenTelemetry Collector"]
```

- Admin bảo vệ thêm bằng Cloudflare Access (SSO hoặc OTP email) trước khi vào SPA; API vẫn kiểm tra JWT độc lập.
- Database không mở public; chỉ truy cập qua private network/VPC.
- Redis có TLS + password, không expose internet.
- Worker chạy cron chỉ trên một replica (`WORKER_ROLE=cron`) để tránh trùng lịch; replica còn lại `WORKER_ROLE=media`.

### 7.3. CI/CD gates

| Gate              | Điều kiện fail                                          |
| ----------------- | ------------------------------------------------------- |
| Lint              | Bất kỳ warning nào ở mức error                          |
| Typecheck         | Bất kỳ lỗi TS                                           |
| Unit test         | Coverage giảm > 2% hoặc test fail                       |
| Security test     | Bất kỳ test DTO/authorization/obfuscation fail          |
| Migration         | Migration không chạy được trên DB trống hoặc thiếu down |
| Bundle size (web) | Tăng > 10% so với baseline                              |
| Secret scan       | Phát hiện chuỗi giống secret                            |
| Dependency audit  | Lỗ hổng high/critical chưa được xử lý                   |

**Quy trình deploy:**

1. PR → CI đầy đủ → review 1 người (2 người nếu chạm bảo mật/schema).
2. Merge `main` → deploy staging tự động.
3. Smoke test staging (health, login, public listing, lead).
4. Tag release → deploy production theo blue/green hoặc rolling.
5. Migration chạy trước app deploy, theo nguyên tắc **expand → migrate → contract** (không drop cột ngay).

### 7.4. Backup & phục hồi

| Hạng mục               | Tần suất                 | Giữ      | Ghi chú                         |
| ---------------------- | ------------------------ | -------- | ------------------------------- |
| PostgreSQL base backup | Hằng ngày                | 30 ngày  | Mã hóa, khác region             |
| WAL archiving          | Liên tục                 | 7 ngày   | PITR                            |
| R2 private docs        | Versioning + replication | 24 tháng | Không public                    |
| R2 public media        | Versioning               | 90 ngày  | Có thể tái tạo từ original      |
| Audit export           | Hằng tháng               | 24 tháng | File + hash manifest, immutable |

**RPO ≤ 5 phút, RTO ≤ 2 giờ.** Diễn tập phục hồi mỗi quý; ghi biên bản vào `docs/operations/drills.md` (tạo ở Phase 1).

---

## 8. Quan sát & cảnh báo

### 8.1. Log

- JSON structured: `timestamp`, `level`, `service`, `requestId`, `userId` (không PII), `route`, `status`, `durationMs`, `errorCode`.
- Mask tự động: `phone`, `email`, `token`, `cookie`, `authorization`, `password`, `otp`.
- Không log body của endpoint auth, lead, contact-reveal.
- Log retention 30 ngày (production), 7 ngày (staging).

### 8.2. Metrics

| Metric                      | Kiểu      | Ngưỡng cảnh báo                      |
| --------------------------- | --------- | ------------------------------------ |
| `http_request_duration_p95` | histogram | > 800ms (public), > 400ms (internal) |
| `http_error_rate_5xx`       | counter   | > 1% trong 5 phút                    |
| `auth_login_failures`       | counter   | > 50/5 phút                          |
| `contact_reveal_total`      | counter   | > 50/giờ (toàn hệ thống)             |
| `listing_ttl_expired_total` | gauge     | > 20% tổng PUBLISHED                 |
| `media_job_failed_total`    | counter   | > 5/giờ                              |
| `db_connection_pool_usage`  | gauge     | > 80%                                |
| `redis_memory_usage`        | gauge     | > 80%                                |
| `audit_chain_verify_failed` | gauge     | > 0 (P1)                             |
| `cron_last_success_age`     | gauge     | > 2h với TTL                         |

### 8.3. Alert & on-call

| Mức | Ví dụ                                                        | Kênh                       | Phản hồi   |
| --- | ------------------------------------------------------------ | -------------------------- | ---------- |
| P1  | Rò rỉ dữ liệu, audit chain lệch, DB down, cron TTL chết > 4h | Điện thoại + Slack + email | ≤ 15 phút  |
| P2  | 5xx > 5%, login fail bất thường, R2 lỗi                      | Slack + email              | ≤ 1 giờ    |
| P3  | Job fail lẻ, chậm nhẹ                                        | Slack                      | Trong ngày |

### 8.4. SLO giai đoạn 1

- API public uptime ≥ 99.9%/tháng.
- p95 trang chi tiết ≤ 800ms (TTFB, cache hit).
- Lead tạo thành công ≥ 99.5%.
- Không có sự cố rò rỉ PII (zero tolerance).

---

## 9. Kiểm thử bảo mật bắt buộc

| Test                     | Nội dung                                             | Phase |
| ------------------------ | ---------------------------------------------------- | ----- |
| `dto-leak.spec.ts`       | Public DTO không chứa khóa cấm, không khớp regex PII | 3     |
| `obfuscation.spec.ts`    | Khoảng cách 100–200m, deterministic, không đảo trục  | 3     |
| `authz-matrix.spec.ts`   | Mọi role × permission × resource ownership           | 2–3   |
| `self-approval.spec.ts`  | Collector/Admin tự duyệt → 403                       | 3     |
| `contact-reveal.spec.ts` | Claim + audit + rollback khi audit lỗi               | 6     |
| `jwt.spec.ts`            | Rotation, reuse detection, expired, wrong audience   | 2     |
| `2fa.spec.ts`            | Bắt buộc, replay, recovery code                      | 2     |
| `media-private.spec.ts`  | Private doc không lộ, signed URL hết hạn             | 4     |
| `ttl.spec.ts`            | Cron idempotent, ẩn khỏi search, archive 72h         | 6     |
| `rate-limit.spec.ts`     | Ngưỡng hoạt động, không bypass qua header            | 2     |
| `sql-injection.spec.ts`  | Filter/sort độc hại không ảnh hưởng query            | 3     |

---

## 10. Checklist review kiến trúc cho mỗi PR

- [ ] Không có import chéo `apps/*` trong `packages/*`.
- [ ] Controller không gọi repository; service không nhận `Request`.
- [ ] Không có `any`, `@ts-ignore`, `console.log`.
- [ ] Endpoint mới có DTO + Zod + OpenAPI + test.
- [ ] Dữ liệu nhạy cảm mới được thêm vào danh sách cấm và test DTO.
- [ ] Query không gian dùng index GiST và đúng thứ tự `(lng, lat)`.
- [ ] Transaction cho thao tác ghi nhiều bảng.
- [ ] Audit cho hành động nhạy cảm.
- [ ] Migration có down + được test.
- [ ] Tài liệu `03` được cập nhật nếu schema/API đổi.

---

## 11. Liên kết

- Nghiệp vụ: [`01-system-overview-and-business-rules.md`](./01-system-overview-and-business-rules.md)
- Schema/API: [`03-database-and-api-design.md`](./03-database-and-api-design.md)
- ADR: [`04-adr-decisions.md`](./04-adr-decisions.md)
- Tiến độ: [`AGENT_PROGRESS.md`](./AGENT_PROGRESS.md)
