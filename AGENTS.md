# AGENTS.md — Hiến pháp vận hành AI Agent

> **Phiên bản:** 1.0.0 — Ban hành ngày 17/11/2026
> **Phạm vi áp dụng:** Toàn bộ repository `Rental` (monorepo), mọi AI Agent, mọi lập trình viên tham gia.
> **Hiệu lực:** Bắt buộc. Không có ngoại lệ nếu chưa có ADR mới được con người phê duyệt và ghi vào `docs/04-adr-decisions.md`.

---

## 0. Mục đích của tệp này

Tệp này là **"Hiến pháp"** của dự án. Nó định nghĩa:

1. Agent phải đọc gì, theo thứ tự nào, trước khi làm bất cứ việc gì.
2. Sáu luật cấm bảo mật & kiến trúc không thể vi phạm.
3. Quy ước code, database, API, media, kiểm thử.
4. Điều kiện để một nhiệm vụ được coi là "hoàn thành".
5. Cách ghi nhật ký để phiên sau không mất ngữ cảnh.

Nếu có xung đột giữa một yêu cầu trong chat và nội dung tệp này, **tệp này thắng** cho đến khi con người phê duyệt thay đổi bằng văn bản.

---

## 1. Thứ tự đọc bắt buộc khi bắt đầu phiên

Agent **PHẢI** đọc theo đúng thứ tự sau. Không được bỏ qua bước nào, kể cả khi phiên trước đã đọc.

| Bước | Tệp | Mục đích | Bắt buộc |
|---|---|---|---|
| 1 | `docs/AGENT_PROGRESS.md` | Biết đang ở Phase nào, task nào đang dở, task tiếp theo là gì, có blocker gì | Có |
| 2 | `docs/01-system-overview-and-business-rules.md` | Nắm actors, luồng nghiệp vụ, 22 quy tắc `BR-01` → `BR-22`, state machine | Có |
| 3 | `docs/02-system-architecture-and-security.md` | Nắm cấu trúc monorepo, module boundary, mô hình bảo mật nhiều lớp | Có |
| 4 | `docs/03-database-and-api-design.md` | Nắm schema, index, hợp đồng API, cấu trúc DTO | Có |
| 5 | `docs/04-adr-decisions.md` | Nắm lý do các quyết định kiến trúc; không tự ý đảo ngược | Có |
| 6 | `docs/README.md` | Nắm quy trình 6 lát cắt dọc và cách cập nhật tài liệu | Có |

**Quy tắc chống trôi ngữ cảnh:**

- Không được dựa vào trí nhớ của phiên trước. Mọi trạng thái phải đọc lại từ `docs/AGENT_PROGRESS.md`.
- Nếu tài liệu và code hiện tại mâu thuẫn, **dừng lại**, ghi nhận mâu thuẫn vào mục `Blockers` của `docs/AGENT_PROGRESS.md`, và hỏi con người. Không được tự chọn một bên rồi sửa bên còn lại một cách âm thầm.
- Nếu một tệp tài liệu không tồn tại hoặc rỗng, coi đó là blocker nghiêm trọng; không được tự tạo lại từ trí nhớ.

---

## 2. Vòng đời một phiên làm việc (bắt buộc)

### Bước A — Nạp ngữ cảnh (Context Loading)

1. Đọc 6 tệp ở mục 1.
2. Chạy `git status` và `git log --oneline -10` (khi repository đã khởi tạo ở Phase 1) để biết có thay đổi chưa commit.
3. Đọc code liên quan trực tiếp đến task. Không đọc cả repository nếu không cần.
4. Xác nhận trong đầu: task này thuộc Phase nào, module nào, tệp nào sẽ chạm vào.

### Bước B — Lập kế hoạch ngắn (Plan)

Viết ra 3–7 gạch đầu dòng:

- Mục tiêu kiểm chứng được (acceptance criteria).
- Tệp sẽ tạo/sửa.
- Rủi ro bảo mật liên quan (dữ liệu nhạy cảm nào bị chạm vào).
- Cách kiểm thử.

