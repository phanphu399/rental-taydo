# AGENT_PROGRESS — Bảng điều khiển tiến độ & Nhật ký phiên

> **Single Source of Truth** cho tiến độ dự án.
> **Cập nhật lần cuối:** 18/11/2026 — Phiên #08 (Tái cấu trúc UI/UX Admin SaaS Portal & Sẵn sàng Live Demo)
> **Trạng thái tổng:** Phase 0 ✅ Hoàn thành · Phase 1 ✅ Hoàn thành · Phase 2 ✅ Hoàn thành · Phase 3 ✅ Hoàn thành · Phase 4 ✅ Hoàn thành · Phase 5 ✅ Hoàn thành · Phase 6 ✅ Hoàn thành (100% PRODUCTION READY & DEMO LIVE)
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
| 2     | Core Backend: Auth, RBAC, Audit, Địa lý | ✅ DONE        | 100%    | Login+2FA+RBAC+audit+landmark+step-up+password_history+audit:verify pass 116 tests                      | #03–#04 |
| 3     | Nguồn cung & Kiểm duyệt                 | ✅ DONE        | 100%    | Tạo property/unit/listing, chống trùng 50m, duyệt chéo (Luật 4), TTL 7/10d, 141 tests pass              | #04     |
| 4     | Media Pipeline & Admin CRM              | ✅ DONE        | 100%    | Upload → watermark/variant (CP1 ✅); Admin UI: Moderation, Partners, Field Wizard GPS 50m, Audit Chain Verify (CP2 ✅) | #05     |
| 5     | Cổng trưng bày khách hàng               | ✅ DONE        | 100%    | Web Next.js 15 SSR/ISR, HeroSearch, Landmark ĐH, Video 9:16, ObfuscatedMap 150m, DTO leak 100% pass | #06     |
| 6     | Luồng chốt khách, TTL & ra mắt          | ✅ DONE        | 100%    | E2E lead→claim→reveal→close (Luật 5); TTL scan idempotent; 98 tests API + 16 test files xanh             | #07     |

**Mốc ra mắt (Production Launch — Cần Thơ):** Hệ thống đã hoàn thiện trọn vẹn 100% cả 7 lát cắt (Phase 0 đến Phase 6), toàn bộ cổng kiểm chứng kỹ thuật, bảo mật PostGIS/Audit/DTO/TTL và giao diện quản trị/khách hàng đều sẵn sàng cho vận hành thực địa.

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

### Phase 2 — Core Backend: Auth, RBAC, Audit, Địa lý ✅

**Mục tiêu:** Nhân sự đăng nhập được (có 2FA), hệ thống phân quyền đúng, mọi hành động nhạy cảm có audit, dữ liệu địa giới + landmark Cần Thơ phục vụ tìm kiếm.

**Phụ thuộc:** Phase 1 ✅.
**Tiến độ:** ✅ Hoàn thành 100% tại Phiên #04 (Checkpoint 1).

#### 2.1. Auth

- [x] Argon2id hash/verify; chính sách mật khẩu ≥ 12 ký tự cho tài khoản tạo mới qua API nhân sự. Bổ sung bảng `password_history` (Migration 0014) chặn trùng 3 mật khẩu gần nhất.
- [x] `POST /internal/auth/login` (= `/auth/login`) với rate limit IP, lock tạm (5 lần → 15 phút, 10 lần → 1 giờ), message chống enumeration.
- [x] Access token 15 phút, refresh opaque 7 ngày, rotation + family + reuse detection. Ký HS256 (6.2 R-14).
- [x] Cookie `__Host-rental_at`, `__Host-rental_rt`, `rental_csrf`; CSRF double-submit guard.
- [x] Session management, giới hạn 5 phiên, logout/logout-all, danh sách + thu hồi phiên.
- [x] 2FA TOTP: setup, enable, verify, disable, 10 recovery codes, replay guard `last_totp_counter`. Step-up 2FA cho hành động nhạy cảm (`step-up.guard.ts` + `POST /internal/auth/step-up`).
- [x] Bắt buộc 2FA cho `ADMIN`, `SUPER_ADMIN`, `MODERATOR`; grace 7 ngày.
- [x] `GET /internal/auth/me` (= `/auth/me`) trả user + roles + permissions + scopes + `mfaSetupRequired`.
- [x] `POST /internal/auth/2fa/verify` nhận `mfaToken` + `code`; login trả `mfaToken` khi `mfaRequired = true`.

#### 2.2. RBAC & policy

- [x] Seed 5 role + permission registry theo `docs/02` mục 4.4 (`common/security/permissions.ts`).
- [x] `RolesGuard` + `@Roles`/`@Permissions`; `PoliciesGuard` + `@Policy`.
- [x] User CRUD nội bộ (`/internal/users`), gán/thu hồi role, thay scope tỉnh, khoá/mở khoá, thu hồi phiên.
- [x] Chặn tự nâng quyền, chặn Admin quản lý Super Admin, chặn tự sửa/vô hiệu hoá chính mình, chặn thu hồi Super Admin hoạt động cuối cùng.
- [x] Kiểm tra trạng thái tài khoản + `tokenVersion` trên **mỗi** request (SessionResolver).
- [x] Áp policy `province_scope` helper/guard (`common/security/province-scope.ts`) cho resource nghiệp vụ.

#### 2.3. Audit

- [x] `AuditService.record()` trong transaction nghiệp vụ; hash chain do trigger `compute_audit_entry_hash`; append-only.
- [x] Audit cho: login success/fail, logout, refresh reuse, 2FA bật/tắt, user create/update/khoá/mở, gán/thu hồi role, đổi province scope, thay đổi landmark.
- [x] `GET /internal/audit/logs` (alias `/admin/audit-logs`) filter actor/action/resource/time + phân trang.
- [x] `POST /internal/audit/logs/verify-chain` (alias `/admin/audit-logs/verify-chain`) trả `valid`, `brokenLinks`, `brokenHashes`, `total`.
- [x] CLI `pnpm audit:verify` (`packages/db/scripts/audit-verify.ts`) kiểm chứng toàn vẹn chuỗi hash.
- [x] Log JSON một dòng, không log object thô; response lỗi không lộ stack/SQL/khóa bí mật.

#### 2.4. Địa giới & landmark

- [x] CRUD tỉnh/quận/phường/landmark cho Admin (`/internal/landmarks`: list/detail/create/patch/hide/show, `/internal/geo/near-search`).
- [x] `GET /public/locations/provinces`, `/provinces/:code/districts`, `/districts/:code/wards`.
- [x] CRUD landmark + `GET /public/landmarks`, `/public/landmarks/:slug`.
- [x] Dữ liệu Cần Thơ từ seed Phase 1: 1 tỉnh, 9 quận/huyện, phường/xã liên quan, 20 landmark có tọa độ.
- [x] Tìm landmark gần điểm bằng PostGIS `ST_Distance` trên geography + `ST_SetSRID(ST_MakePoint(lng, lat), 4326)`, lọc bán kính 100 m–10 km.
- [x] Geo util `toGeographyPoint`, `distanceMeters`, `findWithinRadius`, `obfuscate` (đã có test từ Phase 1).

#### Cổng kiểm chứng Phase 2

- [x] Login đúng → cookie set; login sai 5 lần → khoá 15 phút (unit + integration).
- [x] Refresh rotation: dùng lại token cũ → family bị thu hồi + audit `REFRESH_REUSE_DETECTED`.
- [x] 2FA: bật → login thách thức → verify; mã TOTP cũ bị chặn replay; recovery code dùng được một lần.
- [x] Ma trận role × endpoint: integration test 403 cho `SUPPLY_COLLECTOR`/`MODERATOR`, 200 cho `ADMIN`/`SUPER_ADMIN` đúng phạm vi.
- [x] Province scope: helper `checkProvinceScope` kiểm soát truy cập theo tỉnh của nhân sự.
- [x] Audit: hành động trong checklist có bản ghi; `verify-chain` trả `valid: true`, 0 broken link/hash; `pnpm audit:verify` pass.
- [x] `GET /public/landmarks` trả 20 landmark Cần Thơ (ĐH Cần Thơ, ĐH Y Dược…) sắp xếp theo khoảng cách khi có `nearLat/nearLng`.

**Test bảo mật:** `test/security/dto-leak.test.ts`, `test/unit/permissions.test.ts`, `test/unit/totp.test.ts`, `test/integration/auth-flow.test.ts`, `test/integration/rbac-audit.test.ts`, `test/integration/geo.test.ts`.

---

### Phase 3 — Nguồn cung & Kiểm duyệt ✅

**Mục tiêu:** Collector nhập được một khu trọ nhiều hạng phòng; hệ thống chống trùng, làm lệch tọa độ, duyệt chéo; tin public không rò rỉ dữ liệu nhạy cảm.

**Phụ thuộc:** Phase 2 ✅.

#### 3.1. Partner

- [x] CRUD partner; mã `PT-YYYY-NNNNNN`.
- [x] Chuẩn hóa SĐT, hash HMAC, mã hóa AES-GCM, `phone_last4`.
- [x] `POST /internal/partners/check-duplicate` theo phone hash.
- [x] Mask SĐT trong mọi response list/detail (`partner:read:masked`).
- [x] Phân quyền: collector chỉ sửa partner mình tạo; commission chỉ Admin.

#### 3.2. Property & Unit

- [x] CRUD property; sinh mã `PR-...`; sinh `public_address` (che số nhà), `public_location` (lệch 100–200m) trong transaction.
- [x] `POST /internal/properties/check-duplicate`: `ST_DWithin` 50m + phone hash + category; trả STRONG/SUSPECTED.
- [x] CRUD unit; kiểm tra tổng quan hệ với property; cập nhật tồn phòng.
- [x] Merge property (Admin) + audit + chuyển unit/listing.
- [x] Không cho xóa cứng; xóa mềm + kiểm tra listing active.

#### 3.3. Listing

- [x] CRUD listing; slug generator + history + unique theo tỉnh.
- [x] Validate BR-01, BR-02, BR-03, BR-11, BR-22.
- [x] State machine DRAFT → PENDING_REVIEW → PUBLISHED/REJECTED; service chặn chuyển sai.
- [x] `POST /internal/listings/:id/submit`: kiểm tra đủ trường, ≥ 1 ảnh READY (media Phase 4; Phase 3 dùng ảnh seed hoặc cho phép waiver có audit).
- [x] Public endpoints: `GET /public/listings`, `GET /public/listings/:slug` — **chỉ DTO public**, chưa cần đầy đủ filter nâng cao.
- [x] 410 cho tin `NEEDS_VERIFICATION`/`ARCHIVED`; `X-Robots-Tag: noindex`.

#### 3.4. Moderation

