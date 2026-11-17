# AGENT_PROGRESS — Bảng điều khiển tiến độ & Nhật ký phiên

> **Single Source of Truth** cho tiến độ dự án.
> **Cập nhật lần cuối:** 17/11/2026 — Phiên #01b (phát hành kho mã nguồn)
> **Trạng thái tổng:** Phase 0 ✅ Hoàn thành · Phase 1 ⬜ Chưa bắt đầu
> **Quy tắc:** Mọi Agent phải đọc tệp này **đầu tiên** và cập nhật **cuối cùng** trong mỗi phiên.

---

## 0. Cách đọc tệp này

| Mục | Dùng để |
|---|---|
| [1. Bảng trạng thái](#1-bảng-trạng-thái-tổng) | Biết ngay đang ở đâu |
| [2. Phase 0](#2-phase-0--tài-liệu-kiến-trúc--quy-tắc-agent-) | Xác nhận nền tảng tài liệu |
| [3. Phase 1 → 6](#3-phase-1--khởi-tạo-monorepo--hạ-tầng-dữ-liệu-) | Task chi tiết từng lát cắt |
| [4. Nhật ký phiên](#4-nhật-ký-phiên-làm-việc) | Lịch sử quyết định, kiểm chứng |
| [5. Nhiệm vụ Phiên #02](#5-nhiệm-vụ-cho-phiên-02-) | Việc phải làm tiếp theo |
| [6. Blockers & rủi ro](#6-blockers--rủi-ro) | Vướng mắc cần gỡ |
| [7. Quy ước cập nhật](#7-quy-ước-cập-nhật-tiến-độ) | Cách tick, cách ghi log |

**Chú giải trạng thái:**

- ✅ **DONE** — đã hoàn thành và qua kiểm chứng.
- 🟡 **IN PROGRESS** — đang làm, chưa qua cổng kiểm chứng.
- ⬜ **NOT STARTED** — chưa bắt đầu.
- ⛔ **BLOCKED** — đang bị chặn, xem mục 6.
- 🔁 **REOPENED** — đã xong nhưng phát hiện lỗi, cần làm lại.

---

## 1. Bảng trạng thái tổng

| Phase | Tên | Trạng thái | Tiến độ | Cổng kiểm chứng | Phiên |
|---|---|---|---|---|---|
| 0 | Tài liệu kiến trúc & quy tắc Agent | ✅ DONE | 100% | 7 tệp tài liệu, 22 BR, 19 sơ đồ Mermaid, 5 ADR | #01 |
| 1 | Khởi tạo Monorepo & hạ tầng dữ liệu | ⬜ NOT STARTED | 0% | `pnpm install && pnpm build && pnpm db:migrate && pnpm db:seed` xanh | #02 |
| 2 | Core Backend: Auth, RBAC, Audit, Địa lý | ⬜ NOT STARTED | 0% | Login + 2FA + RBAC matrix + audit + landmarks Cần Thơ | #03–#04 |
| 3 | Nguồn cung & Kiểm duyệt | ⬜ NOT STARTED | 0% | Tạo property/unit/listing, chống trùng 50m, duyệt chéo, public DTO sạch | #05–#07 |
| 4 | Media Pipeline & Admin CRM | ⬜ NOT STARTED | 0% | Upload → watermark/variant; nhập liệu mobile; signed URL private | #08–#09 |
| 5 | Cổng trưng bày khách hàng | ⬜ NOT STARTED | 0% | Web SSR/ISR, tìm quanh landmark, video 9:16, SEO | #10–#12 |
| 6 | Luồng chốt khách, TTL & ra mắt | ⬜ NOT STARTED | 0% | E2E lead→claim→reveal→close; cron TTL; security suite xanh | #13–#15 |

**Mốc ra mắt (Production Launch — Cần Thơ):** sau Phase 6, chưa đặt ngày cứng cho đến khi Phase 3 hoàn thành và có dữ liệu thật.

**Quy tắc vàng:** Không mở Phase N+1 khi cổng kiểm chứng Phase N chưa xanh. Không đánh dấu ✅ khi còn test bảo mật fail.

---

## 2. Phase 0 — Tài liệu kiến trúc & quy tắc Agent ✅

**Mục tiêu:** Thiết lập nguồn chân lý duy nhất cho nghiệp vụ, kiến trúc, dữ liệu, bảo mật và quy trình Agent trước khi viết bất kỳ dòng code ứng dụng nào.

**Thời gian:** Phiên #01 — 17/11/2026.

### 2.1. Checklist deliverables

- [x] Tạo `AGENTS.md` tại thư mục gốc — hiến pháp vận hành, 6 luật cấm, DoD, quy trình phiên.
- [x] Tạo `docs/README.md` — mục lục, sơ đồ kiến trúc tổng quan, quy trình 6 lát cắt dọc, quy ước thuật ngữ.
- [x] Tạo `docs/01-system-overview-and-business-rules.md` — bối cảnh Cần Thơ, 6 nhóm actor + 2 thực thể CRM, 22 quy tắc `BR-01` → `BR-22`, 2 state machine, KPI.
- [x] Tạo `docs/02-system-architecture-and-security.md` — cây monorepo, 13 module API, 11 lớp bảo vệ, auth/2FA, RBAC + policy, DTO stripping, obfuscation, R2, BullMQ.
- [x] Tạo `docs/03-database-and-api-design.md` — ERD, 20+ bảng chi tiết, index, FTS tiếng Việt, hợp đồng API public/internal, so sánh DTO.
- [x] Tạo `docs/04-adr-decisions.md` — 5 ADR chuẩn (001 → 005) kèm phương án bị loại và điều kiện xem lại.
- [x] Tạo `docs/AGENT_PROGRESS.md` — tệp này, theo dõi 7 Phase và nhật ký phiên.
- [x] Ghi nhận Phiên #01 hoàn thành và chỉ định nhiệm vụ Phiên #02.

### 2.2. Checklist chất lượng nội dung

- [x] Không có `TODO`, `FIXME`, `...tương tự...`, `sẽ bổ sung sau` trong nội dung (các từ khóa xuất hiện chỉ trong câu quy tắc/ lệnh kiểm tra, không phải chỗ khuyết nội dung).
- [x] Đủ 22 quy tắc nghiệp vụ, mỗi quy tắc có: phát biểu, lý do, cưỡng chế, kiểm thử.
- [x] Đủ 2 sơ đồ trạng thái: Listing (8 trạng thái) và Lead (9 trạng thái).
- [x] Đủ 4 dòng sản phẩm với quy tắc riêng (`BR-22.1` → `BR-22.4`).
- [x] ERD bao phủ 20 bảng; mỗi bảng có cột, kiểu, null, ràng buộc, index.
- [x] Danh sách khóa cấm DTO public được định nghĩa thống nhất ở 3 tệp (`AGENTS`, `02`, `03`).
- [x] Thuật toán làm lệch tọa độ có công thức, thứ tự `(lng, lat)`, kiểm thử biên.
- [x] Hợp đồng API có ví dụ JSON public và internal, bảng đối chiếu field.
- [x] 5 ADR có bối cảnh, quyết định, lý do, hệ quả, phương án loại, điều kiện xem lại.
- [x] Tất cả liên kết tương đối giữa các tệp hợp lệ.
- [x] Tất cả khối Mermaid có mở/đóng cân bằng.

### 2.3. Kiểm chứng đã chạy

| Kiểm tra | Kết quả |
|---|---|
| Đếm quy tắc `BR-` | 22/22 |
| Đếm khối Mermaid | 19 khối, cân bằng fence ở cả 6 tệp |
| Liên kết tương đối | 100% tồn tại (`ALL_RELATIVE_LINKS_OK`) |
| Tìm placeholder | Không có nội dung khuyết; chỉ có từ khóa trong quy tắc/lệnh kiểm tra |
| Build/lint/typecheck | Không áp dụng — Phase 0 chưa có code; Phase 1 sẽ thiết lập |
| Test bảo mật | Không áp dụng — sẽ bổ sung từ Phase 3 |

### 2.4. Sản phẩm bàn giao

| Tệp | Dòng | Kích thước | Nội dung chính |
|---|---:|---:|---|
| `AGENTS.md` | 504 | 27,7 KB | 18 mục: thứ tự đọc, 6 luật cấm, kiến trúc, DB, API, media, test, DoD |
| `docs/README.md` | 293 | 13,7 KB | Mục lục, 3 sơ đồ lớn, lộ trình đọc, 6 lát cắt, quy trình cập nhật |
| `docs/01-system-overview-and-business-rules.md` | 955 | 57,9 KB | Bối cảnh, actors, 22 BR, 2 state machine, 5 luồng chi tiết, KPI |
| `docs/02-system-architecture-and-security.md` | 1.218 | 60,2 KB | Monorepo, 13 module, 11 lớp bảo vệ, auth, RBAC, obfuscation, R2, media |
| `docs/03-database-and-api-design.md` | 3.059 | 128,5 KB | ERD, 20 bảng, index, FTS, 15 endpoint public, 50+ endpoint internal, DTO |
| `docs/04-adr-decisions.md` | 616 | 32,3 KB | 5 ADR + mẫu ADR mới |
| `docs/AGENT_PROGRESS.md` | Tệp này | — | Trạng thái 7 Phase, nhật ký #01, nhiệm vụ #02 |

**Tổng:** 7 tệp, khoảng 6.600 dòng, khoảng 320 KB tài liệu.

### 2.5. Quyết định quan trọng đã chốt trong Phase 0

| Mã | Quyết định | Nơi ghi |
|---|---|---|
| D-P0-01 | Worker chạy trong `apps/api` với entrypoint `worker.ts`, không tạo `apps/worker` riêng | ADR-001, `02` mục 3.3 |
| D-P0-02 | Làm lệch tọa độ **deterministic** theo `HMAC(propertyId, salt)`, khoảng 100–200m | ADR-004, `02` mục 4.6 |
| D-P0-03 | Hai DTO độc lập, không kế thừa; public mapper không nhận `actor` | `03` mục 19 |
| D-P0-04 | `RELEASED` là hành động, không phải trạng thái lưu; lead về `NEW` | `01` mục 6.2, `03` mục 10.1 |
| D-P0-05 | TTL 7 ngày cho trọ, 10 ngày cho căn hộ/mặt bằng/mua bán | BR-07 |
| D-P0-06 | Claim lead 24h, reveal bắt buộc audit trong cùng transaction | BR-17, BR-18 |
| D-P0-07 | Audit log append-only + hash chain, chưa partition đến 5 triệu bản ghi | `03` mục 11 |
| D-P0-08 | Thêm `packages/db` ngoài 4 package bắt buộc, để API và seed dùng chung schema | `02` mục 2, ADR-001 |

---

## 3. Phase 1 → 6

Mỗi Phase gồm: mục tiêu, task chi tiết, sản phẩm bàn giao, cổng kiểm chứng, test bảo mật bắt buộc.

---

### Phase 1 — Khởi tạo Monorepo & hạ tầng dữ liệu ⬜

**Mục tiêu:** Một lập trình viên clone repo, chạy `pnpm install`, `docker compose up -d`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm build` là có môi trường chạy được với dữ liệu Cần Thơ.

**Phụ thuộc:** Phase 0 ✅.

#### 1.1. Root & tooling

- [ ] `git init`, `.gitignore` (node_modules, dist, .next, .env, coverage, media).
- [ ] `.nvmrc` → Node 22 LTS; `packageManager` trong `package.json` → pnpm 10.
- [ ] `pnpm-workspace.yaml` gồm `apps/*`, `packages/*`.
- [ ] `turbo.json` với pipeline `build`, `lint`, `typecheck`, `test`, `test:security`, `db:*`, `dev`.
- [ ] `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `verbatimModuleSyntax`.
- [ ] `.editorconfig`, `.npmrc` (`strict-peer-dependencies=true`), `.prettierrc`.
- [ ] `.env.example` đầy đủ biến theo `02` mục 6 (không có giá trị bí mật).
- [ ] `README.md` gốc: quickstart 5 lệnh, cấu trúc repo, link `docs/`.

#### 1.2. `packages/config`

- [ ] `eslint` base + React + NestJS config, rule `@typescript-eslint/no-explicit-any: error`.
- [ ] Rule chặn import `apps/*` từ `packages/*`.
- [ ] `typescript` base config.
- [ ] `tailwind` preset dùng chung (màu, font, breakpoint, radius).
- [ ] `prettier` config.

#### 1.3. `packages/shared-types`

- [ ] Enum/union: `RoleCode`, `UserStatus`, `ListingType`, `ListingStatus`, `PropertyCategory`, `UnitCategory`, `LeadStatus`, `LeadActivityType`, `MediaStatus`, `MediaRole`, `LandmarkCategory`, `AuditAction`, `ErrorCode`.
- [ ] Interface: `AuthUser`, `PaginationMeta`, `ApiResponse<T>`, `ApiError`.
- [ ] Không import DB, không logic runtime.

#### 1.4. `packages/validation`

- [ ] `common.schema.ts`: pagination, uuid, coordinates (validate Việt Nam), phone VN, slug, money.
- [ ] `auth.schema.ts`, `partner.schema.ts`, `property.schema.ts`, `unit.schema.ts`, `listing.schema.ts`, `lead.schema.ts`, `media.schema.ts`, `moderation.schema.ts`.
- [ ] Refine BR-02 (category × listing type), BR-11 (giá), BR-22 (trường bắt buộc theo dòng).
- [ ] Export type `z.infer` cho request/response.

#### 1.5. `packages/db`

- [ ] Cài Drizzle + `postgres` driver + drizzle-kit.
- [ ] Schema đủ 20 bảng theo `03`:
  - `users`, `roles`, `user_roles`, `user_province_scopes`, `sessions`, `refresh_tokens`.
  - `provinces`, `districts`, `wards`, `landmarks`.
  - `partners`, `properties`, `property_units`.
  - `listings`, `rental_listing_details`, `sale_listing_details`, `listing_slug_history`.
  - `media_assets`, `moderation_logs`.
  - `leads`, `lead_activities`, `contact_reveals`, `audit_logs`.
- [ ] Migration SQL tay cho: extension, `uuid_generate_v7`, enum, PostGIS columns, generated `search_vector`, GiST/GIN index, trigger `updated_at`, trigger append-only, trigger self-approval, trigger hash chain.
- [ ] Migration `down` cho từng bước.
- [ ] Seed reference: 5 role, tỉnh Cần Thơ + quận/huyện/phường liên quan, 12 landmark.
- [ ] Seed demo: 10 partner, 8 property, 20 unit, 15 listing, 30 lead (chỉ dev/staging).
- [ ] Script kiểm tra toàn vẹn (7 query ở `03` mục 14.3).

#### 1.6. Docker & hạ tầng dev

- [ ] `infra/compose/docker-compose.dev.yml`: PostgreSQL 16 + PostGIS 3.4, Redis 7, MinIO (S3 dev).
- [ ] `infra/docker/postgres/init.sql`: extension.
- [ ] Healthcheck cho cả 3 service.
- [ ] Volume persistent; port không đụng dịch vụ khác (5433, 6380, 9000).
- [ ] `docker compose up -d` chạy sạch trên máy mới.

#### 1.7. Khung ứng dụng

- [ ] `apps/api`: NestJS + Fastify, `ConfigModule` validate env bằng Zod, `GET /health`, `GET /health/ready`, logging JSON, request-id, exception filter, graceful shutdown.
- [ ] `apps/web`: Next.js App Router, Tailwind, shadcn/ui init, layout tối thiểu, trang chủ placeholder có metadata.
- [ ] `apps/admin`: Vite + React + Tailwind + router tối thiểu, trang login shell.
- [ ] `packages/api-client`: cấu hình `openapi-typescript` + `openapi-fetch`, client rỗng.
- [ ] `pnpm dev` chạy song song 3 app (chưa cần worker).

#### 1.8. CI

- [ ] `.github/workflows/ci.yml`: install → lint → typecheck → test → build.
- [ ] Service container PostGIS + Redis cho integration test.
- [ ] Cache pnpm store.
- [ ] Chặn merge nếu `pnpm test:security` fail (dù chưa có test, tạo suite rỗng fail-safe).

#### Cổng kiểm chứng Phase 1

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm build
docker compose -f infra/compose/docker-compose.dev.yml up -d
pnpm db:migrate
pnpm db:seed
pnpm db:seed            # chạy lần 2 phải idempotent
curl http://localhost:3001/health
curl http://localhost:3001/health/ready
```

**Pass khi:**

- Tất cả lệnh exit code 0.
- Seed lần 2 không lỗi unique, không nhân bản dữ liệu.
- `SELECT count(*) FROM landmarks WHERE province_id = (SELECT id FROM provinces WHERE slug='can-tho')` ≥ 12.
- `ST_X(exact_location)` của một property mẫu nằm trong [105, 106], `ST_Y` trong [9.5, 10.5].
- Không có `any` trong code; `pnpm typecheck` sạch.

**Test bảo mật bắt buộc thêm ở Phase 1:**

- [ ] `geo.spec.ts`: `toGeographyPoint(lng, lat)` trả đúng `ST_X`/`ST_Y`.
- [ ] `phone.spec.ts`: chuẩn hóa 3 định dạng về cùng hash; không lưu plaintext.
- [ ] `env.spec.ts`: thiếu biến bắt buộc → khởi động fail.

---

### Phase 2 — Core Backend: Auth, RBAC, Audit, Địa lý ⬜

**Mục tiêu:** Nhân sự đăng nhập được (có 2FA), hệ thống phân quyền đúng, mọi hành động nhạy cảm có audit, dữ liệu địa giới + landmark Cần Thơ phục vụ tìm kiếm.

**Phụ thuộc:** Phase 1 ✅.

#### 2.1. Auth

- [ ] Argon2id hash/verify; chính sách mật khẩu ≥ 12 ký tự, không trùng 3 mật khẩu gần nhất (bảng `password_history` nếu cần — thêm migration).
- [ ] `POST /internal/auth/login` với rate limit, lock tạm, message chống enumeration.
- [ ] JWT ES256 access 15 phút; refresh opaque 7 ngày; rotation + family + reuse detection.
- [ ] Cookie `__Host-rental_at`, `__Host-rental_rt`, `rental_csrf`; CSRF guard.
- [ ] Session management, giới hạn 5 phiên, logout/logout-all.
- [ ] 2FA TOTP: setup, enable, verify, recovery codes, replay guard, step-up.
- [ ] Bắt buộc 2FA cho `ADMIN`, `SUPER_ADMIN`, `MODERATOR`; grace 7 ngày.
- [ ] `GET /internal/auth/me` trả user + roles + permissions + scopes.

#### 2.2. RBAC & policy

- [ ] Seed 5 role + permission registry theo `02` mục 4.4.
- [ ] `RolesGuard` + `@Roles`/`@RequirePermission`.
- [ ] `ResourcePolicyGuard` + policy cho user/province scope.
- [ ] User CRUD, gán/thu hồi role, scope tỉnh.
- [ ] Chặn tự nâng quyền, chặn Admin quản lý Super Admin, chặn tự vô hiệu hóa.

#### 2.3. Audit

- [ ] `AuditService.record()` trong transaction; hash chain; append-only.
- [ ] Audit cho: login, login fail, logout, refresh reuse, role change, user change, config change.
- [ ] `GET /internal/audit/logs` filter theo actor/action/resource/time; phân trang.
- [ ] Job `audit.chain.verify` + alert.
- [ ] Log redaction cho phone/email/token.

#### 2.4. Địa giới & landmark

- [ ] CRUD tỉnh/quận/phường (Admin).
- [ ] `GET /public/locations/provinces`, `/districts`, `/wards`.
- [ ] CRUD landmark + `GET /public/landmarks`, `/landmarks/:slug`.
- [ ] Import dữ liệu Cần Thơ: 9 quận/huyện, phường/xã liên quan, 12+ landmark có tọa độ đúng.
- [ ] Endpoint tìm landmark gần một điểm (internal) dùng PostGIS.
- [ ] Geo util: `toGeographyPoint`, `distanceMeters`, `findWithinRadius`, `obfuscate` (chưa dùng public ở Phase 2 nhưng có test).

#### Cổng kiểm chứng Phase 2

- [ ] Login đúng → cookie set; login sai 5 lần → khóa 15 phút.
- [ ] Refresh rotation: dùng lại token cũ → toàn family bị thu hồi + audit.
- [ ] 2FA: bật, đăng nhập lại yêu cầu mã; mã cũ không dùng lại được.
- [ ] Ma trận role × endpoint: test tự động pass cho 5 role.
- [ ] Province scope: user Cần Thơ không truy cập resource tỉnh khác.
- [ ] Audit: mọi hành động trong checklist có bản ghi; verify chain pass.
- [ ] `GET /public/landmarks?province=can-tho` trả ≥ 12, có ĐH Cần Thơ, ĐH Y Dược, ĐH FPT.

**Test bảo mật:** `authz-matrix.spec.ts`, `jwt.spec.ts`, `2fa.spec.ts`, `audit-chain.spec.ts`, `province-scope.spec.ts`.

---

### Phase 3 — Nguồn cung & Kiểm duyệt ⬜

**Mục tiêu:** Collector nhập được một khu trọ nhiều hạng phòng; hệ thống chống trùng, làm lệch tọa độ, duyệt chéo; tin public không rò rỉ dữ liệu nhạy cảm.

**Phụ thuộc:** Phase 2 ✅.

#### 3.1. Partner

- [ ] CRUD partner; mã `PT-YYYY-NNNNNN`.
- [ ] Chuẩn hóa SĐT, hash HMAC, mã hóa AES-GCM, `phone_last4`.
- [ ] `POST /internal/partners/check-duplicate` theo phone hash.
- [ ] Mask SĐT trong mọi response list/detail (`partner:read:masked`).
- [ ] Phân quyền: collector chỉ sửa partner mình tạo; commission chỉ Admin.

#### 3.2. Property & Unit

- [ ] CRUD property; sinh mã `PR-...`; sinh `public_address` (che số nhà), `public_location` (lệch 100–200m) trong transaction.
- [ ] `POST /internal/properties/check-duplicate`: `ST_DWithin` 50m + phone hash + category; trả STRONG/SUSPECTED.
- [ ] CRUD unit; kiểm tra tổng quan hệ với property; cập nhật tồn phòng.
- [ ] Merge property (Admin) + audit + chuyển unit/listing.
- [ ] Không cho xóa cứng; xóa mềm + kiểm tra listing active.

#### 3.3. Listing

- [ ] CRUD listing; slug generator + history + unique theo tỉnh.
- [ ] Validate BR-01, BR-02, BR-03, BR-11, BR-22.
- [ ] State machine DRAFT → PENDING_REVIEW → PUBLISHED/REJECTED; service chặn chuyển sai.
- [ ] `POST /internal/listings/:id/submit`: kiểm tra đủ trường, ≥ 1 ảnh READY (media Phase 4; Phase 3 dùng ảnh seed hoặc cho phép waiver có audit).
- [ ] Public endpoints: `GET /public/listings`, `GET /public/listings/:slug` — **chỉ DTO public**, chưa cần đầy đủ filter nâng cao.
- [ ] 410 cho tin `NEEDS_VERIFICATION`/`ARCHIVED`; `X-Robots-Tag: noindex`.

#### 3.4. Moderation

- [ ] Queue + detail + checklist.
- [ ] Approve: chặn self-approval ở service + trigger; tính `verified_at`, `expires_at` theo TTL.
- [ ] Reject: reason code + note; `OTHER` bắt buộc ≥ 20 ký tự.
- [ ] Request changes, unpublish, republish, archive, reopen.
- [ ] Dual approval cho SALE ≥ 10 tỷ.
- [ ] `moderation_logs` append-only + `audit_logs`.

#### 3.5. Chống rò rỉ

- [ ] `SerializeInterceptor` + mapper public/internal.
- [ ] `dto-leak.spec.ts` chạy trên HTTP thật; danh sách khóa cấm.
- [ ] `obfuscation.spec.ts`: 10.000 mẫu, khoảng cách [100,200], deterministic, không đảo trục.
- [ ] `address-mask.spec.ts`: không lộ số nhà/hẻm.
- [ ] `self-approval.spec.ts`, `duplicate-active-listing.spec.ts`.

#### Cổng kiểm chứng Phase 3

- [ ] Tạo 1 property 12 phòng, 3 unit, 3 listing; submit → approve bằng tài khoản khác → PUBLISHED.
- [ ] Public JSON không chứa bất kỳ khóa cấm nào; regex SĐT/email không khớp.
- [ ] Khoảng cách exact → public trong [100,200] cho 100% bản ghi.
- [ ] Tạo property trùng 30m + cùng SĐT → 409; cách 120m → cảnh báo.
- [ ] Collector tự approve → 403; Admin tự approve → 403.
- [ ] SALE 12 tỷ với 1 approval → 409; 2 người khác nhau → 200.
- [ ] Tin PUBLISHED có `expires_at` đúng 7/10 ngày.

---

### Phase 4 — Media Pipeline & Admin CRM ⬜

**Mục tiêu:** Ảnh/video upload từ điện thoại được xử lý tự động (strip GPS, watermark, variant), giấy tờ lưu private; admin có UI nhập liệu thực địa và kiểm duyệt.

**Phụ thuộc:** Phase 3 ✅.

#### 4.1. Media backend

- [ ] R2 client (S3 SDK) cho 2 bucket; presign PUT 5 phút.
- [ ] Validate MIME (magic bytes), size, quota; lưu `media_assets` UPLOADING.
- [ ] Complete → HEAD object → PROCESSING → enqueue.
- [ ] Sharp pipeline: rotate, strip EXIF/GPS, resize 400/1200, watermark, WebP + AVIF, OG 1200×630.
- [ ] FFmpeg pipeline: 720×1280, H.264/AAC, ≤ 60s, watermark, poster.
- [ ] Idempotent job theo `mediaId + variant`; retry 3; FAILED + lý do.
- [ ] Private doc: signed URL ≤ 300s + audit; cấm public URL.
- [ ] `is_private`/bucket CHECK; cover unique; sort order.
- [ ] ClamAV scan cho giấy tờ (nếu môi trường cho phép) hoặc ghi nhận Phase 5.

#### 4.2. Admin CRM

- [ ] Layout mobile-first, bottom nav, form nhập nhanh một tay.
- [ ] Luồng tạo Property → Unit → Listing dạng wizard, lưu nháp tự động.
- [ ] Chụp ảnh/chọn nhiều ảnh, nén client nhẹ trước upload, progress, retry.
- [ ] Quản lý partner (mask SĐT), property, unit, listing.
- [ ] Hàng đợi kiểm duyệt + checklist + so sánh ảnh.
- [ ] Hàng đợi lead + claim + reveal (Phase 6 mới hoàn thiện; Phase 4 chỉ khung).
- [ ] Dashboard: tin chờ duyệt, tin sắp hết hạn, lead mới.

#### 4.3. Worker & vận hành

- [ ] `worker.ts` chạy BullMQ; `WORKER_ROLE`.
- [ ] Dashboard queue (Bull Board) chỉ nội bộ.
- [ ] Alert job fail > 5/giờ.
- [ ] Job cleanup original > 90 ngày, orphan UPLOADING > 24h.

#### Cổng kiểm chứng Phase 4

- [ ] Upload ảnh JPEG có GPS → output không còn EXIF GPS; có 3 variant; watermark hiển thị.
- [ ] Upload video 45s → output 720×1280, ≤ 60s, poster, watermark.
- [ ] Upload file giả mạo MIME → 415.
- [ ] Giấy tờ private: không có URL public; signed URL hết hạn sau 300s; audit ghi nhận.
- [ ] Admin mobile: tạo property + 3 unit + listing trong < 5 phút trên màn hình 390px.
- [ ] Job chạy lại không tạo variant trùng.

**Test bảo mật:** `media-private.spec.ts`, `media-watermark.spec.ts`, `upload-validation.spec.ts`.

---

### Phase 5 — Cổng trưng bày khách hàng ⬜

**Mục tiêu:** Khách tìm được phòng quanh trường, xem chi tiết khu trọ nhiều hạng, xem video dọc, trải nghiệm nhanh trên mobile; SEO tốt.

**Phụ thuộc:** Phase 4 ✅.

#### 5.1. Trang & SEO

- [ ] Trang chủ: tìm kiếm nhanh, landmark nổi bật, tin mới, khu vực.
- [ ] Trang kết quả: filter giá/diện tích/tiện ích/loại hình, sort, phân trang.
- [ ] Trang chi tiết: gallery, video 9:16, bảng hạng phòng, tiện ích, bản đồ vòng tròn 150m, CTA lead.
- [ ] Trang landmark: "Phòng trọ gần ĐH Y Dược", khoảng cách, danh sách.
- [ ] Trang khu vực: tỉnh/quận/phường.
- [ ] Metadata động, canonical, OG, JSON-LD `RealEstateListing` không PII.
- [ ] Sitemap index + sitemap theo tỉnh/loại; robots; 410 cho tin hết hạn.
- [ ] ISR + revalidate webhook khi listing đổi trạng thái.

#### 5.2. Tìm kiếm

- [ ] API filter đầy đủ theo `03` mục 16.6.
- [ ] PostGIS `ST_DWithin` + sort distance.
- [ ] FTS `websearch_to_tsquery` + unaccent + trigram fallback.
- [ ] Synonym mở rộng (trọ/ktx/căn hộ/mặt bằng).
- [ ] Cache Redis 60s + invalidate.
- [ ] Gợi ý autocomplete landmark/từ khóa.

#### 5.3. Trải nghiệm & hiệu năng

- [ ] Mobile-first; ảnh `next/image`; video `preload=none` + poster.
- [ ] Skeleton loading, empty state, error state.
- [ ] MapLibre + vòng tròn public; không gọi geocode với tọa độ thật.
- [ ] Lighthouse mobile ≥ 85 (perf/SEO/accessibility/best practices) cho trang chi tiết.
- [ ] Không có SĐT nào trong HTML/JS/JSON-LD.

#### Cổng kiểm chứng Phase 5

- [ ] Tìm quanh ĐH Y Dược 2km trả đúng tập tin, khoảng cách làm tròn 100m.
- [ ] Lọc giá 1–2 triệu + có máy lạnh + WC riêng → đúng.
- [ ] Trang chi tiết hiển thị 3 hạng phòng, giá, tồn phòng dạng "còn phòng".
- [ ] Video 9:16 phát trên mobile, poster hiển thị.
- [ ] Sitemap chỉ chứa PUBLISHED; tin NEEDS_VERIFICATION 410 + noindex.
- [ ] `dto-leak` chạy trên HTML render (grep `__NEXT_DATA__`, JSON-LD) pass.

---

### Phase 6 — Luồng chốt khách, TTL & ra mắt ⬜

**Mục tiêu:** Khách để lại nhu cầu → sale claim → mở SĐT có audit → dẫn xem → chốt; tin quá hạn tự ẩn; hệ thống đủ an toàn để chạy thật tại Cần Thơ.

**Phụ thuộc:** Phase 5 ✅.

#### 6.1. Lead

- [ ] `POST /public/leads`: idempotency, honeypot, rate limit, chống trùng 24h, mã tra cứu.
- [ ] Hàng đợi lead theo tỉnh, ưu tiên, filter trạng thái.
- [ ] Claim 24h (transaction + FOR UPDATE), release, auto-expire job.
- [ ] Status transitions đầy đủ + activities.
- [ ] Contact reveal: claim + reason + audit + rate limit + no-store.
- [ ] Lookup trạng thái bằng mã + 4 số cuối.
- [ ] Cảnh báo lead NEW > 48h; auto close > 7 ngày.
- [ ] Báo cáo: lead/ngày, claim/ngày, viewing, close rate, reveal/người.

#### 6.2. TTL

- [ ] Cron `listing.ttl.scan` mỗi giờ; nhắc T−48h; NEEDS_VERIFICATION tại T0; ARCHIVED sau 72h.
- [ ] Ẩn khỏi search/sitemap ngay; 410 detail.
- [ ] Idempotent + advisory lock + alert nếu không chạy > 2h.
- [ ] Reverify có evidence + policy + reset TTL.
- [ ] Sold-out job 15 phút.

#### 6.3. Kiểm thử & bảo mật

- [ ] E2E: xem tin → tạo lead → claim → reveal → CONTACTED → VIEWING → CLOSED_WON.
- [ ] E2E: tin hết hạn → biến mất khỏi search → 410 → reverify → hiện lại.
- [ ] `contact-reveal.spec.ts` đủ 4 nhánh + rollback audit.
- [ ] `ttl.spec.ts` idempotent.
- [ ] Pentest nội bộ: IDOR, leo quyền, SSRF, XSS, CSRF, rate limit bypass, scraping.
- [ ] Dependency audit + secret scan.
- [ ] Backup/restore drill; RPO/RTO ghi nhận.

#### 6.4. Vận hành & ra mắt

- [ ] Dashboard admin: KPI, cảnh báo, audit.
- [ ] Runbook: sự cố DB, R2, Redis, cron chết, rò rỉ dữ liệu.
- [ ] Chính sách bảo mật/quyền riêng tư công khai.
- [ ] Seed dữ liệu thật Cần Thơ: ≥ 50 property, ≥ 150 unit, ≥ 80 listing đã duyệt.
- [ ] Kiểm tra 100% tin public: không SĐT, không địa chỉ nhà, tọa độ lệch đúng.
- [ ] Diễn tập quy trình: collector → moderator → operator.
- [ ] Go-live checklist + rollback plan.

#### Cổng kiểm chứng Phase 6

- [ ] Toàn bộ test suite xanh, gồm 11 test bảo mật ở `02` mục 9.
- [ ] Không có PII trong response public (quét tự động + thủ công 20 tin ngẫu nhiên).
- [ ] Claim đồng thời bởi 2 sale → chỉ 1 thành công.
- [ ] Reveal khi chưa claim → 403; audit lỗi → 500, không trả số.
- [ ] Cron TTL chạy 2 lần không tạo log trùng.
- [ ] Load test: 100 req/s public trong 10 phút, p95 < 800ms, error < 0.5%.
- [ ] Backup phục hồi thử trên môi trường staging thành công.

---

## 4. Nhật ký phiên làm việc

### 4.1. Bảng tổng hợp phiên

| # | Ngày | Phase | Phạm vi | Kết quả | Test | Trạng thái | Phiên sau |
|---|---|---|---|---|---|---|---|
| 01 | 17/11/2026 | 0 | Khởi tạo 7 tệp tài liệu kiến trúc & quy tắc | 7/7 tệp, 22 BR, 19 sơ đồ, 5 ADR | Kiểm tra tài liệu (không có code) | ✅ DONE | #02 — Phase 1 |
| 01b | 17/11/2026 | 0 | Phát hành kho mã nguồn lên GitHub | Nhánh `main`, commit `d14a66b`, 10 tệp, remote `phanphu399/rental-taydo` | `git ls-remote` khớp hash; working tree sạch | ✅ DONE | #02 — Phase 1 |

### 4.2. Nhật ký chi tiết — Phiên #01

#### Thông tin phiên

| Trường | Giá trị |
|---|---|
| **Mã phiên** | #01 |
| **Ngày** | 17/11/2026 |
| **Phase** | 0 — Tài liệu kiến trúc & quy tắc Agent |
| **Vai trò Agent** | Principal Software Architect |
| **Mục tiêu** | Tạo bộ tài liệu chuẩn Production và hiến pháp Agent; không viết code ứng dụng |
| **Trạng thái** | ✅ Hoàn thành |

#### Bối cảnh đầu vào

Repository `E:\vibe-coding\Rental` ban đầu chỉ có thư mục `docs/` chứa 5 tệp không hợp lệ:

- `01-system-overview-and-business-rules.md`: rỗng 0 byte.
- `02-system-architecture-and-security.md`: nội dung XML của PowerDesigner, không phải tài liệu.
- `03-database-and-api-design.md`: tệp nhị phân, không đọc được.
- `AGENT_PROGRESS.md`: XML PowerDesigner.
- `README.md`: đoạn văn bản ngắn, thiếu 90% nội dung.

**Quyết định xử lý:** Coi đây là tàn dư công cụ, không phải công việc của người dùng; thay thế toàn bộ bằng tài liệu đúng đặc tả. Không có code ứng dụng nào bị ghi đè vì repository chưa có code.

#### Công việc đã thực hiện

| Bước | Việc làm | Kết quả |
|---|---|---|
| 1 | Đọc trạng thái repository | Xác định 5 tệp rác/rỗng, không có `AGENTS.md`, không có `04` |
| 2 | Tạo `AGENTS.md` | 18 mục, 6 luật cấm, quy trình 5 bước, DoD, checklist |
| 3 | Tạo `docs/README.md` | Mục lục, 3 sơ đồ Mermaid, lộ trình đọc, 6 lát cắt dọc |
| 4 | Tạo `docs/01` | Bối cảnh Cần Thơ, 6 actor nội bộ + 2 thực thể CRM, 22 BR, 2 state machine, 5 luồng |
| 5 | Tạo `docs/02` | Cây monorepo, 13 module, 11 lớp bảo vệ, auth/2FA, RBAC, obfuscation, R2, BullMQ |
| 6 | Tạo `docs/03` | ERD 20 bảng, schema chi tiết, index, FTS, 65+ endpoint, DTO public/internal |
| 7 | Tạo `docs/04` | 5 ADR đầy đủ + mẫu ADR mới |
| 8 | Tạo `docs/AGENT_PROGRESS.md` | 7 Phase, nhật ký #01, nhiệm vụ #02 |
| 9 | Kiểm tra chéo | 22 BR, 19 Mermaid, link OK, không placeholder nội dung |

#### Nội dung nổi bật đã chốt

1. **Mô hình curated:** Owner/Broker là dữ liệu CRM, không có tài khoản; mọi tin qua Collector → Moderator.
2. **Ba tầng tài sản:** Property → PropertyUnit → Listing; giải quyết khu trọ nhiều hạng phòng.
3. **Bảo vệ nguồn hàng:** ẩn SĐT/địa chỉ/hoa hồng; tọa độ lệch deterministic 100–200m; watermark; private docs.
4. **Claim + Audit:** SĐT chỉ mở qua một endpoint, trong transaction, có lý do, có hash chain.
5. **TTL 7–10 ngày:** cron ẩn tin hết hạn, archive sau 72h, reverify có bằng chứng.
6. **Hai DTO độc lập:** public allow-list, internal đầy đủ; không kế thừa.
7. **Worker trong API:** một codebase, hai entrypoint, scale độc lập.
8. **PostgreSQL + PostGIS + FTS:** một hệ thống cho quan hệ, không gian, tìm kiếm tiếng Việt.

#### Kiểm chứng

| Kiểm tra | Lệnh / cách làm | Kết quả |
|---|---|---|
| Số quy tắc nghiệp vụ | `Select-String '^### BR-'` | 22 |
| Khối Mermaid | Đếm fence và ` ```mermaid ` | 19 khối, cân bằng |
| Liên kết tương đối | Kiểm tra `Test-Path` cho từng link | 100% tồn tại |
| Placeholder | `Select-String 'TODO|FIXME|...'` | Không có nội dung khuyết |
| Kích thước tài liệu | `Get-Item` | ~320 KB, ~6.600 dòng |
| Build/lint/test | Không chạy được | Phase 0 chưa có code; ghi nhận, Phase 1 thiết lập |

#### Sai lệch & xử lý

| Vấn đề | Xử lý |
|---|---|
| Tệp cũ là XML/nhị phân | Ghi đè bằng tài liệu Markdown đúng; không giữ lại |
| `RELEASED` xuất hiện như trạng thái Lead | Chốt lại: là hành động, lead về `NEW`; cập nhật `01` và `03` |
| `last_verified_at` trùng `verified_at` | Bỏ cột trùng trong `03` |
| Audit partition mâu thuẫn (partition vs PK đơn) | Chốt chưa partition đến 5 triệu bản ghi; ghi rõ điều kiện chuyển |
| Từ "placeholder" trong mô tả seed | Đổi thành "ảnh mẫu" để tránh hiểu nhầm |

#### Bài học

- Tài liệu phải là **allow-list**: liệt kê cái được phép, không liệt kê cái cấm rồi hy vọng không ai thêm.
- Các quy tắc bảo mật phải có **điểm cưỡng chế cụ thể** (CHECK, index, trigger, policy, test), nếu không sẽ chỉ là khẩu hiệu.
- Sơ đồ trạng thái cần phân biệt **trạng thái lưu** và **hành động**; nếu lẫn sẽ sinh enum thừa.
- Tài liệu dài cần chia phần khi ghi để tránh cắt cụt; Phase sau nên chia nhỏ hơn nếu tệp > 1.500 dòng.

#### Blockers

Không có.

#### Nhiệm vụ tiếp theo

→ **Phiên #02 — Phase 1: Khởi tạo Monorepo & hạ tầng dữ liệu.** Chi tiết ở mục 5.

---

### 4.3. Nhật ký chi tiết — Phiên #01b (phát hành kho mã nguồn)

#### Thông tin phiên

| Trường | Giá trị |
|---|---|
| **Mã phiên** | #01b |
| **Ngày** | 17/11/2026 |
| **Phase** | 0 — đóng gói và phát hành tài liệu |
| **Mục tiêu** | Đưa toàn bộ tài liệu Phase 0 lên kho Git từ xa, có lịch sử commit rõ ràng |
| **Trạng thái** | ✅ Hoàn thành |

#### Bối cảnh đầu vào

Repository cục bộ chưa được khởi tạo Git (`Test-Path .git` = `False`), chưa có `README.md` gốc, `.gitignore`, `.gitattributes`. Yêu cầu từ con người: đẩy dự án lên `https://github.com/phanphu399/rental-taydo.git`.

**Khác biệt so với lệnh mẫu của GitHub:** lệnh mẫu chỉ tạo `README.md` một dòng và commit duy nhất tệp đó, sẽ đẩy lên kho trống. Phiên này commit **toàn bộ** tài liệu (`AGENTS.md` + 6 tệp `docs/`), vì mục tiêu là phát hành sản phẩm Phase 0 chứ không phải tạo kho rỗng.

#### Công việc đã thực hiện

| Bước | Việc làm | Kết quả |
|---|---|---|
| 1 | Tạo `README.md` gốc | Mô tả sản phẩm, mô hình curated, cấu trúc kho, thứ tự đọc tài liệu, bảng trạng thái 7 phase, nguyên tắc đóng góp |
| 2 | Tạo `.gitignore` | Bỏ qua `node_modules`, `dist`, `.next`, `.env`, log, coverage, cache, media, dump |
| 3 | Tạo `.gitattributes` | Chuẩn hóa `eol=lf` trong kho, `crlf` cho script Windows, đánh dấu binary, lockfile không diff |
| 4 | `git init` + `git add -A` | 10 tệp được đưa vào vùng staging |
| 5 | Commit gốc | `docs(phase-0): khởi tạo bộ tài liệu kiến trúc và hiến pháp Agent` |
| 6 | Đổi tên nhánh | `git branch -M main` |
| 7 | Thêm remote | `origin` → `https://github.com/phanphu399/rental-taydo.git` |
| 8 | Push | `git push -u origin main`, đặt tracking `origin/main` |

#### Kiểm chứng

| Kiểm tra | Lệnh / cách làm | Kết quả |
|---|---|---|
| Commit gốc | `git log --pretty=format:"%h %s" -1` | `d14a66b docs(phase-0): khởi tạo bộ tài liệu kiến trúc và hiến pháp Agent` |
| Số tệp trong commit | `git show --stat` | 10 tệp, 7.561 dòng thêm mới |
| Nhánh hiện tại | `git branch --show-current` | `main` |
| Đồng bộ với remote | `git ls-remote --heads origin` | `d14a66be…` khớp commit cục bộ |
| Trạng thái working tree | `git status -sb` | `## main...origin/main`, không có tệp chưa commit |
| Số tệp tài liệu | `Get-ChildItem` | 7 tệp yêu cầu + `README.md`, `.gitignore`, `.gitattributes` |

#### Sai lệch & xử lý

| Vấn đề | Xử lý |
|---|---|
| Lệnh mẫu chỉ commit `README.md` | Commit toàn bộ tài liệu; `README.md` gốc viết nội dung thật thay vì một dòng tiêu đề |
| `git push` trả mã thoát 1 trong PowerShell | Nguyên nhân: Git ghi tiến trình ra `stderr`, PowerShell coi là lỗi. Xác minh lại bằng `git ls-remote` và `git status` — push thực tế thành công |
| Cảnh báo LF sẽ thành CRLF khi checkout | Thêm `.gitattributes` với `* text=auto eol=lf`, commit trong cùng phiên |
| Commit đầu tiên mất dấu tiếng Việt do encoding console | Viết lại message bằng tệp UTF-8 và `git commit --amend -F`; lịch sử vẫn chỉ có một commit gốc |
| `gh` CLI không có trong môi trường | Dùng `git` + credential helper sẵn có của Git for Windows; không cần cài thêm công cụ |

#### Blockers

Không có. Kho từ xa đã nhận nhánh `main`.

#### Nhiệm vụ tiếp theo

→ **Phiên #02 — Phase 1.** Không thay đổi phạm vi; xem mục 5.

---

## 5. Nhiệm vụ cho Phiên #02 ⬜

> **Phase:** 1 — Khởi tạo Monorepo & hạ tầng dữ liệu
> **Mục tiêu:** Repo chạy được từ số 0 với PostgreSQL/PostGIS, Redis, schema đầy đủ, seed Cần Thơ, 3 app khung build được.
> **Ước tính:** 1 phiên dài (có thể tách #02a và #02b nếu cần).
> **Điều kiện tiên quyết:** Phase 0 ✅.

### 5.1. Đọc trước khi làm

1. `docs/AGENT_PROGRESS.md` (tệp này) — mục 3 Phase 1, mục 5.
2. `AGENTS.md` — mục 2 (quy trình), mục 4 (kiến trúc), mục 6 (DB), mục 7 (API).
3. `docs/03-database-and-api-design.md` — mục 1 (quy ước), mục 3 → 11 (schema), mục 12 (index), mục 14 (migration/seed).
4. `docs/02-system-architecture-and-security.md` — mục 2 (cây monorepo), mục 3 (module), mục 6 (env).
5. `docs/04-adr-decisions.md` — ADR-001, ADR-003.

### 5.2. Thứ tự thực hiện bắt buộc

1. **Khởi tạo git + root config** (mục 3 Phase 1.1).
2. **`packages/config`** — ESLint/TS/Tailwind/Prettier.
3. **`packages/shared-types`** — enum + interface.
4. **`packages/validation`** — Zod schema, refine BR-02/BR-11/BR-22.
5. **`packages/db`** — Drizzle schema 20 bảng, migration SQL, seed.
6. **Docker compose** — PostGIS + Redis + MinIO; chạy migration + seed.
7. **`apps/api` khung** — NestJS + Fastify + health + env validation.
8. **`apps/web` + `apps/admin` khung** — chạy được trang tối thiểu.
9. **`packages/api-client` khung** — chưa cần endpoint thật.
10. **CI** — lint/typecheck/test/build.
11. **Chạy cổng kiểm chứng Phase 1**, sửa đến khi xanh.
12. **Cập nhật tệp này** — tick Phase 1, ghi nhật ký #02, chỉ định #03.

### 5.3. Sản phẩm bàn giao tối thiểu

```
rental/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── .env.example
├── .gitignore
├── .nvmrc
├── README.md
├── apps/
│   ├── api/        (NestJS + Fastify, health)
│   ├── web/        (Next.js, trang chủ tối thiểu)
│   └── admin/      (Vite SPA, login shell)
├── packages/
│   ├── config/
│   ├── shared-types/
│   ├── validation/
│   ├── db/         (schema + migrations + seed)
│   └── api-client/
├── infra/
│   └── compose/docker-compose.dev.yml
└── .github/workflows/ci.yml
```

### 5.4. Acceptance criteria (phải đạt 100%)

- [ ] `pnpm install --frozen-lockfile` không lỗi.
- [ ] `pnpm lint` không warning mức error.
- [ ] `pnpm typecheck` không lỗi, không `any`.
- [ ] `pnpm build` build được cả 3 app + 5 package.
- [ ] `docker compose up -d` healthy PostGIS + Redis + MinIO.
- [ ] `pnpm db:migrate` chạy sạch trên DB trống.
- [ ] `pnpm db:seed` chạy lần 1 và lần 2 đều thành công, không nhân bản.
- [ ] `SELECT count(*) FROM landmarks` ≥ 12; có ĐH Cần Thơ, ĐH Y Dược, ĐH FPT.
- [ ] `GET /health` → 200; `GET /health/ready` → 200 khi DB + Redis sẵn sàng.
- [ ] `apps/web` mở được trang chủ có metadata; `apps/admin` mở được trang login shell.
- [ ] Test geo + phone + env pass.
- [ ] Không có file `.env` thật trong git; `.env.example` đủ biến.
- [ ] CI chạy xanh trên nhánh `feat/phase-1-monorepo`.

### 5.5. Lưu ý bảo mật cho Phase 1

1. **Không** tạo endpoint public nào trả dữ liệu listing thật ở Phase 1; nếu tạo health thì không lộ version/stack.
2. `phone_hash`/`phone_encrypted` phải có util ngay từ đầu; cấm lưu plaintext dù chỉ là seed.
3. `toGeographyPoint(lng, lat)` phải có test với ĐH Cần Thơ; không dùng `(lat, lng)`.
4. Enum trong `shared-types` phải khớp **chính xác** enum PostgreSQL; lệch sẽ gây lỗi runtime.
5. Migration phải tạo index GiST/GIN đúng tên trong `03` mục 12; không để Drizzle tự đặt tên.
6. Seed demo chỉ chạy khi `NODE_ENV != production` và `ALLOW_DEMO_SEED=true`.
7. Không commit khóa bí mật; `.env.example` chỉ có tên biến.

### 5.6. Nếu bị chặn

Ghi vào mục 6 với: hiện tượng, lệnh đã chạy, log lỗi (đã mask PII), phương án đã thử, cần con người quyết gì. Không tự ý đổi schema hay bỏ qua test để "chạy được".

---

## 6. Blockers & rủi ro

### 6.1. Blockers hiện tại

| # | Blocker | Ảnh hưởng | Hành động | Trạng thái |
|---|---|---|---|---|
| — | Không có | — | — | — |

### 6.2. Rủi ro theo dõi

| # | Rủi ro | Xác suất | Tác động | Giảm thiểu | Phase |
|---|---|---|---|---|---|
| R-01 | Schema lệch giữa Drizzle và migration SQL tay | Trung bình | Cao | Test migration trên DB trống; so sánh information_schema; CI | 1 |
| R-02 | Quên strip EXIF GPS trong ảnh | Trung bình | Cao | Test đọc lại metadata output; CHECK watermark; review | 4 |
| R-03 | Public DTO vô tình thêm trường nội bộ | Cao | Rất cao | Test DTO trên HTTP thật; allow-list; review 2 người | 3–6 |
| R-04 | Cron TTL không chạy hoặc chạy trùng | Trung bình | Cao | Advisory lock; alert last success; test idempotent | 6 |
| R-05 | Hai sale claim cùng lead | Thấp | Cao | Transaction + FOR UPDATE + unique partial; test đồng thời | 6 |
| R-06 | Audit insert chậm do advisory lock | Thấp | Trung bình | Đo throughput; partition/theo tháng nếu > 5 triệu | 6 |
| R-07 | FTS tiếng Việt kém (teencode, viết tắt) | Cao | Trung bình | Synonym + trigram + fallback ILIKE; thu thập query thực tế | 5 |
| R-08 | Watermark che mặt/biển số | Trung bình | Thấp | Vị trí cố định góc dưới; cho phép chọn ảnh cover | 4 |
| R-09 | R2 signed URL bị chia sẻ | Thấp | Cao | TTL 300s; audit; giới hạn quyền; theo dõi bất thường | 4 |
| R-10 | Mở tỉnh mới làm loãng dữ liệu | Trung bình | Trung bình | Playbook: seed địa giới + ≥ 10 tài sản thật trước khi bật public | 6+ |

### 6.3. Quyết định cần con người phê duyệt

| # | Vấn đề | Phương án đề xuất | Khi nào |
|---|---|---|---|
| Q-01 | Mua license Vietmap hay dùng OSM tile? | OSM cho Phase 5; nâng cấp nếu cần bản đồ chi tiết | Trước Phase 5 |
| Q-02 | Có dùng Cloudflare Images thay pipeline tự viết? | Tự viết để kiểm soát watermark/private; cân nhắc nếu volume lớn | Phase 4 |
| Q-03 | Có cần hóa đơn điện tử cho phí môi giới? | Chưa trong phạm vi giai đoạn 1 | Sau Phase 6 |
| Q-04 | Chính sách hoa hồng mặc định theo dòng sản phẩm | Cần Product Owner chốt số cụ thể | Trước Phase 3 |

---

## 7. Quy ước cập nhật tiến độ

### 7.1. Khi bắt đầu phiên

1. Đọc tệp này, xác định Phase + task.
2. Đổi trạng thái task sang 🟡 nếu cần (chỉ khi phiên đó thực sự bắt đầu).
3. Ghi dòng mới vào bảng tổng hợp với trạng thái 🟡 và ngày.

### 7.2. Khi kết thúc phiên

1. Chỉ tick `[x]` khi đã qua **cổng kiểm chứng** của Phase/task.
2. Thêm mục chi tiết vào nhật ký theo mẫu:
   - Thông tin phiên.
   - Bối cảnh đầu vào.
   - Công việc đã làm (bảng).
   - Kiểm chứng (lệnh + kết quả thật).
   - Sai lệch & xử lý.
   - Bài học.
   - Blockers.
   - Nhiệm vụ tiếp theo.
3. Cập nhật bảng trạng thái tổng (%, trạng thái, cổng).
4. Cập nhật mục 5 cho phiên kế tiếp.
5. Không xóa lịch sử; chỉ thêm.

### 7.3. Mẫu ghi test

```
| Test | Lệnh | Kết quả | Ghi chú |
|---|---|---|---|
| Unit geo | pnpm test -- geo | 12 passed | ... |
```

Không ghi "đã test" chung chung. Phải có lệnh và kết quả.

### 7.4. Mẫu ghi blocker

```
| B-01 | Mô tả | Phase | Đã thử | Cần quyết | Trạng thái |
```

### 7.5. Quy tắc trung thực

- Không đánh dấu ✅ cho task chưa chạy test.
- Không ghi "pass" nếu chỉ đọc code.
- Không giấu lỗi; ghi rõ test nào fail, log nào lỗi.
- Nếu phải tạm hoãn, ghi lý do và người quyết.

---

## 8. Liên kết nhanh

- [Hiến pháp Agent](../AGENTS.md)
- [Mục lục tài liệu](./README.md)
- [Nghiệp vụ & quy tắc](./01-system-overview-and-business-rules.md)
- [Kiến trúc & bảo mật](./02-system-architecture-and-security.md)
- [Database & API](./03-database-and-api-design.md)
- [ADR](./04-adr-decisions.md)

---

## 9. Lịch sử thay đổi tệp này

| Ngày | Phiên | Thay đổi |
|---|---|---|
| 17/11/2026 | #01 | Tạo tệp; Phase 0 ✅; ghi nhật ký #01; chỉ định nhiệm vụ #02 (Phase 1) |
| 17/11/2026 | #01b | Thêm `README.md`, `.gitignore`, `.gitattributes`; khởi tạo Git; phát hành nhánh `main` lên `phanphu399/rental-taydo` |