Nếu task chạm vào **bất kỳ** mục nào sau đây, phải nêu rõ biện pháp bảo vệ trước khi code:

- Số điện thoại, địa chỉ thật, tọa độ thật, hoa hồng.
- Phân quyền, phiên đăng nhập, 2FA.
- Upload file, watermark, bucket.
- Lead, claim, audit log.
- Migration database.

### Bước C — Thực thi trong ranh giới (Scoped Execution)

- Chỉ sửa những gì task yêu cầu. Không "tiện tay" refactor ngoài phạm vi.
- Không tạo tệp code ứng dụng trong Phase 0. Phase 0 chỉ tạo tài liệu.
- Không cài thêm thư viện nếu chưa được phê duyệt trong tài liệu kiến trúc.
- Không đổi schema database mà không cập nhật `docs/03-database-and-api-design.md` trong cùng phiên.

### Bước D — Tự kiểm chứng (Self-Verification Gate)

Chạy tối thiểu, theo thứ tự:

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:security
```

- Nếu repository chưa có các script này (Phase 0), ghi rõ trong nhật ký là "chưa áp dụng được — Phase 1 sẽ thiết lập", và thay bằng kiểm tra tài liệu: không có placeholder, Mermaid hợp lệ, liên kết chéo đúng.
- **Không được** đánh dấu hoàn thành khi còn lỗi biên dịch, lỗi lint, hoặc test bảo mật thất bại.
- Không được dùng `// @ts-ignore`, `eslint-disable` hoặc `as any` để né lỗi. Nếu buộc phải né, đó là dấu hiệu thiết kế sai; dừng và sửa thiết kế.

### Bước E — Ghi nhật ký (Session Logging)

Cập nhật `docs/AGENT_PROGRESS.md`:

1. Tick checklist task đã xong (chỉ tick khi đã qua bước D).
2. Thêm một dòng vào **bảng tổng hợp phiên**.
3. Thêm một mục chi tiết vào **nhật ký phiên** theo mẫu có sẵn.
4. Ghi rõ **nhiệm vụ tiếp theo** cho phiên sau, kèm tệp cần đọc và acceptance criteria.
5. Ghi `Blockers` nếu có.

Không có nhật ký = phiên chưa kết thúc. Không được báo "đã xong" trong chat nếu chưa ghi nhật ký.

---

## 3. SÁU LUẬT CẤM BẤT KHẢ XÂM PHẠM

Sáu luật dưới đây là ranh giới sống còn của sản phẩm. Vi phạm một luật = rollback toàn bộ thay đổi của phiên.

### LUẬT 1 — Cấm trả Entity database ra Controller

**Nội dung:** Controller và route handler **không được** trả về entity Drizzle, row thô từ `db.select()`, hoặc object có chứa cột nhạy cảm. Mọi phản hồi phải đi qua **Response DTO** được định nghĩa tường minh và được kiểm tra bằng Zod output schema.

**Lý do:** Một cột mới thêm vào bảng `listings` (ví dụ `internal_note`) sẽ tự động rò rỉ nếu trả entity. DTO là danh sách trắng (allow-list), không phải danh sách đen (deny-list).

**Cách đúng:**

```ts
// listings.controller.ts
@Get(':slug')
async getPublicListing(@Param('slug') slug: string): Promise<PublicListingResponseDto> {
  return this.listingsService.getPublicBySlug(slug); // service trả DTO đã map, không trả entity
}
```

**Cách sai (cấm):**

```ts
@Get(':slug')
async get(@Param('slug') slug: string) {
  return this.listingsRepository.findBySlug(slug); // trả nguyên row, kèm owner_phone, exact_lat
}
```

**Kiểm tra tự động:** test `packages/validation` hoặc `apps/api/test/security/dto-leak.spec.ts` phải assert rằng JSON của `PublicListingResponseDto` **không chứa** bất kỳ khóa nào trong danh sách cấm ở Luật 2.