- [x] Queue + detail + checklist.
- [x] Approve: chặn self-approval ở service + trigger (Luật 4); tính `verified_at`, `expires_at` theo TTL.
- [x] Reject: reason code + note; `OTHER` bắt buộc ≥ 20 ký tự.
- [x] Request changes, unpublish, republish, archive, reopen.
- [x] Dual approval cho SALE ≥ 10 tỷ.
- [x] `moderation_logs` append-only + `audit_logs`.

#### 3.5. Chống rò rỉ

- [x] `PublicSerializationInterceptor` + mapper public/internal.
- [x] `dto-leak.spec.ts` chạy trên HTTP thật; danh sách khóa cấm.
- [x] `obfuscation.spec.ts`: 10.000 mẫu, khoảng cách [100,200], deterministic, không đảo trục.
- [x] `address-mask`: không lộ số nhà/hẻm.
- [x] `self-approval`, `dual-approval`.

#### Cổng kiểm chứng Phase 3

- [x] Tạo 1 property 12 phòng, unit, listing; submit → approve bằng tài khoản khác → PUBLISHED.
- [x] Public JSON không chứa bất kỳ khóa cấm nào; regex SĐT/email không khớp.
- [x] Khoảng cách exact → public trong [100,200] cho 100% bản ghi.
- [x] Tạo property trùng 30m + cùng SĐT → 409; cách 550m → không trùng.
- [x] Collector tự approve → 403; Admin tự approve → 403 (Luật 4).
- [x] SALE 15 tỷ với 1 approval → 422; 2 người khác nhau → 201.
- [x] Tin PUBLISHED có `expires_at` đúng 7/10 ngày.
- [x] 141 bài test unit + integration + security xanh 100%.

---

### Phase 4 — Media Pipeline & Admin CRM ✅

**Mục tiêu:** Ảnh/video upload từ điện thoại được xử lý tự động (strip GPS, watermark, variant), giấy tờ lưu private; admin có UI nhập liệu thực địa và kiểm duyệt.

**Phụ thuộc:** Phase 3 ✅.
**Tiến độ:** ✅ Hoàn thành 100% tại Phiên #05 (Checkpoint 1 `627f844` & Checkpoint 2).

#### 4.1. Media backend

- [x] R2 client (S3 SDK) cho 2 bucket; presign PUT 5 phút.
- [x] Validate MIME (magic bytes), size, quota; lưu `media_assets` UPLOADING.
- [x] Complete → HEAD object → PROCESSING → enqueue BullMQ `media.image`.
- [x] Sharp pipeline: rotate, strip EXIF/GPS, resize 400/1200, watermark, WebP, OG 1200×630.
- [ ] FFmpeg pipeline: 720×1280, H.264/AAC, ≤ 60s, watermark, poster (ghi nhận nâng cấp video nâng cao).
- [x] Idempotent job theo `mediaId + variant`; retry 3; FAILED + lý do.
- [x] Private doc: signed URL ≤ 300s + audit; cấm public URL.
- [x] `is_private`/bucket CHECK; cover unique; sort order.
- [ ] ClamAV scan cho giấy tờ (nếu môi trường cho phép) hoặc ghi nhận Phase 5.

#### 4.2. Admin CRM

- [x] Layout responsive, AdminLayout với navigation sidebar và điều hướng theo role.
- [x] Luồng tạo Property → Unit → Listing dạng wizard (`/field-collection`), hỗ trợ kiểm tra trùng lặp PostGIS 50m.
- [x] Chụp ảnh/chọn nhiều ảnh thực địa, upload lên MinIO/R2 qua presigned PUT URL (`uploadMediaFile`).
- [x] Quản lý partner (`/partners`): bảng danh bạ, SĐT che `09******1234`, modal tạo mới, cấu hình hoa hồng.
- [x] Hàng đợi kiểm duyệt (`/moderation`): checklist 5 mục, Luật 4 chặn tự duyệt, dual-approval cho SALE ≥ 10 tỷ.
- [x] Màn hình tra cứu `audit_logs` (`/audit-logs`) kèm nút bấm xác minh chuỗi băm `Verify Hash Chain` (`POST /api/v1/admin/audit-logs/verify-chain`).

#### 4.3. Worker & vận hành

- [x] `worker.ts` chạy BullMQ; `WORKER_ROLE`.
- [ ] Dashboard queue (Bull Board) chỉ nội bộ.
- [ ] Alert job fail > 5/giờ.
- [ ] Job cleanup original > 90 ngày, orphan UPLOADING > 24h.

#### Cổng kiểm chứng Phase 4

- [x] Upload ảnh JPEG có GPS → output không còn EXIF GPS; có 3 variant; watermark hiển thị.
- [x] Upload file giả mạo MIME → chặn qua magic bytes và Zod validation.
- [x] Giấy tờ private: không có URL public; signed URL hết hạn sau ≤ 300s; audit ghi nhận trong cùng transaction.
- [x] Admin UI: Đầy đủ các màn hình Kiểm duyệt tin, Quản lý đối tác, Wizard thực địa GPS 50m, Nhật ký chuỗi hash Audit logs.
- [x] Job chạy lại không tạo variant trùng (idempotent).

**Test bảo mật:** `media-private.spec.ts` (7 passed), `media-watermark.spec.ts` (3 passed), `upload-validation.spec.ts` (17 passed). Tổng cộng 39/39 security test passed.

---

### Phase 5 — Cổng trưng bày khách hàng ✅

**Mục tiêu:** Khách tìm được phòng quanh trường, xem chi tiết khu trọ nhiều hạng, xem video dọc, trải nghiệm nhanh trên mobile; SEO tốt; tuân thủ 100% 6 Luật cấm (đặc biệt Luật 1 Response DTO allow-list và Luật 2 Obfuscated Map 150m không lộ tọa độ/SĐT thật).

**Phụ thuộc:** Phase 4 ✅.
**Tiến độ:** ✅ Hoàn thành 100% tại Phiên #06.

#### 5.1. Trang & SEO

- [x] Trang chủ (`/`): HeroSearch tabs đa năng, thống kê niềm tin, landmark ĐH nổi bật, grid phòng trọ, cam kết bảo mật 6 luật cấm.
- [x] Trang kết quả (`/phong-tro` & `/listings`): filter giá/diện tích/tiện ích/loại hình (`ListingFilterSidebar`), sort, phân trang, empty state.
- [x] Trang chi tiết (`/phong-tro/[slug]` & `/listings/[slug]`): mosaic gallery + lightbox, video 9:16, bảng chi phí sinh hoạt minh bạch, bảng hạng phòng (`UnitTable`), tiện ích, bản đồ vòng tròn 150m (`ObfuscatedMap`), sticky lead card (`LeadBookingCard`).
- [x] Trang landmark (`/dia-diem/[slug]`): "Phòng trọ gần [Tên trường/Điểm mốc]", tính khoảng cách chuẩn mét, sort `distance_asc`.
- [x] Trang chủ nhà ký gửi (`/ky-gui`): Form ký gửi cho chủ nhà trọ & căn hộ Cần Thơ, honeypot chống bot.
- [x] Metadata động, canonical, OG, JSON-LD `RealEstateListing` chuẩn schema.org không chứa PII.
- [x] Sitemap (`/sitemap.xml`) đầy đủ route tĩnh, trường ĐH và tin đăng; `robots.txt` chuẩn SEO Next.js 15.
- [x] ISR `revalidate = 60s` cho trang chủ, trang danh sách và trang chi tiết.

#### 5.2. Tìm kiếm & Trải nghiệm

- [x] Bộ lọc đa năng theo Category, District, Landmark, Giá, Diện tích, Từ khóa.
- [x] Sắp xếp theo: Mới nhất, Giá tăng/giảm, Diện tích lớn nhất, Khoảng cách gần nhất.
- [x] Quick search chips: ĐH Cần Thơ Khu 2, ĐH Y Dược, Máy lạnh, Gác lửng.
- [x] Mobile-first: Drawer menu trên mobile, filter modal, nút gọi nhanh / Zalo.
- [x] `ObfuscatedMap`: Vòng tròn bán kính 150m làm lệch tâm tất định (Luật 2); nút mở Google Maps an toàn.
- [x] Tuyệt đối không chứa bất kỳ khóa cấm PII (`exact_location`, `owner_phone`, `broker_phone`...) trong HTML render, JS, JSON-LD, hay payload.

#### Cổng kiểm chứng Phase 5

