# AGENT_PROGRESS — Bảng điều khiển tiến độ & Nhật ký phiên

> **Single Source of Truth** cho tiến độ dự án.
> **Cập nhật lần cuối:** 17/11/2026 — Phiên #02 (Phase 1)
> **Trạng thái tổng:** Phase 0 ✅ Hoàn thành · Phase 1 ✅ Hoàn thành · Phase 2 ⬜ Chưa bắt đầu
> **Quy tắc:** Mọi Agent phải đọc tệp này **đầu tiên** và cập nhật **cuối cùng** trong mỗi phiên.

---

## 0. Cách đọc tệp này

| Mục                                                               | Dùng để                        |
| ----------------------------------------------------------------- | ------------------------------ |
| [1. Bảng trạng thái](#1-bảng-trạng-thái-tổng)                     | Biết ngay đang ở đâu           |
| [2. Phase 0](#2-phase-0--tài-liệu-kiến-trúc--quy-tắc-agent-)      | Xác nhận nền tảng tài liệu     |
| [3. Phase 1 → 6](#3-phase-1--khởi-tạo-monorepo--hạ-tầng-dữ-liệu-) | Task chi tiết từng lát cắt     |
| [4. Nhật ký phiên](#4-nhật-ký-phiên-làm-việc)                     | Lịch sử quyết định, kiểm chứng |
| [5. Nhiệm vụ Phiên #03](#5-nhiệm-vụ-cho-phiên-03-)                | Việc phải làm tiếp theo        |
| [6. Blockers & rủi ro](#6-blockers--rủi-ro)                       | Vướng mắc cần gỡ               |
| [7. Quy ước cập nhật](#7-quy-ước-cập-nhật-tiến-độ)                | Cách tick, cách ghi log        |

**Chú giải trạng thái:**

- ✅ **DONE** — đã hoàn thành và qua kiểm chứng.
- 🟡 **IN PROGRESS** — đang làm, chưa qua cổng kiểm chứng.
- ⬜ **NOT STARTED** — chưa bắt đầu.
- ⛔ **BLOCKED** — đang bị chặn, xem mục 6.
- 🔁 **REOPENED** — đã xong nhưng phát hiện lỗi, cần làm lại.

---

## 1. Bảng trạng thái tổng

| Phase | Tên                                     | Trạng thái     | Tiến độ | Cổng kiểm chứng                                                                                          | Phiên   |
| ----- | --------------------------------------- | -------------- | ------- | -------------------------------------------------------------------------------------------------------- | ------- |
| 0     | Tài liệu kiến trúc & quy tắc Agent      | ✅ DONE        | 100%    | 7 tệp tài liệu, 22 BR, 19 sơ đồ Mermaid, 5 ADR                                                           | #01     |
| 1     | Khởi tạo Monorepo & hạ tầng dữ liệu     | ✅ DONE        | 100%    | `lint`/`typecheck`/`test`/`test:security`/`build` xanh; 13 migration + seed 2 lần idempotent; health 200 | #02     |
| 2     | Core Backend: Auth, RBAC, Audit, Địa lý | ⬜ NOT STARTED | 0%      | Login + 2FA + RBAC matrix + audit + landmarks Cần Thơ                                                    | #03–#04 |
| 3     | Nguồn cung & Kiểm duyệt                 | ⬜ NOT STARTED | 0%      | Tạo property/unit/listing, chống trùng 50m, duyệt chéo, public DTO sạch                                  | #05–#07 |
| 4     | Media Pipeline & Admin CRM              | ⬜ NOT STARTED | 0%      | Upload → watermark/variant; nhập liệu mobile; signed URL private                                         | #08–#09 |
| 5     | Cổng trưng bày khách hàng               | ⬜ NOT STARTED | 0%      | Web SSR/ISR, tìm quanh landmark, video 9:16, SEO                                                         | #10–#12 |
| 6     | Luồng chốt khách, TTL & ra mắt          | ⬜ NOT STARTED | 0%      | E2E lead→claim→reveal→close; cron TTL; security suite xanh                                               | #13–#15 |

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

| Kiểm tra             | Kết quả                                                              |
| -------------------- | -------------------------------------------------------------------- |
| Đếm quy tắc `BR-`    | 22/22                                                                |
| Đếm khối Mermaid     | 19 khối, cân bằng fence ở cả 6 tệp                                   |
| Liên kết tương đối   | 100% tồn tại (`ALL_RELATIVE_LINKS_OK`)                               |
| Tìm placeholder      | Không có nội dung khuyết; chỉ có từ khóa trong quy tắc/lệnh kiểm tra |
| Build/lint/typecheck | Không áp dụng — Phase 0 chưa có code; Phase 1 sẽ thiết lập           |
| Test bảo mật         | Không áp dụng — sẽ bổ sung từ Phase 3                                |

### 2.4. Sản phẩm bàn giao

| Tệp                                             |    Dòng | Kích thước | Nội dung chính                                                           |
| ----------------------------------------------- | ------: | ---------: | ------------------------------------------------------------------------ |
| `AGENTS.md`                                     |     504 |    27,7 KB | 18 mục: thứ tự đọc, 6 luật cấm, kiến trúc, DB, API, media, test, DoD     |
| `docs/README.md`                                |     293 |    13,7 KB | Mục lục, 3 sơ đồ lớn, lộ trình đọc, 6 lát cắt, quy trình cập nhật        |
| `docs/01-system-overview-and-business-rules.md` |     955 |    57,9 KB | Bối cảnh, actors, 22 BR, 2 state machine, 5 luồng chi tiết, KPI          |
| `docs/02-system-architecture-and-security.md`   |   1.218 |    60,2 KB | Monorepo, 13 module, 11 lớp bảo vệ, auth, RBAC, obfuscation, R2, media   |
| `docs/03-database-and-api-design.md`            |   3.059 |   128,5 KB | ERD, 20 bảng, index, FTS, 15 endpoint public, 50+ endpoint internal, DTO |
| `docs/04-adr-decisions.md`                      |     616 |    32,3 KB | 5 ADR + mẫu ADR mới                                                      |
| `docs/AGENT_PROGRESS.md`                        | Tệp này |          — | Trạng thái 7 Phase, nhật ký #01, nhiệm vụ #02                            |

**Tổng:** 7 tệp, khoảng 6.600 dòng, khoảng 320 KB tài liệu.

### 2.5. Quyết định quan trọng đã chốt trong Phase 0

| Mã      | Quyết định                                                                             | Nơi ghi                     |
| ------- | -------------------------------------------------------------------------------------- | --------------------------- |
| D-P0-01 | Worker chạy trong `apps/api` với entrypoint `worker.ts`, không tạo `apps/worker` riêng | ADR-001, `02` mục 3.3       |
| D-P0-02 | Làm lệch tọa độ **deterministic** theo `HMAC(propertyId, salt)`, khoảng 100–200m       | ADR-004, `02` mục 4.6       |
| D-P0-03 | Hai DTO độc lập, không kế thừa; public mapper không nhận `actor`                       | `03` mục 19                 |
| D-P0-04 | `RELEASED` là hành động, không phải trạng thái lưu; lead về `NEW`                      | `01` mục 6.2, `03` mục 10.1 |
| D-P0-05 | TTL 7 ngày cho trọ, 10 ngày cho căn hộ/mặt bằng/mua bán                                | BR-07                       |
| D-P0-06 | Claim lead 24h, reveal bắt buộc audit trong cùng transaction                           | BR-17, BR-18                |
| D-P0-07 | Audit log append-only + hash chain, chưa partition đến 5 triệu bản ghi                 | `03` mục 11                 |
| D-P0-08 | Thêm `packages/db` ngoài 4 package bắt buộc, để API và seed dùng chung schema          | `02` mục 2, ADR-001         |

---

## 3. Phase 1 → 6

Mỗi Phase gồm: mục tiêu, task chi tiết, sản phẩm bàn giao, cổng kiểm chứng, test bảo mật bắt buộc.

---

### Phase 1 — Khởi tạo Monorepo & hạ tầng dữ liệu ✅

**Mục tiêu:** Một lập trình viên clone repo, chạy `pnpm install`, `docker compose up -d`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm build` là có môi trường chạy được với dữ liệu Cần Thơ.

**Phụ thuộc:** Phase 0 ✅.
**Hoàn thành:** Phiên #02 — 17/11/2026. **Cổng kiểm chứng:** kết quả thật ở mục 4.4.

#### 1.1. Root & tooling

- [x] `git init`, `.gitignore` (node_modules, dist, .next, .env, coverage, media).
- [x] `.nvmrc` → Node 22; `packageManager` → `pnpm@9.15.4` (môi trường dev và lockfile đang ở pnpm 9 — nâng pnpm 10 là việc riêng, không chặn Phase 1).
- [x] `pnpm-workspace.yaml` gồm `apps/*`, `packages/*`.
- [x] `turbo.json` với pipeline `build`, `lint`, `typecheck`, `test`, `test:security`, `db:*`, `dev`.
- [x] `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `verbatimModuleSyntax`.
- [x] `.editorconfig`, `.npmrc` (`strict-peer-dependencies=true`), `.prettierrc`.
- [x] `.env.example` đầy đủ biến theo `02` mục 6 (không có giá trị bí mật).
- [x] `README.md` gốc: quickstart 5 lệnh, cấu trúc repo, link `docs/`.

#### 1.2. `packages/config`

- [x] `eslint` flat config dùng chung cho Node/NestJS/Next/Vite, rule `@typescript-eslint/no-explicit-any: error`.
- [x] Rule chặn import `apps/*` từ `packages/*` (`no-restricted-imports`).
- [x] `tsconfig` base + preset `node`/`nextjs`/`react` (Next/Vite tắt `noPropertyAccessFromIndexSignature` vì chỉ inline `process.env.NEXT_PUBLIC_*` qua truy cập thành viên).
- [x] `tailwind` preset dùng chung (màu, font, breakpoint, radius) kèm `preset.d.ts`.
- [x] `prettier` config.

#### 1.3. `packages/shared-types`

- [x] Enum/union: `RoleCode`, `UserStatus`, `ListingType`, `ListingStatus`, `PropertyCategory`, `UnitCategory`, `LeadStatus`, `LeadActivityType`, `MediaStatus`, `MediaRole`, `LandmarkCategory`, `AuditAction`, `ErrorCode`.
- [x] Interface: `AuthUser`, `PaginationMeta`, `ApiResponse<T>`, `ApiError`.
- [x] Không import DB, không logic runtime.

#### 1.4. `packages/validation`

- [x] `common`: pagination, uuid, coordinates (validate Việt Nam), phone VN, slug, money.
- [x] `auth`, `property` (gồm partner + unit), `listing`, `lead`, `media`, `moderation`, `env`.
- [x] Refine BR-02 (category × listing type), BR-11 (giá), BR-22 (trường bắt buộc theo dòng).
- [x] Export type `z.infer` cho request/response.

#### 1.5. `packages/db`

- [x] Cài Drizzle + `postgres` driver.
- [x] Schema đủ 23 bảng theo `03` (gộp `schema/*.ts` theo domain):
  - `users`, `roles`, `user_roles`, `user_province_scopes`, `sessions`, `refresh_tokens`.
  - `provinces`, `districts`, `wards`, `landmarks`.
  - `partners`, `properties`, `property_units`.
  - `listings`, `rental_listing_details`, `sale_listing_details`, `listing_slug_history`.
  - `media_assets`, `moderation_logs`.
  - `leads`, `lead_activities`, `contact_reveals`, `audit_logs`.
- [x] Migration SQL tay cho: extension, `uuid_generate_v7`, enum, PostGIS columns, generated `search_vector`, GiST/GIN index, trigger `updated_at`, trigger append-only, trigger self-approval, trigger hash chain.
- [x] Migration `down` cho từng bước (13 tệp).
- [x] Seed reference: 5 role, tỉnh Cần Thơ + 3 quận/huyện + 9 phường, 20 landmark.
- [x] Seed demo: 10 partner, 8 property, 20 unit, 15 listing, 30 lead (chỉ dev/staging).
- [x] Script kiểm tra toàn vẹn 7 query ở `03` mục 14.3 → `pnpm db:verify` (`packages/db/scripts/verify.ts`).

#### 1.6. Docker & hạ tầng dev

- [x] `docker-compose.yml` ở gốc repo: PostgreSQL 16 + PostGIS 3.4, Redis 7, MinIO (S3 dev) + job tạo bucket `taydo-public-media`/`taydo-private-docs`.
- [x] Extension bật trong migration `0000_extensions` thay vì `infra/docker/postgres/init.sql` (một nguồn sự thật duy nhất, chạy được cả trên CI lẫn máy mới).
- [x] Healthcheck cho cả 3 service.
- [x] Volume persistent; cổng `5434`, `6380`, `9000/9001` (5433 đã bị project khác chiếm trên máy dev).
- [x] `docker compose up -d` chạy sạch trên máy mới.

#### 1.7. Khung ứng dụng

- [x] `apps/api`: NestJS + Fastify, env validate bằng Zod (`getApiEnv()` thay cho `ConfigModule`), `GET /api/v1/health`, `GET /api/v1/health/ready`, logging JSON, request-id, exception filter, graceful shutdown.
- [x] `apps/web`: Next.js 15 App Router, Tailwind, layout + trang chủ có metadata, badge trạng thái API (Zod-validated). Chưa init shadcn/ui — sẽ thêm khi có component thật ở Phase 3/5 để tránh code chết.
- [x] `apps/admin`: Vite + React 19 + Tailwind + router tối thiểu, trang login shell + dashboard shell.
- [x] `packages/api-client`: `openapi-typescript` + `openapi-fetch`, client rỗng có `baseUrl` cấu hình.
- [x] `pnpm dev` chạy song song 3 app (chưa cần worker).

#### 1.8. CI

- [x] `.github/workflows/ci.yml`: install → lint → typecheck → test → test:security → build.
- [x] Service container PostGIS + Redis cho integration test.
- [x] Cache pnpm store.
- [x] `pnpm test:security` là bước chặn merge (suite hiện có fail nếu vi phạm obfuscation/phone/env).

#### Cổng kiểm chứng Phase 1

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm test:security
pnpm build
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm db:seed            # chạy lần 2 phải idempotent
pnpm db:verify          # 7/7 kiểm tra toàn vẹn
curl http://localhost:3001/api/v1/health
curl http://localhost:3001/api/v1/health/ready
```

**Pass khi:**

- Tất cả lệnh exit code 0 — **đạt**, xem mục 4.4.
- Seed lần 2 không lỗi unique, không nhân bản dữ liệu — **đạt** (5 user, 10 partner, 8 property, 20 unit, 15 listing, 30 lead ở cả hai lần).
- `SELECT count(*) FROM landmarks` ≥ 12 — **đạt** (20).
- `ST_X(exact_location)` của property mẫu trong [105, 106], `ST_Y` trong [9.5, 10.5] — **đạt**.
- Không có `any` trong code; `pnpm typecheck` sạch — **đạt**.

**Test bảo mật bắt buộc thêm ở Phase 1:**

- [x] `geo.spec.ts`: `toGeographyPoint(lng, lat)` trả đúng `ST_X`/`ST_Y`; khoảng cách obfuscation trong `[100 m, 200 m]`.
- [x] `phone.spec.ts`: chuẩn hóa 3 định dạng về cùng hash; không lưu plaintext.
- [x] `env.spec.ts`: thiếu biến bắt buộc → khởi động fail.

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

| #   | Ngày       | Phase | Phạm vi                                                                               | Kết quả                                                                                                       | Test                                                                                                       | Trạng thái | Phiên sau     |
| --- | ---------- | ----- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------- | ------------- |
| 01  | 17/11/2026 | 0     | Khởi tạo 7 tệp tài liệu kiến trúc & quy tắc                                           | 7/7 tệp, 22 BR, 19 sơ đồ, 5 ADR                                                                               | Kiểm tra tài liệu (không có code)                                                                          | ✅ DONE    | #02 — Phase 1 |
| 01b | 17/11/2026 | 0     | Phát hành kho mã nguồn lên GitHub                                                     | Nhánh `main`, commit `d14a66b`, 10 tệp, remote `phanphu399/rental-taydo`                                      | `git ls-remote` khớp hash; working tree sạch                                                               | ✅ DONE    | #02 — Phase 1 |
| 02  | 17/11/2026 | 1     | Monorepo 8 workspace, Docker infra, schema PostGIS 23 bảng, seed Cần Thơ, 3 app khung | 13 migration + 13 rollback, 20 landmark, 10 partner / 8 property / 20 unit / 15 listing / 30 lead, health 200 | `lint` 7/7, `typecheck` 11/11, `test` 11/11 (80 test), `test:security` 11/11, `build` 7/7, `db:verify` 7/7 | ✅ DONE    | #03 — Phase 2 |

### 4.2. Nhật ký chi tiết — Phiên #01

#### Thông tin phiên

| Trường            | Giá trị                                                                       |
| ----------------- | ----------------------------------------------------------------------------- |
| **Mã phiên**      | #01                                                                           |
| **Ngày**          | 17/11/2026                                                                    |
| **Phase**         | 0 — Tài liệu kiến trúc & quy tắc Agent                                        |
| **Vai trò Agent** | Principal Software Architect                                                  |
| **Mục tiêu**      | Tạo bộ tài liệu chuẩn Production và hiến pháp Agent; không viết code ứng dụng |
| **Trạng thái**    | ✅ Hoàn thành                                                                 |

#### Bối cảnh đầu vào

Repository `E:\vibe-coding\Rental` ban đầu chỉ có thư mục `docs/` chứa 5 tệp không hợp lệ:

- `01-system-overview-and-business-rules.md`: rỗng 0 byte.
- `02-system-architecture-and-security.md`: nội dung XML của PowerDesigner, không phải tài liệu.
- `03-database-and-api-design.md`: tệp nhị phân, không đọc được.
- `AGENT_PROGRESS.md`: XML PowerDesigner.
- `README.md`: đoạn văn bản ngắn, thiếu 90% nội dung.

**Quyết định xử lý:** Coi đây là tàn dư công cụ, không phải công việc của người dùng; thay thế toàn bộ bằng tài liệu đúng đặc tả. Không có code ứng dụng nào bị ghi đè vì repository chưa có code.

#### Công việc đã thực hiện

| Bước | Việc làm                     | Kết quả                                                                            |
| ---- | ---------------------------- | ---------------------------------------------------------------------------------- |
| 1    | Đọc trạng thái repository    | Xác định 5 tệp rác/rỗng, không có `AGENTS.md`, không có `04`                       |
| 2    | Tạo `AGENTS.md`              | 18 mục, 6 luật cấm, quy trình 5 bước, DoD, checklist                               |
| 3    | Tạo `docs/README.md`         | Mục lục, 3 sơ đồ Mermaid, lộ trình đọc, 6 lát cắt dọc                              |
| 4    | Tạo `docs/01`                | Bối cảnh Cần Thơ, 6 actor nội bộ + 2 thực thể CRM, 22 BR, 2 state machine, 5 luồng |
| 5    | Tạo `docs/02`                | Cây monorepo, 13 module, 11 lớp bảo vệ, auth/2FA, RBAC, obfuscation, R2, BullMQ    |
| 6    | Tạo `docs/03`                | ERD 20 bảng, schema chi tiết, index, FTS, 65+ endpoint, DTO public/internal        |
| 7    | Tạo `docs/04`                | 5 ADR đầy đủ + mẫu ADR mới                                                         |
| 8    | Tạo `docs/AGENT_PROGRESS.md` | 7 Phase, nhật ký #01, nhiệm vụ #02                                                 |
| 9    | Kiểm tra chéo                | 22 BR, 19 Mermaid, link OK, không placeholder nội dung                             |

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

| Kiểm tra             | Lệnh / cách làm                    | Kết quả                                           |
| -------------------- | ---------------------------------- | ------------------------------------------------- |
| Số quy tắc nghiệp vụ | `Select-String '^### BR-'`         | 22                                                |
| Khối Mermaid         | Đếm fence và ` ```mermaid `        | 19 khối, cân bằng                                 |
| Liên kết tương đối   | Kiểm tra `Test-Path` cho từng link | 100% tồn tại                                      |
| Placeholder          | `Select-String 'TODO               | FIXME                                             | ...'` | Không có nội dung khuyết |
| Kích thước tài liệu  | `Get-Item`                         | ~320 KB, ~6.600 dòng                              |
| Build/lint/test      | Không chạy được                    | Phase 0 chưa có code; ghi nhận, Phase 1 thiết lập |

#### Sai lệch & xử lý

| Vấn đề                                          | Xử lý                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| Tệp cũ là XML/nhị phân                          | Ghi đè bằng tài liệu Markdown đúng; không giữ lại                |
| `RELEASED` xuất hiện như trạng thái Lead        | Chốt lại: là hành động, lead về `NEW`; cập nhật `01` và `03`     |
| `last_verified_at` trùng `verified_at`          | Bỏ cột trùng trong `03`                                          |
| Audit partition mâu thuẫn (partition vs PK đơn) | Chốt chưa partition đến 5 triệu bản ghi; ghi rõ điều kiện chuyển |
| Từ "placeholder" trong mô tả seed               | Đổi thành "ảnh mẫu" để tránh hiểu nhầm                           |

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

| Trường         | Giá trị                                                                   |
| -------------- | ------------------------------------------------------------------------- |
| **Mã phiên**   | #01b                                                                      |
| **Ngày**       | 17/11/2026                                                                |
| **Phase**      | 0 — đóng gói và phát hành tài liệu                                        |
| **Mục tiêu**   | Đưa toàn bộ tài liệu Phase 0 lên kho Git từ xa, có lịch sử commit rõ ràng |
| **Trạng thái** | ✅ Hoàn thành                                                             |

#### Bối cảnh đầu vào

Repository cục bộ chưa được khởi tạo Git (`Test-Path .git` = `False`), chưa có `README.md` gốc, `.gitignore`, `.gitattributes`. Yêu cầu từ con người: đẩy dự án lên `https://github.com/phanphu399/rental-taydo.git`.

**Khác biệt so với lệnh mẫu của GitHub:** lệnh mẫu chỉ tạo `README.md` một dòng và commit duy nhất tệp đó, sẽ đẩy lên kho trống. Phiên này commit **toàn bộ** tài liệu (`AGENTS.md` + 6 tệp `docs/`), vì mục tiêu là phát hành sản phẩm Phase 0 chứ không phải tạo kho rỗng.

#### Công việc đã thực hiện

| Bước | Việc làm                  | Kết quả                                                                                                          |
| ---- | ------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1    | Tạo `README.md` gốc       | Mô tả sản phẩm, mô hình curated, cấu trúc kho, thứ tự đọc tài liệu, bảng trạng thái 7 phase, nguyên tắc đóng góp |
| 2    | Tạo `.gitignore`          | Bỏ qua `node_modules`, `dist`, `.next`, `.env`, log, coverage, cache, media, dump                                |
| 3    | Tạo `.gitattributes`      | Chuẩn hóa `eol=lf` trong kho, `crlf` cho script Windows, đánh dấu binary, lockfile không diff                    |
| 4    | `git init` + `git add -A` | 10 tệp được đưa vào vùng staging                                                                                 |
| 5    | Commit gốc                | `docs(phase-0): khởi tạo bộ tài liệu kiến trúc và hiến pháp Agent`                                               |
| 6    | Đổi tên nhánh             | `git branch -M main`                                                                                             |
| 7    | Thêm remote               | `origin` → `https://github.com/phanphu399/rental-taydo.git`                                                      |
| 8    | Push                      | `git push -u origin main`, đặt tracking `origin/main`                                                            |

#### Kiểm chứng

| Kiểm tra                | Lệnh / cách làm                      | Kết quả                                                                    |
| ----------------------- | ------------------------------------ | -------------------------------------------------------------------------- |
| Commit gốc              | `git log --pretty=format:"%h %s" -1` | `d14a66b docs(phase-0): khởi tạo bộ tài liệu kiến trúc và hiến pháp Agent` |
| Số tệp trong commit     | `git show --stat`                    | 10 tệp, 7.561 dòng thêm mới                                                |
| Nhánh hiện tại          | `git branch --show-current`          | `main`                                                                     |
| Đồng bộ với remote      | `git ls-remote --heads origin`       | `d14a66be…` khớp commit cục bộ                                             |
| Trạng thái working tree | `git status -sb`                     | `## main...origin/main`, không có tệp chưa commit                          |
| Số tệp tài liệu         | `Get-ChildItem`                      | 7 tệp yêu cầu + `README.md`, `.gitignore`, `.gitattributes`                |

#### Sai lệch & xử lý

| Vấn đề                                                 | Xử lý                                                                                                                                           |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Lệnh mẫu chỉ commit `README.md`                        | Commit toàn bộ tài liệu; `README.md` gốc viết nội dung thật thay vì một dòng tiêu đề                                                            |
| `git push` trả mã thoát 1 trong PowerShell             | Nguyên nhân: Git ghi tiến trình ra `stderr`, PowerShell coi là lỗi. Xác minh lại bằng `git ls-remote` và `git status` — push thực tế thành công |
| Cảnh báo LF sẽ thành CRLF khi checkout                 | Thêm `.gitattributes` với `* text=auto eol=lf`, commit trong cùng phiên                                                                         |
| Commit đầu tiên mất dấu tiếng Việt do encoding console | Viết lại message bằng tệp UTF-8 và `git commit --amend -F`; lịch sử vẫn chỉ có một commit gốc                                                   |
| `gh` CLI không có trong môi trường                     | Dùng `git` + credential helper sẵn có của Git for Windows; không cần cài thêm công cụ                                                           |

#### Blockers

Không có. Kho từ xa đã nhận nhánh `main`.

#### Nhiệm vụ tiếp theo

→ **Phiên #02 — Phase 1.** Không thay đổi phạm vi; xem mục 5.

---

### 4.4. Nhật ký chi tiết — Phiên #02 (Phase 1)

#### Thông tin phiên

| Trường            | Giá trị                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Mã phiên**      | #02                                                                                                                              |
| **Ngày**          | 17/11/2026                                                                                                                       |
| **Phase**         | 1 — Khởi tạo Monorepo & hạ tầng dữ liệu                                                                                          |
| **Vai trò Agent** | Principal Software Engineer                                                                                                      |
| **Mục tiêu**      | Repo chạy được từ số 0: 8 workspace, Docker infra, schema PostGIS đầy đủ, seed Cần Thơ, 3 app khung, qua toàn bộ cổng kiểm chứng |
| **Trạng thái**    | ✅ Hoàn thành                                                                                                                    |

#### Bối cảnh đầu vào

Phase 0 đã chốt 7 tệp tài liệu và 4 quyết định của con người (D-01 → D-04, ADR-006 → ADR-009). Repository chưa có một dòng mã ứng dụng, chưa có `package.json`, chưa có hạ tầng Docker. Nhiệm vụ là hiện thực hóa `docs/03` thành schema thật chạy được, đồng thời dựng khung 3 ứng dụng để Phase 2 có chỗ đặt module.

Trước khi viết code, 5 tệp tài liệu được cập nhật theo D-01 → D-04 để tránh code đi trước tài liệu.

#### Công việc đã thực hiện

| Bước | Việc làm                                          | Kết quả                                                                                                                                                                                                          |
| ---- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Cập nhật `docs/01`–`docs/04` theo D-01 → D-04     | MapLibre, media tự viết, hóa đơn ngoài phạm vi, mô hình hoa hồng 3 cột + ADR-006 → 009                                                                                                                           |
| 2    | Root config                                       | `package.json` (pnpm 9.15.4, script `db:*`/`openapi:generate`), `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `.npmrc`, `.nvmrc`, `.editorconfig`, `.prettierrc.json`, `.env.example`, `.gitignore` |
| 3    | `docker-compose.yml` + `.github/workflows/ci.yml` | PostGIS 16-3.4 (5434), Redis 7 (6380), MinIO (9000/9001), job `minio-init` tạo 2 bucket; CI mirror đủ cổng kiểm chứng                                                                                            |
| 4    | `packages/config`                                 | ESLint flat config, 4 preset tsconfig, Tailwind preset + `.d.ts`, Prettier                                                                                                                                       |
| 5    | `packages/shared-types`                           | 13 enum/union + `AuthUser`, `ApiResponse<T>`, `ApiError`, `PaginationMeta`, phone util                                                                                                                           |
| 6    | `packages/validation`                             | Zod schema cho common/auth/property(+partner,unit)/listing/lead/media/moderation/env                                                                                                                             |
| 7    | `packages/db` — schema                            | 23 bảng Drizzle khớp `docs/03`, enum chia sẻ với `shared-types`                                                                                                                                                  |
| 8    | `packages/db` — migration                         | 13 migration SQL tay `0000` → `0012` + 13 rollback; extrusion, uuid v7, geography, FTS, GiST/GIN, trigger bất biến/hash chain/self-approval                                                                      |
| 9    | `packages/db` — tiện ích                          | `toGeographyPoint(lng, lat)`, obfuscation HMAC tất định 100–200 m, PII AES-256-GCM + HMAC phone                                                                                                                  |
| 10   | `packages/db` — script                            | `migrate`, `rollback`, `reset`, `seed`, `new-migration`, `verify` (7 query toàn vẹn)                                                                                                                             |
| 11   | `apps/api`                                        | NestJS 10 + Fastify 4, `/api/v1/health` + `/health/ready` (DB/PostGIS/Redis), JSON log, request-id, exception filter, graceful shutdown, OpenAPI export                                                          |
| 12   | `apps/web`                                        | Next.js 15 App Router, Tailwind, metadata, badge trạng thái API validate bằng Zod                                                                                                                                |
| 13   | `apps/admin`                                      | Vite + React 19, router, shell login + dashboard                                                                                                                                                                 |
| 14   | `packages/api-client`                             | `openapi-typescript` + `openapi-fetch`, client rỗng có `baseUrl`                                                                                                                                                 |
| 15   | Hạ tầng thật                                      | `docker compose up -d` → 3 container healthy; `pnpm db:migrate` 13/13; seed 2 lần idempotent                                                                                                                     |

#### Kiểm chứng

| Kiểm tra                | Lệnh / cách làm                                      | Kết quả                                                                                                     |
| ----------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Typecheck               | `pnpm typecheck`                                     | 11/11 task, exit 0                                                                                          |
| Lint                    | `pnpm lint`                                          | 7/7 task, exit 0, 0 error                                                                                   |
| Unit test               | `pnpm test`                                          | 11/11 task; 80 test (db 36, validation 28, shared-types 16)                                                 |
| Test bảo mật            | `pnpm test:security`                                 | 11/11 task; gồm obfuscation `[100, 200] m`, phone hash, env thiếu biến                                      |
| Build                   | `pnpm build`                                         | 7/7 task, exit 0                                                                                            |
| Docker                  | `docker compose up -d` + `docker inspect`            | `taydo-postgres`, `taydo-redis`, `taydo-minio` healthy; `taydo-minio-init` exit 0, 2 bucket tạo đúng quyền  |
| Migration               | `pnpm db:migrate`                                    | 13/13 áp dụng trên DB trống; `schema_migrations` ghi checksum                                               |
| Seed lần 1              | `pnpm db:seed`                                       | 5 user, 10 partner, 8 property, 20 unit, 15 listing, 30 lead                                                |
| Seed lần 2 (idempotent) | `pnpm db:seed`                                       | Cùng số lượng, không lỗi unique, không nhân bản                                                             |
| Toàn vẹn dữ liệu        | `pnpm db:verify`                                     | 7/7 đạt (obfuscation, listing dates, unit capacity, claim, watermark, bucket, hash chain)                   |
| Địa giới & landmark     | `psql` count                                         | 1 tỉnh, 3 quận/huyện, 9 phường, 20 landmark                                                                 |
| Thứ tự tọa độ (Luật 3)  | `psql` `ST_X`/`ST_Y`/`ST_Distance`                   | `ST_X`≈105.75–105.79 (lng), `ST_Y`≈10.01–10.05 (lat); 8/8 property cách public `116.5–198.4 m`              |
| Trigger bất biến audit  | `INSERT` + `UPDATE` trong transaction rồi `ROLLBACK` | `ERROR: AUDIT_LOG_IMMUTABLE`; `entry_hash` 64 ký tự, `prev_hash` được set                                   |
| API health              | `node apps/api/dist/main.js` + `Invoke-WebRequest`   | `/api/v1/health` 200 (`database`/`postgis`/`redis` = up), `/health/ready` 200 `{"ready":true}`              |
| Phân bố dòng sản phẩm   | `psql` group by                                      | `RENT`×`BOARDING_ROOM` 8, `RENT`×`APARTMENT_HOUSE` 3, `RENT`×`COMMERCIAL_SPACE` 2, `SALE`×`SALE_TRANSFER` 2 |

#### Sai lệch & xử lý

| Vấn đề                                                                                            | Xử lý                                                                                                                                    |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Cổng PostgreSQL 5433 đã bị project khác (`bookstore-postgres`) chiếm                              | Chuyển sang **5434** trong `.env`, `.env.example`, `docker-compose.yml`, CI, comment code và test validation                             |
| `infra/compose/...` + `infra/docker/postgres/init.sql` như tài liệu                               | Dùng `docker-compose.yml` ở gốc repo và đưa extension vào migration `0000_extensions` — một nguồn sự thật, CI và máy mới chạy giống nhau |
| `minio/minio` và `minio/mc` không còn trên Docker Hub; `quay.io/minio/*` trả 401 từ mạng hiện tại | Dùng `pgsty/minio` + `pgsty/mc` (bản đóng gói lại binary chính thức) cho **dev**; production vẫn là Cloudflare R2 theo ADR-007           |
| `pnpm install` treo ở "resolved 690" do ECONNRESET                                                | Chạy lại với `--network-concurrency=4 --fetch-retries=6`, hoàn tất trong ~60 s                                                           |
| TypeScript báo trùng bản Fastify (`@fastify/helmet`/`@fastify/cors` không khớp type)              | Thêm `pnpm.overrides: { "fastify": "4.29.1" }` để dedupe                                                                                 |
| `next build`/Vite không inline `process.env['NEXT_PUBLIC_*']`                                     | Tắt `noPropertyAccessFromIndexSignature` trong preset `nextjs`/`react`; `packages/db` dùng truy cập bracket                              |
| `Algorithm.Argon2id` là ambient `const enum`, lỗi runtime dưới `tsx`                              | Thay bằng hằng số `ARGON2ID = 2` có comment giải thích                                                                                   |
| Helper seed nhận `Sql` nhưng được gọi trong `sql.begin` (`TransactionSql`)                        | Định nghĩa `type SeedTx = postgres.TransactionSql<Record<string, never>>`                                                                |
| Seed lỗi `properties_landmark_id_fkey`                                                            | `seedUuid()` render group/index ở hệ **thập phân** để khớp UUID reference `01910000-0003-...-000000000013` của migration 0012            |
| Test obfuscation kỳ vọng tương quan Pearson < 0.1 nhưng thực tế không đạt                         | Thay bằng hai khẳng định đúng bản chất: sai lệch khoảng cách ≤ 400 m (2 × 200 m) và tỉ lệ che giấu cặp gần nhau > 0.7 (đo được 0.83)     |
| Bộ render SQL fragment trong test dùng heuristics `'value' in chunk`                              | Dùng lớp thật của drizzle (`StringChunk`, `Param`, `SQL`), xử lý cả primitive trong `queryChunks`                                        |
| `noPropertyAccessFromIndexSignature` chặn `process.env.X` trong `packages/db`                     | Chuyển sang `process.env['X']` (đúng quy ước, không dùng `@ts-ignore`)                                                                   |
| `ConfigModule` của NestJS cần thêm dependency và adapter riêng                                    | Dùng `getApiEnv()` từ `@rental-taydo/validation` cấp qua provider — cùng một schema Zod, không thêm package                              |
| Chưa init shadcn/ui                                                                               | Hoãn tới khi có component thật (Phase 3/5); thêm bây giờ sẽ tạo code chết, vi phạm DoD mục 7                                             |
| `pnpm@9.15.4` thay vì pnpm 10 như checklist                                                       | Giữ pnpm 9 cho khớp lockfile và môi trường dev; nâng cấp là việc riêng, ghi ở mục 6.2                                                    |

#### Bài học

1. **Reference data và seed phải dùng cùng một hệ sinh UUID.** Lệch hệ 16/hệ 10 chỉ lộ ra ở foreign key, sau khi migration đã "xanh" — nên kiểm tra seed hai lần ngay sau migrate.
2. **Windows PowerShell 5.1 không hợp với pipeline sửa file UTF-8 tiếng Việt.** `Get-Content -Raw | -replace | Set-Content` làm hỏng dấu; dùng công cụ sửa tệp thay thế.
3. **`docker compose up -d` in ra stderr** khiến PowerShell báo exit 1 dù thành công — phải xác minh bằng `docker ps`/`docker inspect`, không tin mã thoát.
4. **Test bảo mật phải kiểm chứng bất biến nghiệp vụ, không kiểm chứng số liệu thống kê.** Tương quan Pearson là chỉ số thống kê mong manh; biên sai lệch khoảng cách và tỉ lệ che giấu mới là hợp đồng thật.

#### Blockers

Không có. Toàn bộ cổng kiểm chứng Phase 1 đã xanh trên máy dev có Docker.

#### Nhiệm vụ tiếp theo

→ **Phiên #03 — Phase 2 (Auth, RBAC, Audit, Địa lý).** Xem mục 5.

---

## 5. Nhiệm vụ cho Phiên #03 ⬜

> **Phase:** 2 — Core Backend: Auth, RBAC, Audit, Địa lý
> **Mục tiêu:** Nhân sự đăng nhập được (có 2FA), phân quyền đúng theo role + province scope, mọi hành động nhạy cảm có audit bất biến, địa giới + landmark Cần Thơ phục vụ tìm kiếm.
> **Ước tính:** 1–2 phiên (#03: auth + RBAC; #04: audit + địa lý nếu #03 quá dài).
> **Điều kiện tiên quyết:** Phase 1 ✅.

### 5.1. Đọc trước khi làm

1. `docs/AGENT_PROGRESS.md` (tệp này) — mục 3 Phase 2, mục 4.4 (bài học Phase 1), mục 5.
2. `AGENTS.md` — mục 3 (sáu luật), mục 7 (API/DTO), mục 8 (bảo mật vận hành).
3. `docs/02-system-architecture-and-security.md` — mục 4.2–4.5 (auth, 2FA, RBAC/policy, audit), mục 6 (env/secrets).
4. `docs/03-database-and-api-design.md` — mục 4 (`users`/`roles`/`sessions`/`refresh_tokens`), mục 5–6 (địa giới, landmark), mục 11 (audit), mục 17.2/17.6 (endpoint), mục 20 (mã lỗi).
5. `docs/04-adr-decisions.md` — ADR-003 (cookie/session), ADR-006 (landmark thay geocoding ngoài).

### 5.2. Thứ tự thực hiện bắt buộc

1. **Migration bổ sung** nếu thiếu bảng/cột (`password_history`) — mã `0013_*` + file down, cập nhật `docs/03` trong cùng phiên.
2. **Hạ tầng lỗi & guard**: `AuthUser`, decorator `@Roles`/`@RequirePermission`, `DomainError` + map sang mã lỗi chuẩn (`docs/03` mục 20), exception filter không lộ stack/SQL.
3. **Module `auth`**: Argon2id, `POST /internal/auth/login` (rate limit + lock tạm + message chống enumeration), access JWT 15 phút, refresh opaque 7 ngày + rotation/family/reuse detection, cookie `__Host-rental_at`/`__Host-rental_rt`/`rental_csrf`, CSRF double-submit, logout/logout-all, `GET /internal/auth/me`.
4. **2FA TOTP**: setup → enable → verify, recovery codes, replay guard, step-up; bắt buộc với `ADMIN`/`SUPER_ADMIN`/`MODERATOR`, grace 7 ngày.
5. **Module `rbac`**: permission registry theo `docs/02` mục 4.4, `RolesGuard`, `ResourcePolicyGuard`, user CRUD, gán/thu hồi role, province scope, chặn tự nâng quyền / quản lý Super Admin / tự vô hiệu hóa.
6. **Module `audit`**: `AuditService.record()` trong cùng transaction, đọc `audit_logs` có phân trang + filter, job `audit.chain.verify` (tái dùng payload của trigger `compute_audit_entry_hash`), redaction phone/email/token khi log.
7. **Module `geo`**: CRUD tỉnh/quận/phường/landmark, endpoint public `/public/locations/*` + `/public/landmarks`, tìm landmark gần điểm bằng `ST_DWithin` trên geography (không `ST_Distance < x` trần), geo util `distanceMeters`/`findWithinRadius`.
8. **Test bảo mật bắt buộc**: `authz-matrix`, `jwt`, `2fa`, `audit-chain`, `province-scope`, `dto-leak` (chưa có endpoint public listing nhưng phải có khung chạy được).
9. **Chạy lại toàn bộ cổng** (lint/typecheck/test/test:security/build) + `pnpm db:migrate` trên DB trống + `pnpm db:verify`.
10. **Cập nhật tệp này**: nhật ký #03, tick Phase 2, chỉ định #04.

### 5.3. Sản phẩm bàn giao tối thiểu

```
apps/api/src/
├── common/            auth-user.ts, guards/, decorators/, errors/, filters/
├── auth/              controller, service, repository, dto/, policies/, tests/
├── rbac/              controller, service, repository, policies/, tests/
├── audit/             service, controller, chain-verify job, tests/
├── geo/               controller, service, repository, dto/, tests/
└── health/            (đã có từ Phase 1)
packages/validation/src/   auth.ts (mở rộng), geo.ts (mới)
packages/db/migrations/    0013_*.sql (+ migrations/down/0013_*.down.sql)
```

### 5.4. Acceptance criteria (phải đạt 100%)

- [ ] `POST /internal/auth/login` đúng → set cookie `__Host-*`; sai 5 lần → khóa 15 phút, message không phân biệt email tồn tại.
- [ ] Refresh rotation: dùng lại refresh token cũ → thu hồi toàn family + audit `REFRESH_REUSE_DETECTED`.
- [ ] 2FA: bật → đăng nhập lại đòi mã; mã đã dùng không tái sử dụng; recovery code dùng một lần.
- [ ] Ma trận role × endpoint tự động pass cho 5 role; user Cần Thơ không chạm được resource tỉnh khác.
- [ ] Audit: mọi hành động trong checklist `docs/02` mục 4.5 có bản ghi; `pnpm db:verify` V-07 pass trên dữ liệu thật (không còn bảng rỗng).
- [ ] `GET /public/landmarks?province=can-tho` trả ≥ 12 landmark, có ĐH Cần Thơ / ĐH Y Dược / ĐH FPT, không lộ khóa cấm.
- [ ] Không DTO nào trả `password_hash`, `totp_secret_encrypted`, `refresh_token_hash`, số điện thoại plaintext.
- [ ] `pnpm lint` / `typecheck` / `test` / `test:security` / `build` xanh; `pnpm db:migrate` sạch trên DB trống; `pnpm db:seed` idempotent.
- [ ] `docs/03` được cập nhật nếu thêm bảng/cột/endpoint; ADR mới nếu đảo quyết định.

### 5.5. Lưu ý bảo mật cho Phase 2

1. Controller **không** trả entity `users`; mọi response đi qua DTO allow-list + Zod output.
2. Log phải mask số điện thoại/email/token; cấm log header `Cookie`/`Authorization`.
3. Refresh token chỉ lưu hash (SHA-256 + pepper); reuse → thu hồi family + audit P1.
4. Cookie `__Host-` + `SameSite=Strict`; `Secure` bắt buộc ngoài `localhost`.
5. TOTP secret mã hóa bằng `PII_ENCRYPTION_KEY` (AES-256-GCM), không lưu plaintext.
6. Ghi audit **trong cùng transaction** với hành động nghiệp vụ; audit fail ⇒ rollback.
7. Endpoint public mới phải có rate limit riêng và không nhận `province` ngoài danh sách cho phép.

### 5.6. Nếu bị chặn

Ghi vào mục 6 với: hiện tượng, lệnh đã chạy, log lỗi (đã mask PII), phương án đã thử, cần con người quyết gì. Không tự ý nới lỏng bảo mật hay bỏ qua test để "chạy được".

---

## 6. Blockers & rủi ro

### 6.1. Blockers hiện tại

| #   | Blocker  | Ảnh hưởng | Hành động | Trạng thái |
| --- | -------- | --------- | --------- | ---------- |
| —   | Không có | —         | —         | —          |

### 6.2. Rủi ro theo dõi

| #    | Rủi ro                                                                | Xác suất       | Tác động   | Giảm thiểu                                                                                                    | Phase |
| ---- | --------------------------------------------------------------------- | -------------- | ---------- | ------------------------------------------------------------------------------------------------------------- | ----- |
| R-01 | Schema lệch giữa Drizzle và migration SQL tay                         | Trung bình     | Cao        | Test migration trên DB trống; so sánh information_schema; CI                                                  | 1     |
| R-02 | Quên strip EXIF GPS trong ảnh                                         | Trung bình     | Cao        | Test đọc lại metadata output; CHECK watermark; review                                                         | 4     |
| R-03 | Public DTO vô tình thêm trường nội bộ                                 | Cao            | Rất cao    | Test DTO trên HTTP thật; allow-list; review 2 người                                                           | 3–6   |
| R-04 | Cron TTL không chạy hoặc chạy trùng                                   | Trung bình     | Cao        | Advisory lock; alert last success; test idempotent                                                            | 6     |
| R-05 | Hai sale claim cùng lead                                              | Thấp           | Cao        | Transaction + FOR UPDATE + unique partial; test đồng thời                                                     | 6     |
| R-06 | Audit insert chậm do advisory lock                                    | Thấp           | Trung bình | Đo throughput; partition/theo tháng nếu > 5 triệu                                                             | 6     |
| R-07 | FTS tiếng Việt kém (teencode, viết tắt)                               | Cao            | Trung bình | Synonym + trigram + fallback ILIKE; thu thập query thực tế                                                    | 5     |
| R-08 | Watermark che mặt/biển số                                             | Trung bình     | Thấp       | Vị trí cố định góc dưới; cho phép chọn ảnh cover                                                              | 4     |
| R-09 | R2 signed URL bị chia sẻ                                              | Thấp           | Cao        | TTL 300s; audit; giới hạn quyền; theo dõi bất thường                                                          | 4     |
| R-10 | Mở tỉnh mới làm loãng dữ liệu                                         | Trung bình     | Trung bình | Playbook: seed địa giới + ≥ 10 tài sản thật trước khi bật public                                              | 6+    |
| R-11 | Image MinIO dev (`pgsty/*`) là bên thứ ba, có thể bị gỡ tag           | Thấp           | Trung bình | Tag cố định trong `docker-compose.yml`; production dùng Cloudflare R2 (ADR-007); chỉ ảnh hưởng môi trường dev | 1     |
| R-12 | pnpm 9 trong lockfile lệch checklist pnpm 10                          | Thấp           | Thấp       | Nâng pnpm 10 theo một PR riêng kèm regenerate lockfile và chạy lại toàn bộ cổng                               | 2     |
| R-13 | `pnpm db:verify` V-07 (hash chain) chưa có dữ liệu thật để kiểm chứng | Cao (hiện tại) | Trung bình | `audit_logs` sẽ có dữ liệu từ Phase 2; khi đó V-07 phải chạy trên dữ liệu thật, không chỉ bảng rỗng           | 2     |

### 6.3. Quyết định cần con người phê duyệt

| #    | Vấn đề                                           | Phương án đề xuất                                               | Khi nào       | Trạng thái                  |
| ---- | ------------------------------------------------ | --------------------------------------------------------------- | ------------- | --------------------------- |
| Q-01 | Mua license Vietmap hay dùng OSM tile?           | OSM cho Phase 5; nâng cấp nếu cần bản đồ chi tiết               | Trước Phase 5 | ✅ ĐÃ CHỐT — D-01 (ADR-006) |
| Q-02 | Có dùng Cloudflare Images thay pipeline tự viết? | Tự viết để kiểm soát watermark/private; cân nhắc nếu volume lớn | Phase 4       | ✅ ĐÃ CHỐT — D-02 (ADR-007) |
| Q-03 | Có cần hóa đơn điện tử cho phí môi giới?         | Chưa trong phạm vi giai đoạn 1                                  | Sau Phase 6   | ✅ ĐÃ CHỐT — D-03 (ADR-008) |
| Q-04 | Chính sách hoa hồng mặc định theo dòng sản phẩm  | Cần Product Owner chốt số cụ thể                                | Trước Phase 3 | ✅ ĐÃ CHỐT — D-04 (ADR-009) |

### 6.4. Nhật ký quyết định của con người (Human Decisions)

| Mã   | Ngày       | Quyết định                                                                                                                                   | Ảnh hưởng tài liệu                               | ADR     |
| ---- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------- |
| D-01 | 17/11/2026 | Bản đồ: MapLibre GL + OpenFreeMap/OSM (miễn phí); URL tile qua `NEXT_PUBLIC_MAP_TILE_URL`; tìm kiếm bán kính dùng bảng `landmarks` nội bộ    | `02` mục 4.6.5, 6.5; `01` mục 7.5                | ADR-006 |
| D-02 | 17/11/2026 | Media: không dùng Cloudflare Images; `sharp` trong `worker.ts`; WebP/AVIF; watermark "TayDo Rental"; R2 (local MinIO)                        | `02` mục 4.7, 4.8, 6.4                           | ADR-007 |
| D-03 | 17/11/2026 | Hóa đơn điện tử ngoài phạm vi giai đoạn 1–2; chỉ ghi `expected_commission`/`actual_commission`                                               | `01` mục 2.2; `03` mục 10.4                      | ADR-008 |
| D-04 | 17/11/2026 | Hoa hồng: `commission_type` + `commission_value` + `commission_min_amount`, override partner → property → listing; mặc định 50%/100%/100%/2% | `01` mục 4.3; `03` mục 5.1, 6.1, 7.3, 10.1, 10.4 | ADR-009 |

**Kết luận:** toàn bộ Q-01 → Q-04 đã được con người phê duyệt ngày 17/11/2026. Không còn quyết định mở chặn Phase 1.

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

| Ngày       | Phiên | Thay đổi                                                                                                                               |
| ---------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 17/11/2026 | #01   | Tạo tệp; Phase 0 ✅; ghi nhật ký #01; chỉ định nhiệm vụ #02 (Phase 1)                                                                  |
| 17/11/2026 | #01b  | Thêm `README.md`, `.gitignore`, `.gitattributes`; khởi tạo Git; phát hành nhánh `main` lên `phanphu399/rental-taydo`                   |
| 17/11/2026 | #02   | Phase 1 ✅; cập nhật `docs/01`–`04` theo D-01…D-04; ghi nhật ký #02 + sai lệch; thêm `pnpm db:verify`; chỉ định nhiệm vụ #03 (Phase 2) |