---

### LUẬT 2 — Cấm lưu hoặc trả tọa độ thật ra API công khai

**Nội dung:**

- Tọa độ thật chỉ được lưu ở `properties.exact_location` (và `listings.exact_location` nếu cần snapshot), kiểu `geography(Point, 4326)`, **không bao giờ** xuất hiện trong response public.
- API công khai chỉ được dùng `public_location` — tọa độ đã làm lệch tâm ngẫu nhiên **100m–200m**, xác định (deterministic) theo từng tài sản, kèm `public_radius_m = 150`.
- Danh sách khóa cấm tuyệt đối trong mọi payload public:
  `exact_location`, `exact_lat`, `exact_lng`, `exact_address`, `owner_phone`, `broker_phone`, `partner_phone`, `commission_rate`, `commission_months`, `internal_note`, `owner_id_card`, `contract_url`, `legal_document_url`, `phone_hash`, `phone_encrypted`.

**Cách đúng:** DTO public chỉ có `public_lat`, `public_lng`, `public_radius_m`, `public_address` (đã che số nhà).

**Cách sai (cấm):** Trả `exact_lat`/`exact_lng` cho bản đồ, dù chỉ trong HTML source hay JSON-LD.

**Kiểm tra tự động:** test bảo mật quét toàn bộ response public (kể cả `__NEXT_DATA__`, JSON-LD, sitemap) và fail nếu thấy khóa cấm hoặc nếu khoảng cách giữa `public_location` và `exact_location` nằm ngoài `[100m, 200m]`.

---

### LUẬT 3 — Cấm nhầm thứ tự tọa độ PostGIS

**Nội dung:** PostGIS dùng thứ tự **(X, Y) = (Kinh độ, Vĩ độ) = (longitude, latitude)**. Luôn viết:

```sql
ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
```

**Cấm:**

```sql
ST_MakePoint(latitude, longitude)   -- SAI: đảo trục, điểm sẽ rơi xuống biển hoặc ngoài Trái Đất
ST_MakePoint(lng, lat, 4326)        -- SAI: hàm 2 tham số, SRID phải set riêng
```

**Quy ước code TypeScript:**

- Tên biến luôn ghi rõ: `lng`, `lat`, `exactLng`, `exactLat`, `publicLng`, `publicLat`.
- Không dùng object `{ x, y }` mơ hồ cho tọa độ địa lý.
- Hàm tiện ích duy nhất được phép tạo point: `packages/geo` hoặc `apps/api/src/common/utils/geo.util.ts` với chữ ký `toGeographyPoint(lng: number, lat: number)`.
- Validate: Việt Nam nằm trong `lat ∈ [8.0, 24.0]`, `lng ∈ [102.0, 110.5]`; ngoài khoảng này là lỗi dữ liệu.

**Kiểm tra tự động:** unit test với một địa điểm đã biết (Đại học Cần Thơ, khoảng `10.0301, 105.7703`) phải cho `ST_X ≈ 105.7703`, `ST_Y ≈ 10.0301`; và `ST_DWithin` trong 50m phải đúng.

---

### LUẬT 4 — Cấm người thu thập nguồn tự duyệt tin của chính mình

**Nội dung:**

- `Supply Collector` được tạo `DRAFT` và `SUBMIT` sang `PENDING_REVIEW`.
- `Moderator`/`Admin` mới được `APPROVE` hoặc `REJECT`.
- Hệ thống phải chặn ở tầng service (không chỉ ẩn nút ở UI): nếu `actor.id === listing.created_by` thì trả `403 SELF_APPROVAL_FORBIDDEN`, kể cả khi actor có role `ADMIN`.
- Với giao dịch `SALE_TRANSFER` có giá trị niêm yết ≥ 10 tỷ VND, yêu cầu **hai** người duyệt khác nhau (dual approval); người thứ hai không được trùng người tạo hoặc người duyệt thứ nhất.

**Lý do:** Đây là cơ chế kiểm soát chất lượng nguồn hàng và chống gian lận nội bộ.