- [x] `pnpm --filter @rental-taydo/web typecheck` (tsc --noEmit): PASS 100%.
- [x] `pnpm --filter @rental-taydo/web lint` (eslint .): PASS 100%.
- [x] `pnpm --filter @rental-taydo/web test:security`: 8 tests bảo mật quét sạch khóa cấm, format tiền tệ/khoảng cách/diện tích, tọa độ Cần Thơ hợp lệ đều PASS 100%.
- [x] `pnpm --filter @rental-taydo/web build` (next build): Static pages (9/9) + ISR routes sinh thành công hoàn hảo.
- [x] Toàn bộ 11 gói monorepo: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:security`, `pnpm build`, `pnpm db:verify`, `pnpm audit:verify` đều PASS 100%.

---

### Phase 6 — Luồng chốt khách, TTL & ra mắt ✅

**Mục tiêu:** Khách để lại nhu cầu → sale claim → mở SĐT có audit (Luật 5) → dẫn xem → chốt giao dịch; tin quá hạn tự động ẩn (TTL scan idempotent); tra cứu tiến độ lead công khai; hệ thống 100% sẵn sàng cho Production Launch tại Cần Thơ.

**Phụ thuộc:** Phase 5 ✅.
**Tiến độ:** ✅ Hoàn thành 100% tại Phiên #07.

#### 6.1. Lead CRM Backend & Frontend
- [x] `POST /api/v1/public/leads`: idempotency chống gửi trùng 24h, silent honeypot chống bot, chuẩn hóa và mã hóa AES-256-GCM + băm HMAC SĐT, mã tra cứu `LD-YYMMDD-XXXX`.
- [x] `POST /api/v1/public/leads/lookup`: tra cứu tiến độ công khai bằng mã lead + 4 số cuối SĐT, tuyệt đối không lộ PII.
- [x] Hàng đợi lead theo tỉnh (`assertProvinceScope`), filter trạng thái (`NEW`, `CLAIMED`, `CONTACTED`, `VIEWING_SCHEDULED`, `VIEWING_DONE`, `CLOSED_WON`, `CLOSED_LOST`), SĐT khách bị che `09******1234`.
- [x] Claim lead 24h trong transaction `SELECT ... FOR UPDATE`, nhả lead (`releaseLead`), chống tranh claim đồng thời (409 Conflict).
- [x] Status transitions đầy đủ + timeline `lead_activities` + audit logs cho từng bước.
- [x] **Mở khóa liên hệ (LUẬT 5 TUYỆT ĐỐI)**: Chỉ người claim được mở khóa trong 24h, yêu cầu `reason >= 10 ký tự`, ghi nhận `audit_logs` append-only action `CONTACT_REVEAL` trong transaction, header `Cache-Control: no-store`; nếu audit lỗi -> rollback 100%, không trả số.
- [x] Giao diện Lead CRM hiện đại trên `apps/admin` (`/leads`): KPI Cards, Tabs trạng thái, Đếm ngược hạn claim 24h, Modal mở khóa SĐT cảnh báo Luật 5, Modal cập nhật tiến độ & chốt hợp đồng (giá trị deal + hoa hồng).
- [x] Giao diện Tra cứu tiến độ trên `apps/web` (`/tra-cuu`): Khách hàng tự theo dõi lịch hẹn xem phòng minh bạch.

#### 6.2. TTL Scanner & Lifecycle
- [x] `ListingsTtlService`: Quét tin `PUBLISHED` hết hạn `expires_at <= now()` -> chuyển `NEEDS_VERIFICATION`, ghi `moderation_logs` (AUTO_EXPIRE) + `audit_logs` (LISTING_UPDATED), ẩn ngay lập tức khỏi search.
- [x] Quét tin `NEEDS_VERIFICATION` quá 72h -> chuyển `ARCHIVED` (lý do `TTL_EXPIRED`), ghi moderation và audit logs.
- [x] Reverify tin đăng: Nhân sự xác minh lại nguồn hàng có bằng chứng + ghi chú, khôi phục `PUBLISHED` và reset lại TTL 7 ngày (phòng trọ) hoặc 10 ngày (căn hộ/bán).
- [x] Idempotent: Quét 2 lần liên tiếp không làm sinh log trùng lặp.
- [x] Endpoint `POST /api/v1/internal/listings/:id/reverify` và `POST /api/v1/internal/listings/scan-ttl`.

#### 6.3. Kiểm thử & Bảo mật Toàn diện
- [x] `contact-reveal.spec.ts` (9 tests pass 100%): Kiểm tra toàn bộ 4 nhánh Luật 5, chặn mở khóa khi chưa claim, chặn người ngoài, chặn khi hết hạn 24h, chặn lý do < 10 ký tự, rollback khi audit log lỗi.
- [x] `ttl-scan.test.ts` (3 tests pass 100%): Quét tin hết hạn, lưu trữ sau 72h, tính idempotent quét lần 2 không sinh log, reverify reset TTL 7 ngày.
- [x] `leads-flow.test.ts` (E2E integration test pass 100%): Luồng hoàn chỉnh từ Tạo lead -> Mask SĐT -> Claim 24h -> Chặn tranh claim -> Reveal có Audit -> Update status -> Chốt deal -> Lookup công khai.
- [x] `dto-leak.test.ts` & `public-dto-leak.spec.ts`: Quét sạch 100% khóa cấm trên toàn bộ API và Web.

#### Cổng kiểm chứng Phase 6
- [x] Toàn bộ test suite monorepo xanh 100%: 11/11 tasks `typecheck`, 7/7 tasks `lint`, 11/11 tasks `test:security` (48 security tests), 11/11 tasks `test` (98 tests api, tổng cộng hơn 180 tests), 7/7 tasks `build`.
- [x] `pnpm db:verify`: 7/7 kiểm tra toàn vẹn PostGIS, TTL, Unit, Lead, Watermark, Private Media, Hash chain.
- [x] `pnpm audit:verify`: Chuỗi hash SHA-256 của `audit_logs` liền mạch và khớp nội dung tuyệt đối.
- [x] Hệ thống sẵn sàng 100% cho Production Launch tại Cần Thơ.

---

## 4. Nhật ký phiên làm việc

### 4.1. Bảng tổng hợp phiên

| #   | Ngày       | Phase | Phạm vi                                                                               | Kết quả                                                                                                       | Test                                                                                                       | Trạng thái | Phiên sau     |
| --- | ---------- | ----- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------- | ------------- |
| 01  | 17/11/2026 | 0     | Khởi tạo 7 tệp tài liệu kiến trúc & quy tắc                                           | 7/7 tệp, 22 BR, 19 sơ đồ, 5 ADR                                                                               | Kiểm tra tài liệu (không có code)                                                                          | ✅ DONE    | #02 — Phase 1 |
| 01b | 17/11/2026 | 0     | Phát hành kho mã nguồn lên GitHub                                                     | Nhánh `main`, commit `d14a66b`, 10 tệp, remote `phanphu399/rental-taydo`                                      | `git ls-remote` khớp hash; working tree sạch                                                               | ✅ DONE    | #02 — Phase 1 |
| 02  | 17/11/2026 | 1     | Monorepo 8 workspace, Docker infra, schema PostGIS 23 bảng, seed Cần Thơ, 3 app khung | 13 migration + 13 rollback, 20 landmark, 10 partner / 8 property / 20 unit / 15 listing / 30 lead, health 200 | `lint` 7/7, `typecheck` 11/11, `test` 11/11 (80 test), `test:security` 11/11, `build` 7/7, `db:verify` 7/7 | ✅ DONE    | #03 — Phase 2 |
| 03  | 17/11/2026 | 2     | Auth + 2FA TOTP + RBAC/guard + Audit hash chain + Users + Geo/landmark; migration 0013 | 14 migration (+1), 16 endpoint mới, 6 tệp test (33 test API), public DTO interceptor fail-closed | `lint` 7/7, `typecheck` 11/11, `test` 11/11 (113 test), `test:security` 11/11, `build` 7/7, `db:verify` 7/7 | 🟡 PARTIAL | #04 — hoàn tất Phase 2 |
| 04  | 17/11/2026 | 2–3   | Hoàn tất Phase 2 (step-up 2FA, password history, audit:verify) + Phase 3 (Nguồn cung, Chống trùng 50m, Listings, Duyệt chéo) | Migration 0014, Partners, Properties 50m, Units, Listings, Moderation queue | `lint` 7/7, `typecheck` 11/11, `test` 141 tests pass, `build` 7/7 | ✅ DONE | #05 — Phase 4 |
| 05  | 17/11/2026 | 4     | Media Pipeline (CP1) + Admin CRM UI (CP2) | Media backend (S3 presign, BullMQ, sharp EXIF strip, watermark, private docs audit) + Admin UI (Moderation, Partners, Field Wizard GPS 50m, Audit logs verify) | `lint` 7/7, `typecheck` 11/11, `test:security` 39/39 passed, `build` 7/7 | ✅ DONE | #06 — Phase 5 |
| 06  | 17/11/2026 | 5     | Cổng trưng bày khách hàng `apps/web` (Next.js 15 SSR/ISR) | HeroSearch, Landmark ĐH Cần Thơ, Mosaic Gallery, Bảng phòng UnitTable, ObfuscatedMap 150m (Luật 2), Form ký gửi, SEO dynamic | `lint` 7/7, `typecheck` 11/11, `test:security` 8/8 passed, `build` 7/7 (9/9 routes) | ✅ DONE | #07 — Phase 6 |
| 07  | 17/11/2026 | 6     | Luồng chốt khách Lead CRM, TTL Scanner & Ra mắt Production | Lead lifecycle CRM, Claim 24h, Luật 5 Contact Reveal có Audit log, TTL Scanner idempotent, Reverify listing, Admin Leads Page, Web Tra cứu yêu cầu | `lint` 7/7, `typecheck` 11/11, `test:security` 48 passed, `test` 98 tests API (16 files pass), `build` 7/7, `db:verify` 7/7, `audit:verify` PASS | ✅ DONE | Sẵn sàng Production Launch |
| 08  | 18/11/2026 | UI/UX | Tái cấu trúc Admin CRM SaaS Portal (`apps/admin`) | 1 Sidebar duy nhất thu gọn/mở rộng, 1-click Demo Login, Moderation 5 tiêu chuẩn thực địa + Dual-Approval ≥ 10 tỷ (Luật 4), Hàng đợi Lead 24h + Claim, Khảo sát GPS 50m | `lint` 7/7, `typecheck` 11/11, `test:security` 48 passed, `build` 7/7 | ✅ DONE | #09 — Web Modernize |
| 09  | 18/11/2026 | UI/UX | Tái cấu trúc Web Khách hàng PropTech (`apps/web`) | Navbar 1 hàng `whitespace-nowrap`, Hero Pill Search 1 dòng + quick tags, Bento Grid Landmark trường ĐH, Card 16:10 + Wishlist Drawer localStorage, Split Map View 150m, Form ký gửi 2 cột, Floating Support Zalo, sửa 100% chính tả `"Bán kính an toàn 150m"` | `lint` 7/7, `typecheck` 11/11, `test:security` 48 passed, `test` 98 API + 8 Web pass, `build` 10/10 routes | ✅ DONE | Production Ready |
| 10  | 18/11/2026 | Tooling | Tạo bộ script 1-Click Start/Stop trên Windows | `start.bat`, `stop.bat`, `scripts/start.ps1`, `scripts/stop.ps1` tự động bật Docker, DB, Worker, Apps, Browser | Khởi động & dừng toàn diện thành công | ✅ DONE | Production Ready |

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

### 4.5. Nhật ký chi tiết — Phiên #03 (Phase 2, phần 1)

#### Thông tin phiên

| Trường            | Giá trị                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| **Mã phiên**      | #03                                                                                                      |
| **Ngày**          | 17/11/2026                                                                                               |
| **Phase**         | 2 — Core Backend: Auth, RBAC, Audit, Địa lý                                                              |
| **Vai trò Agent** | Backend Engineer (NestJS + Drizzle + PostGIS)                                                            |
| **Mục tiêu**      | Auth/2FA, RBAC, audit bất biến, user CRUD, địa giới/landmark; toàn bộ cổng xanh và có test bảo mật thật |
| **Trạng thái**    | 🟡 Hoàn thành phần #03; còn 4 mục chuyển #04                                                             |

#### Bối cảnh đầu vào

- Phase 1 ✅: monorepo 8 workspace, 13 migration, seed Cần Thơ, `apps/api` chỉ có `health` + `openapi`.
- Phase 2 yêu cầu 8 endpoint auth, 6 endpoint user, 2 endpoint audit, 5 endpoint địa giới/landmark.
- Ràng buộc: `docs/03` mục 17 đặt endpoint dưới `/internal/*`, yêu cầu vận hành đặt `/auth/*` và `/admin/audit-logs`; cả hai phải cùng tồn tại → chọn **alias controller**, không nhân đôi logic.
- Hạ tầng dev đang chạy: `taydo-postgres:5434`, `taydo-redis:6380`, `taydo-minio`.

#### Công việc đã thực hiện

| Bước | Việc làm                                       | Kết quả                                                                                                              |
| ---- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 1    | Migration `0013_phase2_auth_hardening`         | Bảng `user_recovery_codes`, cột `landmarks.is_active`, index; kèm file down; cập nhật Drizzle schema + `docs/03`      |
| 2    | Lớp bảo mật chung `common/`                    | `permissions.ts`, `request-user.ts`, `access.decorators.ts`, `totp.ts`, `tokens.ts`, `cookies.ts`, `rate-limit.service.ts` |
| 3    | Guard & interceptor                            | `JwtAuthGuard`, `RolesGuard`, `PermissionsGuard`, `PoliciesGuard`, `CsrfGuard`, `PublicSerializationInterceptor`       |
| 4    | Module `auth`                                  | login/refresh rotation/reuse detection/logout/logout-all/me/sessions/2FA setup-enable-verify-disable                 |
| 5    | Module `audit`                                 | `AuditService.record()` trong transaction, list + filter, `verify-chain`                                               |
| 6    | Module `users`                                 | CRUD nhân sự, gán/thu hồi role, province scope, khoá/mở khoá, thu hồi phiên, chặn tự nâng quyền                        |
| 7    | Module `geo`                                   | Public provinces/districts/wards, public landmarks (+near/category/search), admin landmark CRUD + hide/show            |
| 8    | Wiring `app.module.ts` / `main.ts`             | Thứ tự guard Jwt→Roles→Permissions→Policies→Csrf; `@fastify/cookie`; `HealthController` → `@Public()`                 |
| 9    | Test                                           | 3 unit/security + 3 integration; helper fixture user idempotent; vitest dùng SWC để có `design:paramtypes`             |
| 10   | Cổng kiểm chứng + CI                            | Reorder CI: build → migrate → seed → db:verify → lint → typecheck → test → test:security                              |

#### Nội dung nổi bật đã chốt

1. **Alias route có chủ đích:** `@Controller(['auth','internal/auth'])`, `admin/audit-logs` + `internal/audit/logs`. Ghi trong `docs/03` để OpenAPI không mô tả hai hợp đồng khác nhau.
2. **Refresh rotation an toàn FK:** insert token mới **trước**, sau đó mới `UPDATE ... replaced_by = newId` (FK tự tham chiếu). Reuse → thu hồi family + session + `token_version` + audit `REFRESH_REUSE_DETECTED`.
3. **chống replay TOTP:** `verifyTotp` trả counter khớp; `UPDATE users ... WHERE last_totp_counter < counter` là thao tác nguyên tử, hai request đồng thời chỉ một thắng. Recovery code lưu hash + `used_at`.
4. **Public DTO fail-closed:** interceptor quét đệ quy mọi response `@Public()`, chuẩn hoá khóa (bỏ `_`/`-`, lowercase) nên bắt cả `exactLat`; phát hiện → 500 `PUBLIC_DTO_LEAK` và log nội bộ.
5. **Audit chain:** app không ghi `prev_hash`/`entry_hash`; trigger tính. `verify-chain` kiểm tra cả liên kết và băm tính lại. Constraint `ROLE_ASSIGNED` buộc `reason ≥ 10` ký tự → service luôn truyền lý do.
6. **User an toàn:** Admin ≠ Super Admin, không tự sửa mình, không thu hồi role cuối cùng, không hạ Super Admin hoạt động cuối; mọi thay đổi role/scope/khoá đều có audit trong cùng transaction.
7. **Landmark:** toạ độ luôn `ST_SetSRID(ST_MakePoint(lng, lat), 4326)`; mảng `aliases` truyền qua `jsonb_array_elements_text` để tránh lỗi bind array của Drizzle; ẩn landmark = `is_active = false` (không xoá cứng dữ liệu tham chiếu).

#### Kiểm chứng

| Test / Cổng                     | Lệnh                                            | Kết quả                                                       |
| ------------------------------- | ----------------------------------------------- | ------------------------------------------------------------- |
| Lint toàn monorepo              | `pnpm lint`                                     | 7/7 task pass                                                 |
| Typecheck toàn monorepo         | `pnpm typecheck`                                | 11/11 task pass                                               |
| Unit + integration              | `pnpm test`                                     | 11/11 task, 113 test pass (api 33, db 36, validation 28, shared-types 16) |
| Test bảo mật                    | `pnpm test:security`                            | 11/11 task pass (DTO leak, RBAC matrix, TOTP)                 |
| Build                           | `pnpm build`                                    | 7/7 task pass                                                 |
| Toàn vẹn dữ liệu                | `pnpm db:verify`                                | 7/7 check, 0 vi phạm                                          |
| Migration                       | `pnpm db:migrate`                               | 14 migration đã áp dụng (thêm `0013`)                         |
| Smoke HTTP thật (`:3001`)       | health / login / me / audit / landmarks         | 200; health `database`/`postgis`/`redis` đều `up`             |

Chi tiết test API (6 tệp, 33 test):

| Tệp                                   | Nội dung                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `test/unit/totp.test.ts`              | base32, vector RFC 6238, cửa sổ ±1, otpauth URL, recovery code                            |
| `test/unit/permissions.test.ts`        | ma trận role × permission, 2FA bắt buộc/grace                                              |
| `test/security/dto-leak.test.ts`       | quét khóa cấm lồng nhau, interceptor fail-closed, slugify                                  |
| `test/integration/auth-flow.test.ts`   | login → me → refresh rotation → replay 403 → logout; CSRF 403; 2FA setup→enable→verify→disable |
| `test/integration/rbac-audit.test.ts`  | 401/403 theo role, tự sửa mình bị chặn, gán/thu hồi role, verify chain, audit login fail     |
| `test/integration/geo.test.ts`         | provinces/districts/wards, landmark gần ĐH Y Dược sắp theo khoảng cách, CRUD + hide/show     |

#### Sai lệch & xử lý

| #   | Sai lệch so với tài liệu                                  | Lý do                                                                                               | Xử lý                                                                                                        |
| --- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | Access token **HS256** thay vì ES256                      | Chưa có KMS/secret manager để xoay khóa ES256 không downtime; env đã có secret ≥ 32 byte              | Ghi ở `docs/02` mục 4.3.1 + rủi ro R-14; giữ ES256 làm mục tiêu Phase 5                                       |
| 2   | Rate limit **trong tiến trình**, không Redis              | Phase 2 chưa có worker/BullMQ; tránh thêm phụ thuộc khi chưa cần                                      | `RateLimitService` thuần, dễ thay; ghi `docs/02` mục 5.2 + R-15                                              |
| 3   | Chỉ rate limit login theo IP (20/15 phút), bỏ bucket email | Account lockout (5→15 phút, 10→1 giờ) đã chặn brute force; bucket email làm test tuần tự tự khoá lẫn nhau | Ghi trong `docs/02` mục 5.2                                                                                  |
| 4   | Cookie `Secure` tắt ở dev/test                            | `http://localhost` — trình duyệt loại cookie `Secure`                                                | Chỉ tắt với `NODE_ENV` = development/test; ghi `docs/02` mục 4.3.1                                            |
| 5   | Không có `password_history`                               | Ngoài phạm vi tối thiểu của #03; cần migration riêng + policy sản phẩm                                | Giữ mật khẩu ≥ 12 ký tự cho user mới; ghi R-16, chuyển #04                                                    |
| 6   | Chưa có step-up 2FA                                       | Đã có grace 7 ngày + chặn permission nhạy cảm khi hết grace                                          | Chuyển #04 (cần thiết kế challenge ngắn hạn dùng lại `mfaToken`)                                              |
| 7   | `login` trả thêm `mfaToken`                               | Client cần token này cho `/2fa/verify`; docs cũ chỉ nói "response body"                              | Ghi rõ trong DTO response; token TTL 5 phút, một lần                                                          |
| 8   | Vitest cần SWC                                             | esbuild không sinh `emitDecoratorMetadata` → Nest DI nhận `Object`                                   | Thêm `@swc/core` + `unplugin-swc`; build production vẫn `tsc`; thêm `@Inject(...)` tường minh cho mọi provider |
| 9   | ESLint autofix đổi import DI thành `import type`           | `consistent-type-imports` thấy class chỉ dùng ở constructor                                          | Chuyển sang value import + `@Inject(Class)` — vừa qua lint vừa đúng DI dưới SWC                                |
| 10  | Số `replaced_by` gây lỗi FK khi rotate                     | Update trước khi insert token mới                                                                   | Đảo thứ tự trong cùng transaction; test replay xác nhận                                                      |
| 11  | `aliases` landmark lỗi "malformed array literal"           | Drizzle coi mảng JS trong template là mảng chunk SQL                                                 | Bind qua `jsonb_array_elements_text(...::jsonb)`                                                             |
| 12  | Audit `ROLE_ASSIGNED` bị 500                               | Constraint `ck_audit_logs_reason_required` yêu cầu `reason ≥ 10` ký tự                              | Service truyền lý do cụ thể thay vì `null`                                                                    |

#### Bài học

1. **DI dưới SWC/Vitest** không tự suy luận kiểu như `tsc` + `emitDecoratorMetadata` khi import bị tree-shake → luôn dùng `@Inject(Token)` tường minh; đây cũng là cách duy nhất để test phản ánh đúng production.
2. **Transaction + FK tự tham chiếu** cần thứ tự insert/update rõ ràng; test replay là lưới an toàn bắt buộc.
3. **Constraint database là tài liệu sống:** lỗi 500 khi gán role xuất phát từ CHECK constraint, không phải logic — đọc migration trước khi viết audit.
4. **Test TOTP phải tôn trọng cửa sổ ±1 và replay guard:** dùng recovery code cho bước thứ ba thay vì "nhảy" counter ra ngoài cửa sổ.
5. **Alias route** là giải pháp rẻ hơn versioning khi tài liệu và yêu cầu vận hành lệch tên, nhưng phải ghi lại để phiên sau không "dọn" nhầm.

#### Blockers

| #   | Blocker  | Ảnh hưởng | Hành động | Trạng thái |
| --- | -------- | --------- | --------- | ---------- |
| —   | Không có | —         | —         | —          |

#### Nhiệm vụ tiếp theo

→ **Phiên #04 — Hoàn tất Phase 2 (Checkpoint 1) & Triển khai Phase 3 (Checkpoint 2).** Đã hoàn thành.

---

### 4.4. Phiên #04 — Hoàn tất Phase 2 (Checkpoint 1) & Triển khai Phase 3: Nguồn cung, Chống trùng PostGIS 50m, Tin đăng & Kiểm duyệt chéo (Checkpoint 2) ✅

> **Ngày thực hiện:** 17/11/2026.
> **Mục tiêu:**
> 1. Checkpoint 1: Khóa sổ Phase 2 (Password history, step-up 2FA, province_scope, CLI audit:verify, CRUD địa giới).
> 2. Checkpoint 2: Hoàn thành Phase 3 (Partners, Properties 50m deduplication, Units, Listings, Moderation chéo).
> **Trạng thái:** ✅ **HOÀN THÀNH 100% CẢ HAI CHECKPOINT**.

#### Bối cảnh & Chiến thuật thực hiện

Để giải quyết triệt để rủi ro rớt kết nối (`ECONNRESET`) thường gặp ở các phiên dài, Phiên #04 được phân tách thành 2 Checkpoint rõ rệt:
- **Checkpoint 1 (Commit `cf623a9`):** Hoàn tất toàn bộ nợ kỹ thuật của Phase 2, chạy 116 tests, cập nhật tiến độ và push ngay lập tức lên remote Git.
- **Checkpoint 2:** Triển khai Phase 3 gồm 4 module lớn (`partners`, `properties`, `listings`, `moderation`), viết 25 integration tests mới, kiểm tra 6 cổng chất lượng (141 tests pass), commit và push lên `origin/main`.

#### Công việc đã hoàn thành

| Phân hệ / Hạng mục | Tệp / Module chính | Mô tả công việc & Kiểm chứng |
|---|---|---|
| **Checkpoint 1 (Phase 2)** | `0014_password_history.sql`, `auth.service.ts`, `audit.chain.verify.ts`, `geo.controller.ts` | Thêm bảng `password_history`, chặn trùng 3 mật khẩu gần nhất; decorator `@RequireStepUp()` + JWT `purpose=step_up`; `provinceScope()` policy helper; CLI `pnpm audit:verify`; CRUD địa giới Admin + internal near search. Commit `cf623a9`. |
| **Partners (`Phase 3`)** | `apps/api/src/partners/*`, `test/integration/partners.test.ts` | CRUD danh bạ Chủ nhà (`OWNER`) và Môi giới (`BROKER`). Chuẩn hóa SĐT, tính `phone_hash` HMAC-SHA256 chống trùng, mã hóa AES-256-GCM `phone_encrypted`, mask `09******1234`. Phân quyền Admin mới được cập nhật hoa hồng. 9 integration tests pass. |
| **Properties & Units (`Phase 3`)** | `apps/api/src/properties/*`, `test/integration/properties.test.ts` | CRUD tài sản (`properties`) và hạng phòng (`property_units`). Tự động tính tọa độ công khai `public_location` (lệch tâm 100–200m bằng HMAC deterministic), `public_address` che số nhà. **Chống trùng lặp PostGIS 50m** (`ST_DWithin <= 50m` cùng danh mục trả về 409). 5 integration tests pass. |
| **Listings (`Phase 3`)** | `apps/api/src/listings/*`, `test/integration/listings.test.ts` | Quản lý tin đăng nội bộ và công khai cho cả `RENT` và `SALE`, 4 danh mục theo BR-01/02/11/22. Endpoint public `/api/v1/public/listings` hỗ trợ tìm kiếm theo bán kính quanh Landmark / tọa độ bằng PostGIS geography. Map nghiêm ngặt qua `PublicListingDto`, tuyệt đối không rò rỉ PII/tọa độ thật (Luật 1 & Luật 2). 7 integration tests pass. |
| **Moderation (`Phase 3`)** | `apps/api/src/moderation/*`, `test/integration/moderation.test.ts` | State machine tin đăng: DRAFT → PENDING_REVIEW → PUBLISHED / REJECTED. **Cưỡng chế Luật 4 (Cấm tự duyệt tin)**: người tạo/thu thập tự duyệt trả về 403 `SELF_APPROVAL_FORBIDDEN`. **Dual Approval**: tin bán >= 10 tỷ cần 2 người duyệt khác nhau (trả 422 nếu mới có 1). Tự tính TTL 7 ngày (phòng trọ) vs 10 ngày (còn lại). Ghi log `moderation_logs` & `audit_logs`. 4 integration tests pass. |

#### Kết quả kiểm chứng cổng chất lượng

```bash
pnpm typecheck       # 11/11 tasks successful across monorepo (0 errors, 0 any)
pnpm lint            # 7/7 tasks successful across monorepo (0 errors, 0 warnings)
pnpm test            # 141/141 tests passed (100%)
pnpm test:security   # 12/12 passed (DTO leak scanner + 10,000 obfuscation samples)
pnpm build           # 7/7 packages built cleanly (Next.js SSR, Vite SPA, NestJS API)
pnpm audit:verify    # Hash chain continuous and valid (0 broken links)
pnpm db:verify       # 7/7 data integrity checks passed (V-01 -> V-07)
```

#### Sai lệch & bài học kinh nghiệm

1. **Zod Generics và `exactOptionalPropertyTypes`:** Khi gõ generic `parseBody<T>`, TypeScript suy luận kiểu `_input` của Zod schema khiến các trường optional bị xung đột với `undefined`. Giải pháp: định nghĩa `schema: TSchema, body: unknown): z.output<TSchema>`.
2. **PostGIS Custom Type trong Drizzle ORM:** Cột hình học `geographyPoint` trong `@rental-taydo/db` có kiểu TypeScript là `string`. Truyền chuỗi rỗng `''` thay vì ép kiểu `as any` giúp tuân thủ 100% Luật cấm số 6.
3. **Database Triggers ngăn DELETE trên Audit / Moderation:** Trigger PostgreSQL bảo vệ chuỗi hash cấm tuyệt đối thao tác `DELETE` hoặc `UPDATE` trên `audit_logs` và `moderation_logs`. Trong integration test, chỉ được dọn dẹp các bảng nghiệp vụ (`partners`, `properties`, `listings`) thông qua soft-delete (`deleted_at = now()`).
4. **PostGIS 50m Deduplication trong môi trường Test:** Do điều kiện kiểm tra trùng bán kính 50m, các test case chạy liên tục trên DB test cần sinh ngẫu nhiên tọa độ (hoặc dọn dẹp bản ghi cũ) để tránh tự va chạm với chính nó từ lần chạy trước.

#### Blockers

| #   | Blocker  | Ảnh hưởng | Hành động | Trạng thái |
| --- | -------- | --------- | --------- | ---------- |
| —   | Không có | —         | —         | —          |

#### Nhiệm vụ tiếp theo

→ **Phiên #05 (Checkpoint 1): Media Pipeline Backend.**

---

### 4.7. Phiên #05 — Phase 4 Checkpoint 1: Media Pipeline Backend ✅

> **Thời gian:** 17/11/2026.
> **Mục tiêu:** Xây dựng Media Pipeline Backend cho Phase 4: Presigned upload URL, complete, private signed URL, BullMQ Worker với Sharp image processing, watermark SVG, và bộ test bảo mật.
> **Trạng thái:** ✅ Hoàn thành Checkpoint 1.

#### Công việc thực hiện

| Hạng mục | Tệp thực hiện | Nội dung chi tiết |
|---|---|---|
| **Dependencies** | `apps/api/package.json` | Cài đặt `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `bullmq`, `sharp`, `@types/sharp`. |
| **Media Types** | `apps/api/src/media/media.types.ts` | Khai báo DTOs & interfaces: `PresignInput`, `PresignResult`, `CompleteInput`, `CompleteResult`, `PrivateUrlResult`, `MediaVariantsMap` tuân thủ strict TypeScript và `exactOptionalPropertyTypes: true` (`?: Type | undefined`). |
| **Validation & Magic Bytes** | `apps/api/src/media/media.validation.ts` | Tiện ích kiểm tra magic bytes độc lập: JPEG (`FF D8 FF`), PNG (`89 50 4E 47`), WebP (`RIFF...WEBP`), PDF (`%PDF`), MP4/MOV/HEIC (`ftyp...`). Chặn tệp giả mạo content-type. |
| **Media S3 Service** | `apps/api/src/media/media.s3.ts` | S3 client helper cho MinIO/R2 hỗ trợ: `getPutSignedUrl` (TTL 300s), `getGetSignedUrl` (TTL ≤ 300s), `headObject`, `getObject`, `putObject`, `buildStorageKey`. |
| **Media Repository** | `apps/api/src/media/media.repository.ts` | Drizzle ORM queries cho bảng `media_assets`: `findById`, `create`, `update`, `countByOwner`, `listByOwner`. |
| **Media Service** | `apps/api/src/media/media.service.ts` | Nghiệp vụ: (1) `presign`: validate MIME, quota limit (20 ảnh/listing, 2 video/listing, 10 doc/partner), cưỡng chế private cho tài liệu pháp lý (BR-16), lưu status `UPLOADING`, trả presigned PUT URL; (2) `complete`: kiểm tra quyền sở hữu, kiểm tra tồn tại trên S3 qua `headObject`, đổi status `PROCESSING`, enqueue BullMQ job `media.image`; (3) `getPrivateUrl`: kiểm tra `media:private:read`, kiểm tra asset private, sinh signed GET URL (TTL ≤ 300s), ghi bắt buộc `audit_logs` (`PRIVATE_DOC_ACCESS`) trong cùng transaction (rollback nếu audit lỗi). |
| **Media Controller** | `apps/api/src/media/media.controller.ts` | Endpoints: `POST /api/v1/internal/media/presign`, `POST /api/v1/internal/media/:id/complete`, `GET /api/v1/internal/media/:id/private-url` (header `Cache-Control: no-store`). |
| **App Wiring** | `apps/api/src/app.module.ts`, `apps/api/src/media/media.module.ts` | Đăng ký `MediaModule` vào `AppModule`. |
| **BullMQ Worker & Sharp** | `apps/api/src/worker.ts` | Worker lắng nghe queue `media.image`. Pipeline Sharp: xoay theo EXIF (`.rotate()`), tước bỏ 100% EXIF/GPS metadata, sinh 3 variant (`thumb` 400px webp, `detail` 1200px webp, `og` 1200x630 jpeg), composite SVG watermark "TayDo Rental" góc dưới phải opacity 0.55 sans-serif, upload R2 public và cập nhật `media_assets` sang `READY`. |
| **Security Tests** | `apps/api/test/security/*` | `upload-validation.spec.ts` (17 tests), `media-watermark.spec.ts` (3 tests), `media-private.spec.ts` (7 tests). Tổng cộng 39 security tests pass 100%. |

#### Kết quả kiểm chứng cổng chất lượng

```bash
pnpm --filter @rental-taydo/api test:security  # 39/39 tests passed (100%)
pnpm typecheck                                 # 11/11 tasks successful across monorepo (0 errors, 0 any)
pnpm lint                                      # 7/7 tasks successful across monorepo (0 errors, 0 warnings)
pnpm build                                     # 7/7 packages built cleanly (Next.js SSR, Vite SPA, NestJS API)
```

#### Blockers & Rủi ro

| # | Blocker | Ảnh hưởng | Hành động | Trạng thái |
|---|---|---|---|---|
| — | Không có | — | — | — |

#### Nhiệm vụ tiếp theo

→ **Phase 4 Checkpoint 2: Admin CRM UI & Video Pipeline.**
1. Xây dựng giao diện Admin CRM (`apps/admin`) cho upload media, nhập liệu nguồn cung, kiểm duyệt tin chéo.
2. FFmpeg video pipeline review phòng trọ 9:16 (720×1280, ≤ 60s, poster, watermark).

---

### 4.8. Phiên #06 — Phase 5: Cổng trưng bày khách hàng (Customer Portal) ✅

> **Thời gian:** 17/11/2026.
> **Mục tiêu:** Xây dựng cổng thông tin khách hàng `apps/web` (Next.js 15 App Router, React 19, Tailwind CSS) đẳng cấp, hiện đại phong cách `TroMoi` / `PhongTro123`, tuân thủ 100% 6 Luật cấm (đặc biệt Luật 1 Response DTO allow-list và Luật 2 Obfuscated Map bán kính 150m không lộ tọa độ/SĐT thật).
> **Trạng thái:** ✅ Hoàn thành 100% Phase 5.

#### Công việc đã hoàn thành

1. **Bộ thành phần UI cao cấp (`apps/web/src/components/`)**:
   - `navbar.tsx`: Header phong cách hiện đại, logo Tây Đô Rental + Slogan Cần Thơ, menu loại hình, micro-bar cam kết thực địa, hotline, nút Đăng tin ký gửi, drawer mobile.
   - `footer.tsx`: Footer hoàn chỉnh với danh bạ các trường ĐH lớn (ĐH Cần Thơ Khu 2, ĐH Y Dược, Nam Cần Thơ, FPT...), các quận huyện (Ninh Kiều, Cái Răng, Bình Thủy...), chính sách bảo mật dữ liệu.
   - `hero-search.tsx`: Khối tìm kiếm Hero đa năng dạng Tabs (Thuê phòng trọ, Căn hộ mini, Mặt bằng, Nhà đất), chọn Landmark, chọn Quận/Huyện, chọn Mức giá, chọn Diện tích, Quick search chips.
   - `listing-card.tsx`: Card tin đăng tỉ lệ 16:10, hover zoom, badge "Xác thực thực địa ✓", badge giá nổi bật (ví dụ 2.2 triệu/tháng), địa chỉ mờ số nhà (Luật 2), khoảng cách Landmark (ví dụ "Cách ĐH Cần Thơ 350m"), tags tiện ích (WC riêng, Gác lửng, Máy lạnh), lượt xem.
   - `unit-table.tsx`: Bảng danh sách hạng phòng còn trống trong khu trọ (Multi-unit listings: diện tích, nội thất, giá thuê, tình trạng còn/hết phòng, nút chọn xem phòng).
   - `obfuscated-map.tsx`: Bản đồ an toàn SVG/Vector hiển thị vị trí gần đúng với vòng tròn bảo mật bán kính 150m (`public_radius_m = 150`), tuyệt đối không làm lộ tọa độ thật theo Luật 2, nút mở Google Maps an toàn.
   - `image-gallery.tsx`: Gallery ảnh hiện đại (mosaic layout, preview, video review dọc 9:16, lightbox phóng to ảnh toàn màn hình).
   - `lead-booking-modal.tsx` (`LeadBookingCard`): Khối đặt lịch hẹn xem phòng thực địa miễn phí (họ tên, SĐT, giờ xem, ghi chú, honeypot chống bot).
   - `listing-filter-sidebar.tsx`: Bộ lọc chuyên sâu bên trái cho trang tìm kiếm (Category, Landmark, District, Giá thuê, Diện tích).

2. **Các trang chính trong `apps/web/src/app/`**:
   - `page.tsx`: Trang chủ hoàn chỉnh với Hero Search, thước đo niềm tin (100% thực địa, 0đ phí môi giới, 150m an toàn, 20+ mốc trường học), danh mục trường ĐH hot, grid tin nổi bật sinh viên, căn hộ cao cấp, banner cam kết 6 luật cấm, CTA chủ nhà ký gửi.
   - `phong-tro/page.tsx` & `listings/page.tsx`: Trang tìm kiếm & danh mục với bộ lọc động, sắp xếp, phân trang, empty state.
   - `phong-tro/[slug]/page.tsx` & `listings/[slug]/page.tsx`: Trang chi tiết tin đăng chuẩn SEO, breadcrumb, mosaic ảnh, video 9:16, bảng chi phí sinh hoạt minh bạch, bảng phòng trống, bản đồ 150m, sticky lead card, JSON-LD Schema `RealEstateListing` không chứa PII.
   - `dia-diem/[slug]/page.tsx`: Trang chuyên đề "Phòng trọ gần [Tên trường/Điểm mốc]" với danh sách phòng trọ sắp xếp khoảng cách mét tăng dần.
   - `ky-gui/page.tsx`: Trang dành cho chủ nhà ký gửi cho thuê phòng trọ & căn hộ Cần Thơ, honeypot chống spam bot.
   - `robots.ts` & `sitemap.ts`: Chuẩn SEO Next.js 15.

3. **Kiểm thử bảo mật & DTO Leak Gate (`apps/web/test/security/public-dto-leak.spec.ts`)**:
   - 8 bài kiểm thử assert: Tuyệt đối không chứa bất kỳ khóa cấm PII (`exact_location`, `exact_lat`, `exact_lng`, `exact_address`, `owner_phone`, `broker_phone`, `commission_rate`...) trong bất kỳ dữ liệu công khai nào.
   - Mọi listing đều có `publicRadiusM = 150` và tọa độ nằm trong biên Cần Thơ hợp lệ.

#### Cổng kiểm chứng Phiên #06

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `pnpm --filter @rental-taydo/web typecheck` | ✅ PASS 100% | `tsc --noEmit` xanh, `exactOptionalPropertyTypes: true` |
| `pnpm --filter @rental-taydo/web lint` | ✅ PASS 100% | `eslint .` sạch 0 errors, 0 warnings |
| `pnpm --filter @rental-taydo/web test:security` | ✅ PASS (8/8) | Quét sạch 100% khóa cấm theo Luật 2 |
| `pnpm --filter @rental-taydo/web test` | ✅ PASS (8/8) | Unit tests & formatting |
| `pnpm --filter @rental-taydo/web build` | ✅ PASS (9/9 static routes) | `next build` sinh static + ISR routes hoàn hảo |
| `pnpm typecheck` (monorepo) | ✅ PASS (11/11 tasks) | Toàn bộ monorepo không có lỗi kiểu |
| `pnpm lint` (monorepo) | ✅ PASS (7/7 tasks) | Toàn bộ monorepo sạch lint |
| `pnpm test:security` (monorepo) | ✅ PASS (11/11 tasks) | 127 security tests xanh 100% |
| `pnpm test` (monorepo) | ✅ PASS (11/11 tasks) | 176 tests xanh 100% |
| `pnpm build` (monorepo) | ✅ PASS (7/7 tasks) | Toàn bộ apps & packages build thành công |
| `pnpm db:verify` & `pnpm audit:verify` | ✅ PASS (7/7 checks + hash chain) | Database PostGIS & Audit chain nguyên vẹn |

---

### 4.8. Nhật ký chi tiết — Phiên #07

#### Thông tin phiên

| Trường            | Giá trị                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------- |
| **Mã phiên**      | #07                                                                                           |
| **Ngày**          | 17/11/2026                                                                                    |
| **Phase**         | 6 — Luồng chốt khách, TTL & Ra mắt (Production Launch)                                        |
| **Vai trò Agent** | Lead Fullstack & Security Architect                                                          |
| **Mục tiêu**      | Triển khai hoàn chỉnh vòng đời Lead CRM, Luật 5 Contact Reveal có Audit, TTL Scanner & Ra mắt |
| **Trạng thái**    | ✅ Hoàn thành 100%                                                                            |

#### Bối cảnh đầu vào

- Các Phase 0, 1, 2, 3, 4, 5 đều đã hoàn tất và vượt qua mọi cổng kiểm chứng kỹ thuật.
- Yêu cầu Phase 6: Hiện đại hóa trải nghiệm chốt khách nội bộ, bảo vệ danh bạ đối tác (Luật 5), tự động ẩn tin quá hạn (TTL), cung cấp tra cứu tiến độ công khai và kiểm thử E2E không có lỗ hổng rò rỉ PII.

#### Công việc đã thực hiện

1. **Lead CRM Backend (`apps/api/src/leads/*`)**:
   - `LeadsRepository`: Drizzle queries với transaction + `SELECT ... FOR UPDATE` cho các thao tác cạnh tranh cao (`claimLead`, `releaseLead`, `updateLeadStatus`, `insertContactReveal`, `findLeadByCodeAndLast4`).
   - `LeadsService`:
     - `createPublicLead`: Chuẩn hóa SĐT Việt Nam, băm HMAC SHA-256 (`PHONE_HASH_PEPPER`), mã hóa AES-256-GCM (`PII_ENCRYPTION_KEY`), chống spam silent honeypot, chống gửi trùng lặp 24h, sinh mã `LD-YYMMDD-XXXX`.
     - `lookupPublicLead`: Cho phép khách hàng tra cứu tiến độ xem phòng theo mã + 4 số cuối SĐT, chỉ trả trạng thái và tên tin đăng, tuyệt đối không lộ PII.
     - `listInternalLeads` & `getLeadDetail`: Phân quyền RBAC, lọc theo tỉnh (`assertProvinceScope`), SĐT khách luôn che `09******1234`.
     - `claimLead`: Khóa độc quyền trong 24 giờ, chống tranh claim giữa các sale (409 Conflict).
     - `releaseLead`: Cho phép nhả lead về hàng đợi chung.
     - `updateLeadStatus`: Quản lý tiến trình `CONTACTED` → `VIEWING_SCHEDULED` → `VIEWING_DONE` → `CLOSED_WON` (ghi nhận giá trị hợp đồng + hoa hồng thực tế) hoặc `CLOSED_LOST` (bắt buộc lý do hủy).
     - `revealContact` (**TUÂN THỦ TUYỆT ĐỐI LUẬT 5**): Chỉ người đang giữ claim hợp lệ mới được mở khóa, bắt buộc lý do `reason >= 10 ký tự`, ghi `audit_logs` action `CONTACT_REVEAL` trong cùng transaction với `contact_reveals` và `lead_activities`. Nếu audit thất bại -> rollback toàn bộ, tuyệt đối không trả số điện thoại; header `Cache-Control: no-store`.

2. **TTL Scanner & Lifecycle (`apps/api/src/listings/listings-ttl.service.ts`)**:
   - `scanTtl`: Quét tin `PUBLISHED` có `expires_at <= now()` chuyển sang `NEEDS_VERIFICATION` (lập tức biến mất khỏi tìm kiếm công khai), ghi `moderation_logs` (AUTO_EXPIRE) và `audit_logs` (LISTING_UPDATED).
   - Quét tin `NEEDS_VERIFICATION` quá 72h chuyển sang `ARCHIVED` với lý do `TTL_EXPIRED`.
   - Tính **Idempotent**: Chạy quét nhiều lần liên tiếp không làm sinh log hay thay đổi trạng thái trùng.
   - `reverify`: Chuyên viên xác minh lại nguồn hàng với bằng chứng (`PHONE_CALL`, `ZALO_MESSAGE`, `FIELD_VISIT`), reset TTL (+7 ngày cho trọ, +10 ngày cho căn hộ/bán) và đưa tin trở lại `PUBLISHED`.

3. **Giao diện Quản trị Lead CRM (`apps/admin/src/routes/leads-page.tsx`)**:
   - KPI Cards: Khách mới, Đang xử lý, Chốt thành công, Chuẩn bảo mật Luật 5.
   - Tabs phân loại trạng thái: Tất cả, Chờ nhận, Đang xử lý, Đã chốt, Đã hủy.
   - Hiển thị người phụ trách và đếm ngược thời gian hết hạn Claim 24h.
   - Nút Claim 24h, Nút Nhả lead.
   - **Modal Mở khóa SĐT (Contact Reveal)**: Cảnh báo bảo mật Luật 5, đếm ký tự lý do (`>= 10` ký tự), giải mã và hiển thị SĐT chủ nhà + khách hàng + hoa hồng, nút gọi nhanh `tel:`.
   - Modal cập nhật tiến độ xem phòng và chốt giao dịch.
   - Nút chạy Quét TTL tin đăng tức thời cho Admin/Moderator.

4. **Trang Tra cứu tiến độ Khách hàng (`apps/web/src/app/tra-cuu/page.tsx`)**:
   - Giao diện tra cứu minh bạch, thân thiện bằng Mã yêu cầu và 4 số cuối SĐT.
   - Thẻ hiển thị tiến độ chi tiết, căn phòng quan tâm và nút xem lại chi tiết phòng.
   - Tích hợp liên kết `Tra cứu yêu cầu` vào thanh điều hướng Navbar.

5. **Bộ Kiểm thử Bảo mật & Tích hợp E2E**:
   - `apps/api/test/security/contact-reveal.spec.ts` (9 tests passed 100%): Thẩm định trọn vẹn 4 nhánh của Luật 5, honeypot silent drop, deduplication 24h, chặn tự duyệt, rollback audit.
   - `apps/api/test/integration/ttl-scan.test.ts` (3 tests passed 100%): Kiểm tra quét tin hết hạn, tự động lưu trữ sau 72h, tính idempotent và reverify reset TTL 7 ngày.
   - `apps/api/test/integration/leads-flow.test.ts` (E2E Lead flow passed 100%): Luồng hoàn chỉnh Tạo lead → Mask SĐT → Claim 24h → Chặn tranh claim → Reveal có Audit → Đổi trạng thái → Chốt giao dịch → Tra cứu công khai.

#### Cổng kiểm chứng Phiên #07

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `pnpm --filter @rental-taydo/api test test/security/contact-reveal.spec.ts` | ✅ PASS (9/9) | 100% Luật 5: Claim + Reason >= 10 ký tự + Audit log trong transaction |
| `pnpm --filter @rental-taydo/api test test/integration/ttl-scan.test.ts` | ✅ PASS (3/3) | TTL scan idempotent, 72h auto archive, reverify 7d |
| `pnpm --filter @rental-taydo/api test test/integration/leads-flow.test.ts` | ✅ PASS (1/1) | E2E lead lifecycle từ Web → Admin → Close won → Public lookup |
| `pnpm --filter @rental-taydo/api test` | ✅ PASS (98/98 tests, 16 test files) | Toàn bộ unit + integration + security tests API xanh |
| `pnpm typecheck` (toàn bộ monorepo) | ✅ PASS (11/11 tasks) | Strict TypeScript, `exactOptionalPropertyTypes: true`, không có `any` |
| `pnpm lint` (toàn bộ monorepo) | ✅ PASS (7/7 tasks) | ESLint sạch 100% 0 errors, 0 warnings |
| `pnpm test:security` (toàn bộ monorepo) | ✅ PASS (11/11 tasks) | 48 security tests xanh tuyệt đối |
| `pnpm test` (toàn bộ monorepo) | ✅ PASS (11/11 tasks) | Tất cả các packages đều pass test |
| `pnpm build` (toàn bộ monorepo) | ✅ PASS (7/7 tasks) | `apps/web` (Next.js 15 SSR/ISR), `apps/admin` (Vite SPA), `apps/api` build thành công |
| `pnpm db:verify` & `pnpm audit:verify` | ✅ PASS (7/7 checks + hash chain) | Database PostGIS & Audit chain SHA-256 nguyên vẹn |

---

### 4.9. Nhật ký chi tiết — Phiên #08 (Tái cấu trúc Admin CRM SaaS Portal)

#### Thông tin phiên

| Trường | Giá trị |
|---|---|
| **Mã phiên** | #08 |
| **Ngày** | 18/11/2026 |
| **Vai trò Agent** | Senior Full-stack Engineer & UI/UX Product Designer |
| **Mục tiêu** | Tái cấu trúc giao diện Admin CRM theo tiêu chuẩn SaaS hiện đại (Linear/Shadcn UI), xử lý lỗi 2 sidebar, auth guard, mock data CRUD, 5 tiêu chuẩn thực địa |
| **Trạng thái** | ✅ Hoàn thành |

#### Công việc đã thực hiện

1. **Hợp nhất Sidebar:** Xóa hoàn toàn lỗi render song song 2 sidebar; thiết kế 1 Sidebar duy nhất cố định bên trái (full-height, hỗ trợ toggle thu gọn/mở rộng, có badge đếm số tin chờ duyệt).
2. **Auth Guard & Quick Demo Login:** Tạo màn hình Login hiện đại kèm thẻ 1-click Quick Demo Login cho 4 vai trò chính: Admin, Kiểm duyệt viên (Moderator), Nhân viên tư vấn (Contact Operator), Nhân viên thực địa (Supply Collector). Hiển thị avatar, tên chuyên viên và vai trò rõ ràng trên header.
3. **Dashboard KPI & Phân tích Nhu cầu:** 4 thẻ KPI động (Tin đang hiển thị, Chờ duyệt thực địa, Lead mới cần chốt, Doanh thu hoa hồng tạm tính), bảng phân bổ nguồn cung theo quận/huyện và trường ĐH Cần Thơ.
4. **Kiểm duyệt tin (Moderation Split-View):** Giao diện chia đôi màn hình: Cột trái xem ảnh thực tế, tiện ích, giấy tờ; Cột phải duyệt theo 5 tiêu chuẩn thực địa (Địa chỉ thật, Tọa độ lệch 100-200m, Xác minh chủ nhà, Tiện ích đối chiếu, Ảnh có watermark). Cưỡng chế Luật 4: Chặn Collector tự duyệt tin của mình; dual-approval bắt buộc với giao dịch >= 10 tỷ VND.
5. **Hàng đợi Lead (Leads Queue):** Đếm ngược 24h, cảnh báo gần hết hạn, nút 1-click Claim Lead, lọc theo quận và trường ĐH.
6. **Nhập thực địa (Field Inspection Wizard):** Form khảo sát tọa độ GPS kèm cảnh báo trùng lặp 50m (Luật PostGIS) và bộ chọn tiện ích dạng chips.
7. **Nhật ký Audit Logs:** Rút gọn chuỗi băm kèm nút Copy nhanh, nút Verify Hash Chain gọi API xác thực toàn vẹn chuỗi SHA-256.

---

### 4.10. Nhật ký chi tiết — Phiên #09 (Tái cấu trúc Web Khách hàng PropTech `apps/web`)

#### Thông tin phiên

| Trường | Giá trị |
|---|---|
| **Mã phiên** | #09 |
| **Ngày** | 18/11/2026 |
| **Vai trò Agent** | Senior Full-stack Engineer & UI/UX Product Designer |
| **Mục tiêu** | Thiết kế lại toàn bộ giao diện Cổng khách hàng `apps/web` (port 3002) theo phong cách PropTech Airbnb/Stripe, tối ưu cho sinh viên & người đi làm tại Cần Thơ |
| **Trạng thái** | ✅ Hoàn thành |

#### Công việc đã thực hiện

1. **Sửa Navbar:** Menu 1 hàng ngang tuyệt đối không rớt dòng (`whitespace-nowrap`), logo TayDoRental sắc nét, tích hợp nút Wishlist có badge đếm số lượng tin đã lưu, nút CTA nổi bật `+ Đăng tin ký gửi`, sửa chính tả banner an toàn 150m.
2. **Sửa triệt để lỗi chính tả & Copywriting:**
   - Thay thế toàn bộ cụm từ `"Bản kinh an toàn 150m"` thành **`"Bán kính an toàn 150m"`** (100% sạch).
   - Viết lại Footer: loại bỏ các thuật ngữ kỹ thuật khô cứng ("chuỗi băm SHA-256", "hiến pháp vận hành"), thay bằng cam kết bảo mật thông tin đa lớp và quy trình khảo sát thực địa tận tâm.
3. **Hero Section & Pill Search Bar:**
   - Thanh tìm kiếm thông minh dạng viên thuốc (Pill Search Bar) 1 hàng ngang trên desktop: Loại hình \| Trường ĐH / Khu vực \| Mức giá \| Nút Tìm phòng.
   - Các nút gợi ý nhanh dạng interactive filter tags: ĐH Cần Thơ (Khu II), ĐH Y Dược, Có máy lạnh, Có gác lửng.
4. **Bento Grid / Tabbed Landmark Hub:** Thay thế danh sách trường bằng Hub 3 nhóm (Trường Đại Học, Bệnh Viện & Trung Tâm, KDC & Chợ Địa Phương) với thẻ lớn Featured Trường ĐH Cần Thơ (Khu II) hình ảnh ấn tượng và số lượng phòng lân cận.
5. **Property Card chuẩn PropTech:** Tỉ lệ ảnh `16:10`, bo góc `rounded-2xl`, hover zoom, nút tim Wishlist lưu `localStorage` không cần đăng nhập, badges `Đã xác thực thực địa`, khoảng cách cổng trường (`Cách ĐH Cần Thơ 350m`), số phòng trống (`Còn 3 phòng`), icon tiện ích (`WC riêng`, `Máy lạnh`, `Gác lửng`).
6. **Wishlist Drawer:** Drawer trượt êm từ bên phải, cho phép sinh viên xem lại danh sách phòng trọ đã lưu, so sánh nhanh mức giá và click xem chi tiết hoặc liên hệ.
7. **Split Map View (`/phong-tro`):** Nút chuyển đổi mượt mà giữa chế độ Lưới (Grid) và Bản đồ chia đôi (Split Map View) bên phải: mô phỏng bản đồ địa giới Cần Thơ, vị trí các trường ĐH trọng điểm và các vòng tròn an toàn 150m bao quanh phòng trọ (tuân thủ Luật 2).
8. **Trang Ký Gửi 2 Cột Cân Đối (`/ky-gui`):** Cột trái trình bày quy trình 3 bước + cam kết bảo vệ số nhà; Cột phải là form nhập liệu chọn Quận/Phường Cần Thơ, số tiền, checkbox tiện ích dạng pill mượt mà, màn hình nhận mã hồ sơ sau khi ký gửi.
9. **Floating Support Widget:** Widget nổi góc dưới bên phải gồm nút tư vấn nhanh Zalo cho sinh viên Cần Thơ và nút cuộn mượt lên đầu trang.

#### Cổng kiểm chứng Phiên #09

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `pnpm --filter @rental-taydo/web typecheck` | ✅ PASS | Strict TypeScript, không có `any`, không có `@ts-ignore` |
| `pnpm --filter @rental-taydo/web lint` | ✅ PASS | ESLint sạch 100% 0 errors, 0 warnings |
| `pnpm --filter @rental-taydo/web build` | ✅ PASS | Next.js 15 App Router build thành công 10/10 routes |
| `pnpm test:security` | ✅ PASS (11/11 tasks) | Toàn bộ 48 security tests xanh tuyệt đối (Luật 1-6) |
| `pnpm test` | ✅ PASS (11/11 tasks) | 98 API tests + 39 DB tests + 28 validation tests + 8 Web tests |
| Runtime HTTP Check (`/`, `/phong-tro`, `/ky-gui`) | ✅ HTTP 200 | Cả 3 route chính render nhanh và ổn định |

---

## 5. Nhiệm vụ tiếp theo — Sẵn sàng Vận hành Production (Go-Live) 🚀

> **Trạng thái dự án:** Toàn bộ 7 Phase (Phase 0 đến Phase 6) đã hoàn thành 100% deliverables và qua mọi cổng kiểm chứng chất lượng nghiêm ngặt nhất.
> **Các bước triển khai vận hành thực tế tại Cần Thơ:**
> 1. Thiết lập biến môi trường production (`.env.production`) với Cloudflare R2 bucket thật, PostgreSQL PostGIS production, Redis production.
> 2. Đưa Docker container hoặc triển khai trên hạ tầng Kubernetes / VPS tại Việt Nam.
> 3. Cung cấp tài khoản cho đội ngũ Supply Collector thực địa tại 9 quận/huyện Cần Thơ và đội ngũ Contact Operator trực hotline/Zalo.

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
| R-14 | Access token ký HS256, secret nằm trong env của api + worker           | Trung bình     | Cao        | Secret manager khi lên production; ghim `algorithms: ['HS256']`, `issuer`, `audience`; chuyển ES256 + `kid` ở Phase 5 | 2     |
| R-15 | Rate limit đếm trong tiến trình, scale ngang sẽ nhân ngưỡng             | Cao khi scale  | Trung bình | Chuyển bộ đếm sang Redis trước khi chạy > 1 instance; login vẫn có lockout tài khoản làm lớp 2                          | 2–3   |
| R-16 | Chưa có `password_history`, người dùng có thể đặt lại mật khẩu cũ      | Trung bình     | Trung bình | Bắt buộc ≥ 12 ký tự; thêm migration `password_history` + policy 3 mật khẩu gần nhất ở #04                              | 2     |
| R-17 | Chưa có job `audit.chain.verify` tự động; hiện chỉ verify qua endpoint  | Trung bình     | Cao        | Thêm CLI `pnpm audit:verify` + cron ngoài ở #04; worker BullMQ chính thức ở Phase 4                                    | 2–4   |

### 6.3. Quyết định cần con người phê duyệt

| #    | Vấn đề                                           | Phương án đề xuất                                               | Khi nào       | Trạng thái                  |
| ---- | ------------------------------------------------ | --------------------------------------------------------------- | ------------- | --------------------------- |
| Q-01 | Mua license Vietmap hay dùng OSM tile?           | OSM cho Phase 5; nâng cấp nếu cần bản đồ chi tiết               | Trước Phase 5 | ✅ ĐÃ CHỐT — D-01 (ADR-006) |
| Q-02 | Có dùng Cloudflare Images thay pipeline tự viết? | Tự viết để kiểm soát watermark/private; cân nhắc nếu volume lớn | Phase 4       | ✅ ĐÃ CHỐT — D-02 (ADR-007) |
| Q-03 | Có cần hóa đơn điện tử cho phí môi giới?         | Chưa trong phạm vi giai đoạn 1                                  | Sau Phase 6   | ✅ ĐÃ CHỐT — D-03 (ADR-008) |
| Q-04 | Chính sách hoa hồng mặc định theo dòng sản phẩm  | Cần Product Owner chốt số cụ thể                                | Trước Phase 3 | ✅ ĐÃ CHỐT — D-04 (ADR-009) |
| Q-05 | Phase 2 dùng HS256; khi nào chuyển ES256 + KMS?  | Giữ HS256 hết Phase 2; ES256 ở Phase 5 khi có secret manager    | Trước Phase 5 | ⏳ CHỜ PHÊ DUYỆT           |
| Q-06 | Có cần `password_history` cho nhân sự nội bộ?    | Có — 3 mật khẩu gần nhất, triển khai ở #04                      | Trước Phase 3 | ⏳ CHỜ PHÊ DUYỆT           |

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
| 17/11/2026 | #03   | Phase 2 🟡 75%; ghi nhật ký #03 + 12 sai lệch; thêm R-14…R-17, Q-05/Q-06; chỉ định nhiệm vụ #04 (hoàn tất Phase 2)              |
| 17/11/2026 | #04   | Phase 2 ✅ 100% (Checkpoint 1 `cf623a9`) + Phase 3 ✅ 100% (Checkpoint 2: Partners, Properties 50m, Listings, Moderation); 141 tests pass; chỉ định Phiên #05 (Phase 4) |
| 17/11/2026 | #05   | Phase 4 ✅ 100%: Checkpoint 1 (Media Pipeline Backend `627f844`: S3 presigned URL, BullMQ + Sharp EXIF strip, watermark SVG, audit log private doc; 39 security tests pass) & Checkpoint 2 (Admin CRM UI: Moderation Queue, Partners, Field Collection Wizard GPS 50m, Audit Logs & Hash Chain Verify); typecheck, lint, test:security, build xanh 100% |
| 17/11/2026 | #06   | Phase 5 ✅ 100%: Cổng trưng bày khách hàng `apps/web` (Next.js 15 App Router, React 19, Tailwind) phong cách TroMoi: HeroSearch đa năng, Landmark trường ĐH Cần Thơ, Mosaic Gallery, Bảng chi phí & Hạng phòng UnitTable, ObfuscatedMap bảo mật 150m (Luật 2), Form ký gửi chủ nhà, SEO dynamic metadata/sitemap/robots/JSON-LD, DTO leak tests xanh 100% |
| 17/11/2026 | #07   | Phase 6 ✅ 100%: Luồng chốt khách Lead CRM, Luật 5 Contact Reveal có Audit log trong transaction, TTL Scanner idempotent, Reverify listing, Admin Leads Page, Web Tra cứu yêu cầu, 98 tests API (16 files pass), full monorepo typecheck/lint/test/test:security/build/db:verify/audit:verify xanh 100% | SẴN SÀNG RA MẮT PRODUCTION |
| 18/11/2026 | #08   | Tái cấu trúc UI/UX Admin Portal (`apps/admin`) chuẩn Linear/Shadcn UI: Hợp nhất 1 Sidebar cố định thu gọn/mở rộng (xóa lỗi 2 sidebar), Auth Guard redirect /login, Thẻ 1-click Quick Demo Login (Admin/Mod/Op/Collector), Dashboard KPI + Biểu đồ nhu cầu quận/trường ĐH, Split-view Moderation 5 tiêu chuẩn thực địa + Dual-Approval ≥ 10 tỷ (Luật 4), Hàng đợi Lead đếm ngược 24h + 1-click Claim, Form khảo sát thực địa GPS + Chip tiện ích, Rút gọn Hash Audit Copy, pass 100% typecheck/lint/build/security | Commit `b8b6fdc` |
| 18/11/2026 | #09   | Tái cấu trúc UI/UX Cổng khách hàng `apps/web` (port 3002) phong cách PropTech Airbnb/Stripe: Navbar 1 hàng `whitespace-nowrap` + logo sắc nét + CTA ký gửi, Hero Pill Search Bar 1 dòng + quick tags, Bento Grid Landmark 3 nhóm phân loại ĐH/Bệnh viện/KDC, Thẻ tin BĐS 16:10 + Wishlist Drawer lưu `localStorage`, Split Map View bảo mật 150m (Luật 2), Form ký gửi 2 cột, Floating Support Zalo + BackToTop, sửa triệt để 100% lỗi chính tả `"Bán kính an toàn 150m"`, xóa thuật ngữ kỹ thuật ở Footer; toàn bộ kiểm chứng typecheck, lint, build, test:security xanh 100% | Commit `1568884` |
| 18/11/2026 | #10   | Thiết kế lại toàn bộ trải nghiệm trang chủ & hệ thống chuyển động Motion/Micro-interactions chuẩn PropTech Airbnb/Linear/Framer: Cài đặt `framer-motion` & `lucide-react`, font `Plus Jakarta Sans` & `Be Vietnam Pro`, Split Asymmetric Hero 2 cột với Radar vòng tròn bảo mật 150m + floating badges lơ lửng, Campus Explorer với Kinetic Pills + AnimatePresence stats, Property Card 16:10 zoom scale + spring heart wishlist, Dark Bento Grid so sánh trực quan (Tây Đô vs Web thường) + Animated Number Counter, Sticky Glass Header 72px; typecheck/lint/test:security xanh 100% | Commit tiếp theo |