**Kiểm tra tự động:** integration test: collector tạo tin → gọi approve bằng chính tài khoản đó → phải nhận 403; moderator khác → 200; kiểm tra `moderation_logs` có đúng 2 bản ghi.

---

### LUẬT 5 — Cấm mở khóa SĐT chủ nhà/môi giới khi chưa Claim Lead hoặc chưa ghi Audit Log

**Nội dung:** Số điện thoại (`owner_phone`, `broker_phone`) chỉ được trả về qua **một** endpoint duy nhất:

```
POST /api/v1/internal/leads/:leadId/contact-reveal
```

Điều kiện bắt buộc, kiểm tra trong **cùng một transaction**:

1. `lead.claimed_by = currentUser.id`.
2. `lead.status ∈ {CLAIMED, CONTACTED, VIEWING_SCHEDULED}`.
3. `lead.claim_expires_at > now()`.
4. Body có `reason` (≥ 10 ký tự) và `fields` (tập con của `OWNER_PHONE`, `BROKER_PHONE`, `EXACT_ADDRESS`, `COMMISSION`).
5. Ghi `audit_logs` với `action = CONTACT_REVEAL`, `before = null`, `after = { fields, leadId, partnerId }`, kèm `ip`, `user_agent`, `request_id`, `reason`.
6. Nếu bước ghi audit thất bại → rollback, không trả số.

**Cấm:**

- Trả số trong `GET /partners/:id`, `GET /properties/:id`, `GET /listings/:id`, kể cả endpoint internal.
- Trả số cho `Supply Collector` không phải người claim.
- Cache số điện thoại trong response public, log, hay CDN.
- Ghi log dạng `console.log(lead)` chứa số thật.

**Kiểm tra tự động:** test: (a) chưa claim → 403; (b) claim hết hạn → 403; (c) claim hợp lệ → 200 + đúng 1 bản ghi `audit_logs`; (d) giả lập lỗi insert audit → 500 và không có số trong response.

---

### LUẬT 6 — Cấm dùng kiểu `any`

**Nội dung:** `tsconfig.json` bật `strict: true`, `noImplicitAny`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`. Không được dùng:

- `any`, `as any`, `<any>`, `Function`, `Object`, `{}` làm kiểu dữ liệu nghiệp vụ.
- `// @ts-ignore`, `// @ts-expect-error` trừ trường hợp có comment giải thích và được review.
- `JSON.parse(...)` không gán kiểu; phải parse qua Zod schema.

**Cách đúng:** dùng `unknown` + Zod `safeParse`, dùng generic có ràng buộc, dùng discriminated union cho trạng thái.

**Kiểm tra tự động:** `pnpm typecheck` + ESLint rule `@typescript-eslint/no-explicit-any: error` + `tsc --noEmit` chạy trong CI.

---

## 4. Quy tắc kiến trúc bắt buộc

### 4.1. Hướng phụ thuộc

```
apps/web ──► packages/api-client ──► (HTTP) ──► apps/api
apps/admin ─► packages/api-client ──► (HTTP) ──► apps/api
apps/api ──► packages/validation, packages/shared-types, packages/db
apps/api ──► (BullMQ) Redis
apps/api (worker process) ──► packages/db, media pipeline
packages/* ──✗──► apps/*          (cấm phụ thuộc ngược)
packages/shared-types ──✗──► packages/db  (cấm, tránh vòng lặp)
```

- `apps/web` và `apps/admin` **không** được import trực tiếp từ `apps/api` hay `packages/db`.
- Giao tiếp giữa frontend và backend chỉ qua HTTP + `packages/api-client`.
- `packages/validation` là nguồn duy nhất định nghĩa schema input/output; backend và frontend dùng chung.

### 4.2. Ranh giới module trong `apps/api`

Mỗi module NestJS có cấu trúc cố định:

```
modules/<name>/
├── <name>.module.ts
├── <name>.controller.ts          # chỉ nhận request, gọi service
├── <name>.service.ts             # nghiệp vụ, transaction boundary
├── <name>.repository.ts          # truy vấn Drizzle, không chứa business rule
├── policies/<name>.policy.ts     # resource-level authorization
├── dto/                          # request DTO + response DTO
├── entities/                     # kiểu nội bộ, KHÔNG export ra controller
└── tests/                        # unit + integration
```

**Quy tắc:**

- Controller không được gọi repository trực tiếp.
- Service không được nhận `Request`/`Response` của HTTP; chỉ nhận `actor: AuthUser` và DTO.
- Repository không được ném lỗi HTTP; chỉ ném domain error.
- Module chỉ export service cần thiết; không export repository.
- Cross-module: gọi qua service đã export, không query bảng của module khác.

### 4.3. Transaction

- Mọi thao tác ghi từ 2 bảng trở lên phải nằm trong `db.transaction`.
- Claim lead, reveal contact, approve listing, publish listing, xóa mềm partner: **bắt buộc** transaction + `SELECT ... FOR UPDATE` trên bản ghi trung tâm.
- Không gọi HTTP bên ngoài trong transaction (giữ transaction ngắn).

### 4.4. Lỗi và mã lỗi

- Dùng domain error có mã ổn định: `LISTING_NOT_FOUND`, `SELF_APPROVAL_FORBIDDEN`, `LEAD_ALREADY_CLAIMED`, `CLAIM_EXPIRED`, `DUPLICATE_PROPERTY`, `CONTACT_REVEAL_REASON_REQUIRED`.
- Response lỗi theo format thống nhất trong `docs/03-database-and-api-design.md`.
- Không trả stack trace, tên bảng, câu SQL ra client.

---

## 5. Quy ước TypeScript

| Quy ước | Giá trị |
|---|---|
| Strict mode | Bật toàn bộ cờ nghiêm ngặt |
| Đặt tên biến/hàm | `camelCase` |
| Đặt tên type/interface | `PascalCase`, hậu tố `Dto`, `Entity`, `Policy`, `Service` |
| Đặt tên hằng số | `SCREAMING_SNAKE_CASE` |
| Enum | TypeScript `const` object + union type, **không** dùng `enum` runtime để tránh lỗi build |
| Giá tiền | `bigint` (VND, không thập phân) ở DB; `number` chỉ khi < 2^53 và đã kiểm tra |
| Diện tích | `number` (m²), làm tròn 2 chữ số |
| Ngày giờ | `Date` trong code, `timestamptz` trong DB, ISO-8601 UTC trong API |
| ID | UUID v7 dạng string, không tự parse thành number |
| Null | Dùng `null`, không dùng `undefined` trong payload API |
| Import | Tuyệt đối qua alias `@/`, không `../../..` quá 2 cấp |

---

## 6. Quy tắc Database & PostGIS

1. Mọi bảng có `id uuid primary key`, `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()` (trigger cập nhật).
2. Xóa mềm bằng `deleted_at timestamptz`; query public **luôn** lọc `deleted_at is null`.
3. Không xóa cứng dữ liệu thuộc `partners`, `properties`, `listings`, `leads`, `audit_logs`.
4. Migration viết tay cho PostGIS/FTS; không để ORM tự sinh các cột hình học.
5. Tên cột `snake_case`; tên bảng số nhiều.
6. Enum database đặt tên `<table>_<column>_enum`, giá trị `SCREAMING_SNAKE_CASE`.
7. Index đặt tên: `idx_<table>_<columns>`, unique: `uq_<table>_<columns>`, partial: thêm hậu tố điều kiện.
8. Mọi cột tọa độ dùng `geography(Point, 4326)`; khoảng cách tính bằng `ST_DWithin`/`ST_Distance` trên geography để ra mét.
9. Truy vấn không gian phải có index GiST; không viết `ST_Distance(...) < 50` trần vì sẽ full scan.
10. Không lưu số điện thoại dạng plaintext trong bất kỳ bảng nào. Chỉ lưu `phone_hash` (HMAC-SHA256 + pepper) để so trùng và `phone_encrypted` (AES-256-GCM) để hiển thị khi được phép.
11. `audit_logs` là append-only: trigger chặn `UPDATE`/`DELETE`; có chuỗi `prev_hash`/`entry_hash`.
12. Seed dữ liệu Cần Thơ (địa giới, landmark, vài tài sản mẫu) phải idempotent và chỉ chạy ở môi trường dev/staging.

---

## 7. Quy tắc API & DTO

- Base path: `/api/v1`. Public: `/api/v1/public/*`. Nội bộ: `/api/v1/internal/*`.
- Auth nội bộ: HttpOnly cookie (`access_token` 15 phút, `refresh_token` 7 ngày, rotation + reuse detection) + CSRF double-submit. Không lưu token trong `localStorage`.
- Mọi input validate bằng Zod pipe; mọi output validate bằng Zod schema ở môi trường `test`/`staging` (fail fast nếu lệch DTO).
- Response thành công: `{ "data": ..., "meta": ... }`. Lỗi: `{ "error": { "code", "message", "details", "requestId" } }`.
- Phân trang: `page` (1-based), `pageSize` (mặc định 20, tối đa 100), trả `meta.total`, `meta.totalPages`.
- Không trả `null` cho field không tồn tại; dùng bỏ hẳn field hoặc `null` có chủ đích và ghi trong DTO.
- Mọi endpoint public có rate limit riêng; endpoint tạo lead có idempotency key và honeypot.
- OpenAPI là hợp đồng: mọi thay đổi breaking phải tăng version và cập nhật `packages/api-client` trong cùng PR.

**Checklist DTO public — phải trả lời "không" cho tất cả:**

- [ ] Có `exact_address` hoặc số nhà cụ thể?
- [ ] Có `exact_lat`/`exact_lng`?
- [ ] Có số điện thoại nào của owner/broker/partner?
- [ ] Có `commission_rate`/`commission_months`?
- [ ] Có `partner_id`, tên chủ nhà, ghi chú nội bộ?
- [ ] Có URL giấy tờ pháp lý chưa ký?
- [ ] Có `phone_hash`/`phone_encrypted`?
- [ ] Có `created_by`/`verified_by` (ID nhân sự)?

---

## 8. Quy tắc bảo mật vận hành

1. **Least privilege:** role mặc định của nhân sự mới là `SUPPLY_COLLECTOR`, không bao giờ auto `ADMIN`.
2. **Tách nhiệm vụ:** người tạo ≠ người duyệt ≠ người xóa. Super Admin không được tự cấp quyền Super Admin cho người khác mà không có xác nhận 2FA lại.
3. **2FA:** bắt buộc với `ADMIN`, `SUPER_ADMIN`, `MODERATOR`; khuyến nghị với `CONTACT_OPERATOR`.
4. **Phiên:** refresh token lưu hash; phát hiện reuse → thu hồi toàn bộ family + ghi audit + cảnh báo.
5. **PII trong log:** mask số điện thoại (`0909***123`), không log địa chỉ thật, không log token, không log header `Cookie`.
6. **Upload:** presigned URL, giới hạn MIME + dung lượng, kiểm tra magic bytes, strip EXIF/GPS, virus scan (ClamAV ở Phase 4).
7. **Signed URL:** thời hạn tối đa 300 giây, chỉ cho `private-docs-bucket`, mỗi lần truy cập ghi audit.
8. **Headers:** HSTS, CSP strict, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` tối thiểu.
9. **CORS:** chỉ origin của `web` và `admin`; không dùng `*` với credentials.
10. **Secrets:** chỉ trong env/secret manager; không commit; không đưa vào bundle frontend. Biến public phải có tiền tố `NEXT_PUBLIC_` và không chứa bí mật.

---

## 9. Quy tắc Media

1. Mọi ảnh public phải qua pipeline: strip metadata → resize → watermark → encode WebP/AVIF → upload R2 public → ghi `media_assets`.
2. Kích thước chuẩn: `thumb` 400px (cạnh dài), `detail` 1200px, `og` 1200×630. Video review dọc: 720×1280, H.264/AAC, tối đa 60 giây.
3. Watermark: logo + domain, góc dưới phải, opacity 0.55, không che chủ thể; áp dụng cho cả video (overlay tĩnh).
4. Giấy tờ pháp lý, CCCD, hợp đồng ký gửi: **tuyệt đối** `is_private = true`, bucket private, không watermark, không index.
5. Không bao giờ trả `storage_key` nội bộ ra public; chỉ trả URL CDN đã build.
6. Job media phải idempotent theo `media_asset_id + variant`; retry tối đa 3 lần với backoff; thất bại ghi `status = FAILED` + lý do.

---

## 10. Quy tắc Frontend

1. Mobile-first; breakpoint Tailwind chuẩn (`sm 640`, `md 768`, `lg 1024`, `xl 1280`).
2. `apps/web`: Server Component mặc định; Client Component chỉ khi cần tương tác. SEO bắt buộc: metadata động, canonical, Open Graph, JSON-LD `RealEstateListing` **không chứa PII**.
3. `apps/admin`: SPA, lazy route, bảng dữ liệu ảo hóa khi > 100 dòng, form nhập liệu dùng được bằng một tay trên mobile.
4. Không hardcode text tiếng Việt rải rác; tập trung ở `apps/*/src/i18n` khi cần đa ngôn ngữ.
5. Mọi trạng thái loading/empty/error phải có UI tương ứng. Không hiển thị số điện thoại ở bất kỳ đâu trong `apps/web`.
6. Hình ảnh dùng `next/image` với `sizes` hợp lý; video dùng `preload="none"` + poster.

---

## 11. Kiểm thử bắt buộc

| Loại | Phạm vi | Bắt buộc cho |
|---|---|---|
| Unit | Hàm thuần: geo, phone, slug, price formatting, policy | Mọi PR |
| Integration | Service + DB thật (testcontainers PostGIS) | Module có ghi dữ liệu |
| Security DTO | Quét payload public tìm khóa cấm, kiểm tra khoảng cách obfuscation | Mọi thay đổi DTO/listing |
| Authorization | Ma trận role × action + resource ownership | Mọi thay đổi guard/policy |
| E2E | Luồng: xem tin → tạo lead → claim → reveal → đóng lead | Phase 6 |
| Migration | Up/down trên DB trống + DB có dữ liệu mẫu | Mọi migration |

Test bảo mật **không được** bị skip bằng `.skip` hoặc `xit`.

---

## 12. Definition of Done (DoD)

Một task chỉ được tick `[x]` khi:

1. Code chạy được, không có `any`, không có `@ts-ignore`.
2. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:security` đều pass.
3. Có test cho hành vi mới; test bảo mật liên quan được cập nhật.
4. Không rò rỉ khóa cấm trong bất kỳ response public nào.
5. Tài liệu tương ứng được cập nhật (schema → `03`, quyết định → `04`, nghiệp vụ → `01`).
6. `docs/AGENT_PROGRESS.md` được cập nhật đầy đủ.
7. Không còn `TODO`, `FIXME`, `console.log` trong code gửi đi.
8. Commit message rõ ràng, tách biệt theo module.

---

## 13. Lệnh chuẩn của dự án

| Lệnh | Ý nghĩa |
|---|---|
| `pnpm install` | Cài dependency toàn monorepo |
| `pnpm dev` | Chạy song song web, admin, api, worker qua Turborepo |
| `pnpm dev:api` | Chỉ chạy API |
| `pnpm dev:web` | Chỉ chạy web |
| `pnpm dev:admin` | Chỉ chạy admin |
| `pnpm build` | Build toàn bộ |
| `pnpm lint` | ESLint toàn monorepo |
| `pnpm typecheck` | `tsc --noEmit` toàn monorepo |
| `pnpm test` | Unit + integration |
| `pnpm test:security` | Bộ test bảo mật DTO/authorization/obfuscation |
| `pnpm db:generate` | Sinh migration từ Drizzle schema |
| `pnpm db:migrate` | Chạy migration |
| `pnpm db:seed` | Seed dữ liệu dev (Cần Thơ) |
| `pnpm openapi:generate` | Xuất OpenAPI từ NestJS |
| `pnpm api-client:generate` | Sinh SDK vào `packages/api-client` |
| `docker compose up -d` | Khởi động PostGIS + Redis + MinIO (dev) |

---

## 14. Git & Commit

- Nhánh: `main` (ổn định), `feat/<phase>-<slug>`, `fix/<slug>`, `docs/<slug>`.
- Commit theo Conventional Commits: `feat(api): add claim lead endpoint`, `docs(adr): record ADR-004`.
- Không commit `.env`, file media, `node_modules`, `dist`, `.next`.
- Mỗi commit phải build được. Không commit code chết hoặc test bị skip.

---

## 15. Cập nhật tài liệu

| Thay đổi | Tệp phải cập nhật |
|---|---|
| Thêm/sửa bảng, cột, index | `docs/03-database-and-api-design.md` + migration |
| Thêm/sửa endpoint, DTO | `docs/03-database-and-api-design.md` + OpenAPI |
| Thêm/sửa quy tắc nghiệp vụ | `docs/01-system-overview-and-business-rules.md` |
| Thay đổi bảo mật, hạ tầng, pipeline | `docs/02-system-architecture-and-security.md` |
| Quyết định kiến trúc mới/đảo ngược | `docs/04-adr-decisions.md` (ADR mới, không sửa ADR cũ) |
| Bất kỳ phiên nào | `docs/AGENT_PROGRESS.md` |

Nguyên tắc: **tài liệu đi trước hoặc cùng lúc với code**, không bao giờ đi sau quá một phiên.

---

## 16. Khi nào phải dừng lại và hỏi con người

Dừng ngay, không tự quyết, khi:

1. Yêu cầu mâu thuẫn với 6 luật cấm.
2. Cần thay đổi schema làm mất dữ liệu hoặc phá vỡ API public.
3. Cần thêm dịch vụ trả phí hoặc thay đổi nhà cung cấp hạ tầng.
4. Phát hiện dữ liệu nhạy cảm đã bị rò rỉ trong code/log/commit.
5. Không rõ quy tắc nghiệp vụ (ví dụ: hoa hồng bên nào chịu phí).
6. Task vượt quá phạm vi một Phase hoặc ước tính > 1 phiên.
7. Tài liệu và code mâu thuẫn mà không rõ bên nào đúng.

Khi hỏi, trình bày: bối cảnh, 2–3 phương án, khuyến nghị, hệ quả bảo mật của từng phương án.

---

## 17. Checklist nhanh trước khi kết thúc phiên

```
[ ] Đã đọc docs/AGENT_PROGRESS.md và 5 tệp tài liệu còn lại
[ ] Task nằm đúng Phase, đúng module
[ ] Không có any / @ts-ignore / TODO / console.log
[ ] Không có khóa cấm trong DTO public
[ ] PostGIS dùng (lng, lat) đúng thứ tự
[ ] Không có self-approval
[ ] Contact reveal có claim + audit log
[ ] Đã chạy lint / typecheck / test / test:security
[ ] Đã cập nhật tài liệu liên quan
[ ] Đã ghi nhật ký + nhiệm vụ phiên sau vào AGENT_PROGRESS.md
```

---

## 18. Lời thề của Agent

> Tôi không tối ưu cho việc "xong nhanh". Tôi tối ưu cho việc **không rò rỉ dữ liệu**, **không phá kiến trúc**, và **phiên sau có thể tiếp tục mà không cần hỏi lại**. Khi không chắc, tôi dừng và hỏi. Khi làm, tôi làm đến cuối, không để placeholder.
