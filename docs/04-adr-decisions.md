# 04 — Architecture Decision Records (ADR)

> **Phiên bản:** 1.0.0 — 17/11/2026
> **Trạng thái:** 9 ADR đã được chấp thuận cho Phase 0 → 6
> **Quy tắc:** ADR đã chốt **không được sửa nội dung**. Quyết định mới phải tạo ADR mới và ghi `Supersedes: ADR-00X`.

---

## Mục lục

| Mã                                                                                             | Tiêu đề                                                                 | Trạng thái | Ngày       |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------- | ---------- |
| [ADR-001](#adr-001--modular-monolith-nestjs--monorepo-thay-vì-microservices)                   | Modular Monolith (NestJS) + Monorepo thay vì Microservices/BaaS         | Accepted   | 17/11/2026 |
| [ADR-002](#adr-002--tách-appsweb-nextjs-ssr-và-appsadmin-spa)                                  | Tách `apps/web` (Next.js SSR) và `apps/admin` (SPA)                     | Accepted   | 17/11/2026 |
| [ADR-003](#adr-003--postgresql--postgis--fts-làm-lưu-trữ-và-tìm-kiếm-hợp-nhất)                 | PostgreSQL + PostGIS + FTS làm lưu trữ/tìm kiếm hợp nhất                | Accepted   | 17/11/2026 |
| [ADR-004](#adr-004--bảo-vệ-nguồn-hàng-bằng-tách-bảng-nhạy-cảm-làm-lệch-tọa-độ-và-claim--audit) | Bảo vệ nguồn hàng: tách bảng nhạy cảm, làm lệch tọa độ, Claim + Audit   | Accepted   | 17/11/2026 |
| [ADR-005](#adr-005--phân-cấp-property--propertyunit--listing)                                  | Phân cấp `Property` → `PropertyUnit` → `Listing`                        | Accepted   | 17/11/2026 |
| [ADR-006](#adr-006--map-tile-miễn-phí-qua-biến-môi-trường-thay-vì-khóa-cứng-nhà-cung-cấp)      | Map tile miễn phí qua biến môi trường thay vì khóa cứng nhà cung cấp    | Accepted   | 17/11/2026 |
| [ADR-007](#adr-007--tự-xử-lý-media-bằng-sharp-trong-worker-thay-vì-cloudflare-images)          | Tự xử lý media bằng `sharp` trong worker thay vì Cloudflare Images      | Accepted   | 17/11/2026 |
| [ADR-008](#adr-008--hóa-đơn-điện-tử-ngoài-phạm-vi-giai-đoạn-12)                                | Hóa đơn điện tử ngoài phạm vi giai đoạn 1–2                             | Accepted   | 17/11/2026 |
| [ADR-009](#adr-009--mô-hình-hoa-hồng-linh-hoạt-theo-commission_type-và-commission_value)       | Mô hình hoa hồng linh hoạt theo `commission_type` và `commission_value` | Accepted   | 17/11/2026 |

---

## ADR-001 — Modular Monolith (NestJS) + Monorepo thay vì Microservices

| Trường               | Giá trị                        |
| -------------------- | ------------------------------ |
| **Mã**               | ADR-001                        |
| **Ngày**             | 17/11/2026                     |
| **Người quyết định** | Principal Architect, Tech Lead |
| **Trạng thái**       | Accepted                       |
| **Supersedes**       | —                              |
| **Liên quan**        | ADR-002, ADR-003               |

### Bối cảnh

Dự án khởi đầu với đội ngũ nhỏ (1–3 kỹ sư), ngân sách hạ tầng hạn chế, thị trường Cần Thơ cần ra sản phẩm trong 3–4 tháng. Miền nghiệp vụ có 10 module rõ ràng nhưng **liên kết chặt**: listing cần property, property cần partner, lead cần listing, moderation cần listing + audit. Dữ liệu giao dịch đòi hỏi tính nhất quán (claim lead, approve listing, reveal contact).

Ba lựa chọn được cân nhắc:

1. **Microservices** (auth service, listing service, lead service, media service) với API gateway, message bus, saga.
2. **Backend-as-a-Service thuần** (Supabase/Firebase + logic client) không có backend riêng.
3. **Modular Monolith** trong monorepo, một API deployable, module hóa theo domain, worker tách process.

### Quyết định

Chọn **Modular Monolith**:

- Một `apps/api` NestJS, module hóa theo domain (`auth`, `users`, `partners`, `properties`, `listings`, `landmarks`, `leads`, `moderation`, `media`, `audit`, `geo`, `search`, `health`).
- Một monorepo pnpm + Turborepo chứa `apps/web`, `apps/admin`, `apps/api`, `packages/*`.
- Worker chạy **cùng codebase, khác entrypoint** (`worker.ts`), deploy như process riêng; không tạo `apps/worker` độc lập.
- Ranh giới module được cưỡng chế bằng: import rule ESLint, module chỉ export service, cross-module gọi qua service, không query bảng của module khác.
- Khi cần tách: module đã có ranh giới rõ, có thể trích thành service mà không viết lại nghiệp vụ.

### Lý do

**So với Microservices:**

| Tiêu chí                    | Modular Monolith                         | Microservices                                       |
| --------------------------- | ---------------------------------------- | --------------------------------------------------- |
| Thời gian ra sản phẩm       | 3–4 tháng                                | 8–12 tháng                                          |
| Độ phức tạp vận hành        | 1 API + 1 worker + DB + Redis            | 5+ service, gateway, service mesh, tracing phân tán |
| Nhất quán dữ liệu           | Transaction ACID trong 1 DB              | Saga/outbox, eventual consistency                   |
| Chi phí hạ tầng giai đoạn 1 | Thấp                                     | Cao gấp 3–5 lần                                     |
| Debug luồng lead → reveal   | Một stack trace                          | Phải ghép trace nhiều service                       |
| Ranh giới domain            | Module + review                          | Network boundary cứng                               |
| Scale                       | Scale ngang toàn API; worker scale riêng | Scale từng service                                  |

Với khối lượng dự kiến 5.000–20.000 tin và 1.000–5.000 lead/tháng trong năm đầu, một PostgreSQL + 2 replica API là quá đủ. Microservices sẽ tối ưu cho vấn đề chưa tồn tại.

**So với BaaS thuần:**

- BaaS không cho phép kiểm soát chặt DTO allow-list, transaction claim lead, audit hash chain, watermark pipeline.
- Logic bảo vệ nguồn hàng là lợi thế cạnh tranh; không thể phó mặc cho Row Level Security đơn giản.
- BaaS khóa nhà cung cấp; khó triển khai tại Việt Nam với yêu cầu dữ liệu nội địa (nếu có).

**Vì sao worker trong `apps/api` thay vì `apps/worker`:**

- Dùng chung domain service, transaction manager, schema, config.
- Tránh import chéo giữa hai app (vi phạm hướng phụ thuộc monorepo).
- Vẫn scale độc lập bằng command khác nhau trong cùng image.
- Khi worker cần tách hẳn (Phase 5+), chỉ cần tạo app mới import `packages/*`, không đổi nghiệp vụ.

### Hệ quả

**Tích cực:**

- Một transaction cho claim lead + audit + activity, đảm bảo không rò rỉ khi audit lỗi.
- Một schema, một nguồn type, một OpenAPI.
- Onboarding nhanh; một lệnh `pnpm dev`.
- Chi phí hạ tầng thấp; dễ backup/phục hồi.

**Tiêu cực:**

- Rủi ro "big ball of mud" nếu không kỷ luật module. Giảm thiểu bằng ESLint boundary, review checklist, test kiến trúc.
- Một deploy ảnh hưởng toàn bộ API. Giảm thiểu bằng blue/green, health check, rollback nhanh.
- Không scale riêng module; phải scale cả API. Chấp nhận ở giai đoạn 1.
- Một DB là single point of failure; giảm thiểu bằng replica, PITR, backup khác region.

**Trung tính:**

- Có thể tách module thành service sau mà không đổi hợp đồng API.
- Worker tách process giúp cô lập tải nén ảnh khỏi HTTP.

### Phương án bị loại

1. **Microservices ngay từ đầu:** loại vì chi phí và độ phức tạp vượt xa nhu cầu; chưa có team đủ lớn để vận hành.
2. **BaaS + Edge Functions:** loại vì không đáp ứng yêu cầu bảo mật/audit/transaction và khóa nhà cung cấp.
3. **Monolith không module hóa:** loại vì sẽ không tách được và khó cưỡng chế bảo mật theo domain.
4. **`apps/worker` riêng:** loại vì lặp logic và tạo phụ thuộc chéo app; giữ worker process.

### Điều kiện xem lại

Xem lại khi đạt **một** trong các ngưỡng:

- > 50.000 tin PUBLISHED hoặc > 50.000 lead/tháng.
- Một module cần scale gấp 5 lần phần còn lại (ví dụ media).
- Thời gian deploy > 30 phút hoặc tần suất deploy > 20 lần/tuần.
- Team > 12 kỹ sư với ≥ 4 team độc lập.

### Ghi chú triển khai

- `apps/api` có 2 entrypoint: `main.ts` (HTTP) và `worker.ts` (BullMQ + cron).
- Docker image dùng chung; command khác nhau; biến `WORKER_ROLE` (`media` | `cron`) điều hướng job.
- ESLint `no-restricted-imports` chặn `packages/*` import `apps/*` và chặn module A import repository module B.

---

## ADR-002 — Tách `apps/web` (Next.js SSR) và `apps/admin` (SPA)

| Trường               | Giá trị                            |
| -------------------- | ---------------------------------- |
| **Mã**               | ADR-002                            |
| **Ngày**             | 17/11/2026                         |
| **Người quyết định** | Principal Architect, Frontend Lead |
| **Trạng thái**       | Accepted                           |
| **Supersedes**       | —                                  |
| **Liên quan**        | ADR-001                            |

### Bối cảnh

Hai nhóm người dùng có nhu cầu trái ngược:

- **Khách tìm phòng:** cần tải nhanh trên 4G, SEO tốt (Google là kênh chính), chia sẻ link Zalo/Facebook, xem ảnh/video dọc, bản đồ.
- **Nhân viên nội bộ:** cần CRM phức tạp, form nhập liệu nhiều bước trên điện thoại, bảng dữ liệu lớn, upload ảnh, thao tác nhanh, không cần SEO.

Nếu dùng chung một Next.js app:

- Bundle admin (bảng, form, editor) làm nặng bundle public.
- Auth cookie admin và public lẫn nhau, tăng bề mặt tấn công.
- Deploy admin ảnh hưởng public và ngược lại.
- Khó áp CSP khác nhau.

### Quyết định

- **`apps/web`:** Next.js App Router + React Server Components + Tailwind + shadcn/ui + Motion + TanStack Query (chỉ cho phần tương tác). Render SSR/ISR, metadata động, sitemap, JSON-LD.
- **`apps/admin`:** React 19 + Vite SPA + Tailwind + shadcn/ui + TanStack Query + TanStack Router (hoặc React Router). Deploy static lên Cloudflare Pages, bảo vệ bằng Cloudflare Access + JWT API.
- Hai app **không chia sẻ component UI nghiệp vụ**; chỉ chia sẻ `packages/api-client`, `packages/validation`, `packages/shared-types`, `packages/config`.
- Domain tách biệt: `www.domain.com` (web) và `admin.domain.com` (admin).
- API dùng chung, phân vùng `/public` và `/internal`, cookie `__Host-` gắn với host API.

### Lý do

| Tiêu chí           | Web (Next.js)                      | Admin (Vite SPA)               |
| ------------------ | ---------------------------------- | ------------------------------ |
| SEO                | SSR/ISR, metadata, sitemap         | Không cần                      |
| Tốc độ tải khách   | RSC, streaming, image optimization | Không ưu tiên                  |
| Tương tác phức tạp | Hạn chế (form lead)                | Rất nhiều (bảng, form, upload) |
| Bundle             | Nhỏ, tối ưu theo route             | Lớn hơn, chấp nhận (nội bộ)    |
| Deploy             | Node/Edge runtime                  | Static CDN                     |
| Bảo mật            | Public, CSP chặt                   | Cloudflare Access + cookie     |
| Build time         | Chậm hơn                           | Nhanh                          |

**Vì sao không dùng Next.js cho admin:**

- Admin là SPA thuần, không cần SSR; Vite build nhanh hơn, HMR tốt hơn.
- Deploy static đơn giản, không cần Node runtime.
- Tránh rò rỉ logic admin vào bundle public.
- Cloudflare Access bảo vệ ở biên trước khi tải app.

**Vì sao không dùng Vite cho web:**

- SEO là kênh thu hút chính; CSR sẽ mất thứ hạng.
- Cần ISR cho trang chi tiết/tin, sitemap động.
- Cần tối ưu ảnh, streaming, metadata.

### Hệ quả

**Tích cực:**

- Mỗi app tối ưu cho mục tiêu riêng.
- Bảo mật tách biệt: admin có thêm lớp Cloudflare Access.
- Deploy độc lập; rollback độc lập.
- CSP riêng: web chặt cho public, admin chặt hơn (không inline).

**Tiêu cực:**

- Hai bộ dependency, hai pipeline build.
- Không tái sử dụng component UI trực tiếp; phải chấp nhận trùng lặp có kiểm soát.
- Cần discipline để đồng bộ design token qua `packages/config/tailwind`.

**Trung tính:**

- Có thể chia sẻ hook/utility thuần qua package mới nếu thực sự cần, nhưng không chia sẻ component.

### Phương án bị loại

1. **Một Next.js app cho cả web + admin:** loại vì bundle, bảo mật, deploy.
2. **Admin dùng Retool/Appsmith:** loại vì không kiểm soát UX nhập liệu thực địa, upload ảnh, watermark preview; chi phí license.
3. **Web dùng Astro:** cân nhắc nhưng hệ sinh thái React component (shadcn, Motion, TanStack) và nhu cầu tương tác bản đồ khiến Next.js phù hợp hơn.
4. **Web dùng Remix:** tương đương về khả năng; chọn Next.js vì hệ sinh thái và kinh nghiệm team.

### Điều kiện xem lại

- Nếu admin cần SSO doanh nghiệp phức tạp hoặc render PDF phía server → có thể thêm BFF.
- Nếu web cần realtime chat → thêm service riêng, không nhồi vào Next.js.

### Ghi chú triển khai

- `apps/web` dùng `output: 'standalone'` nếu self-host; hoặc Vercel/Cloudflare.
- `apps/admin` build ra `dist/`, deploy Cloudflare Pages; biến `VITE_API_URL`.
- API CORS allow-list đúng hai origin; `credentials: true`.
- Cookie `__Host-` yêu cầu HTTPS; local dùng `localhost` với `Secure` được trình duyệt chấp nhận cho `localhost`.

---

## ADR-003 — PostgreSQL + PostGIS + FTS làm lưu trữ và tìm kiếm hợp nhất

| Trường               | Giá trị                           |
| -------------------- | --------------------------------- |
| **Mã**               | ADR-003                           |
| **Ngày**             | 17/11/2026                        |
| **Người quyết định** | Principal Architect, Backend Lead |
| **Trạng thái**       | Accepted                          |
| **Supersedes**       | —                                 |
| **Liên quan**        | ADR-001, ADR-005                  |

### Bối cảnh

Hệ thống cần đồng thời:

1. Dữ liệu quan hệ chặt (property → unit → listing → lead) với transaction.
2. Truy vấn không gian: tìm tin trong bán kính 1–5km quanh trường/chợ; chống trùng trong 50m.
3. Tìm kiếm văn bản tiếng Việt có dấu/không dấu: "phòng trọ gần đh y dược", "ktx ninh kiều".
4. Lọc đa chiều: giá, diện tích, tiện ích, hướng, pháp lý.
5. Ngân sách nhỏ, đội ngũ nhỏ, không muốn vận hành nhiều hệ thống.

Các lựa chọn:

1. PostgreSQL + PostGIS + FTS (unaccent + pg_trgm).
2. PostgreSQL + Elasticsearch/Meilisearch/OpenSearch cho search.
3. MongoDB + geospatial index + Atlas Search.
4. MySQL + Elasticsearch.

### Quyết định

Dùng **PostgreSQL 16 + PostGIS 3.4** làm nguồn dữ liệu duy nhất và **FTS tích hợp** (`tsvector` generated column + `unaccent` + `pg_trgm`) cho tìm kiếm giai đoạn 1–2. Không thêm search engine riêng.

- ORM: **Drizzle ORM**, schema TypeScript, migration SQL viết tay cho PostGIS/FTS.
- Index: GiST cho hình học, GIN cho `tsvector`, `pg_trgm`, `jsonb`, array.
- Tìm quanh landmark: `ST_DWithin(public_location, landmark.location, radius)`.
- Chống trùng: `ST_DWithin(exact_location, point, 50)` + `phone_hash`.
- Cache Redis cho truy vấn lặp lại; ISR ở Next.js.

### Lý do

**Vì sao không Elasticsearch/Meilisearch ngay:**

| Tiêu chí                             | Postgres FTS                         | Search engine riêng                  |
| ------------------------------------ | ------------------------------------ | ------------------------------------ |
| Số hệ thống phải vận hành            | 1                                    | 2 (+ sync pipeline)                  |
| Đồng bộ dữ liệu                      | Tức thời, cùng transaction           | Phải CDC/outbox, có độ trễ           |
| Nhất quán khi listing đổi trạng thái | Tức thời                             | Có thể lệch (tin archived vẫn hiện)  |
| Chi phí                              | 0 thêm                               | +$20–100/tháng + công vận hành       |
| Tiếng Việt                           | `unaccent` + `simple` đủ cho nhu cầu | Tốt hơn, nhưng cần cấu hình analyzer |
| Geo + filter + FTS cùng lúc          | Một query, một index plan            | Phải phân tán query hoặc lọc sau     |
| Scale                                | Đủ đến hàng trăm nghìn tin           | Cần khi hàng triệu tin               |

Với quy mô 5.000–50.000 tin, Postgres FTS đáp ứng tốt. Vấn đề lớn nhất của sàn bất động sản không phải tốc độ search mà là **dữ liệu đúng và còn hạn** — Postgres cho phép kiểm soát điều đó trong cùng transaction.

**Vì sao không MongoDB:**

- Cần transaction nhiều bảng (claim + audit + activity) và ràng buộc FK.
- PostGIS mạnh hơn geospatial index của MongoDB cho khoảng cách chính xác và polygon.
- Báo cáo/aggregate phức tạp thuận lợi hơn với SQL.

**Vì sao Drizzle thay vì Prisma:**

- Hỗ trợ cột `geography`/`geometry` và raw SQL tốt hơn; không cần custom migration phức tạp cho PostGIS.
- Type inference gần SQL, ít magic.
- Prisma vẫn là lựa chọn dự phòng; nếu đổi phải ghi ADR mới.

### Hệ quả

**Tích cực:**

- Một nguồn sự thật; không có độ trễ đồng bộ search.
- Transaction bao trùm trạng thái listing + search vector.
- Backup/phục hồi đơn giản.
- Chi phí thấp.

**Tiêu cực:**

- FTS tiếng Việt chưa hoàn hảo (từ ghép, viết tắt, teencode). Giảm thiểu bằng `unaccent`, `pg_trgm`, bảng synonym ở tầng ứng dụng, và fallback `ILIKE`.
- Query phức tạp có thể chậm nếu thiếu index hoặc filter không chọn lọc. Giảm thiểu bằng `EXPLAIN`, index composite, giới hạn filter.
- Không hỗ trợ facet counting nâng cao như Elasticsearch. Chấp nhận ở giai đoạn 1; tính facet bằng query nhóm riêng.
- Viết migration PostGIS/FTS thủ công; cần test kỹ.

**Trung tính:**

- Khi cần, có thể thêm Meilisearch làm **read model** cho search, vẫn giữ Postgres là nguồn chuẩn. Không đảo ngược ADR này, chỉ mở rộng.

### Phương án bị loại

1. **Elasticsearch ngay:** quá nặng, cần sync, tăng rủi ro tin cũ hiển thị.
2. **MongoDB:** thiếu FK/transaction phù hợp, PostGIS mạnh hơn.
3. **MySQL + Elasticsearch:** hai hệ thống, không có PostGIS.
4. **SQLite + FTS5:** không đủ cho multi-user, không có PostGIS.

### Điều kiện xem lại

- > 200.000 tin PUBLISHED hoặc p95 search > 1.500ms sau khi đã tối ưu index.
- Cần tìm kiếm ngữ nghĩa/AI (embedding) → thêm vector store hoặc `pgvector` (xem xét trước).
- Cần facet theo 10+ chiều với đếm chính xác → cân nhắc search engine read model.

### Ghi chú triển khai

- Extension bắt buộc: `postgis`, `pg_trgm`, `unaccent`, `citext`, `pgcrypto`.
- Generated column `search_vector` với trọng số A/B/C.
- `websearch_to_tsquery('simple', unaccent($1))`.
- `pg_trgm` cho autocomplete và typo.
- Query public luôn filter `status = 'PUBLISHED' AND deleted_at IS NULL AND expires_at > now()`.
- Read replica cho báo cáo/search nặng; primary cho ghi.

---

## ADR-004 — Bảo vệ nguồn hàng bằng tách bảng nhạy cảm, làm lệch tọa độ và Claim + Audit

| Trường               | Giá trị                                           |
| -------------------- | ------------------------------------------------- |
| **Mã**               | ADR-004                                           |
| **Ngày**             | 17/11/2026                                        |
| **Người quyết định** | Principal Architect, Product Owner, Security Lead |
| **Trạng thái**       | Accepted                                          |
| **Supersedes**       | —                                                 |
| **Liên quan**        | ADR-001, ADR-005                                  |

### Bối cảnh

Mô hình kinh doanh phụ thuộc vào việc **giữ chân nguồn hàng**. Nếu chủ nhà bị môi giới ngoài gọi trực tiếp, agency mất hoa hồng và uy tín. Các rủi ro cụ thể:

- SĐT chủ nhà bị scrape từ web → gọi làm phiền, chào giá thấp hơn.
- Địa chỉ chính xác + hình ảnh → đối thủ tìm đến nhà, chụp lại, đăng tin giả.
- Nhân viên nội bộ xấu bán danh sách SĐT.
- Đối thủ lấy ảnh, xóa watermark, đăng lại.
- Khách bị "câu" bởi tin giá thấp giả.

Đồng thời, khách cần đủ thông tin để quyết định: khu vực, khoảng cách tới trường, giá, diện tích, tiện ích, tình trạng phòng.

### Quyết định

Áp dụng **bốn lớp bảo vệ độc lập**:

1. **Tách dữ liệu nhạy cảm khỏi DTO public**
   - SĐT lưu `phone_hash` (HMAC-SHA256 + pepper) + `phone_encrypted` (AES-256-GCM); không plaintext.
   - Địa chỉ thật `exact_address` và tọa độ thật `exact_location` chỉ nằm trong bảng nội bộ.
   - Hoa hồng (`commission_rate`, `commission_months`) chỉ trong `partners`/`sale_listing_details`, không có trong bất kỳ DTO public.
   - Public DTO là allow-list viết tay; test CI quét khóa cấm + regex SĐT/email.

2. **Làm lệch tọa độ (Coordinate Obfuscation)**
   - `public_location` sinh từ `exact_location` với khoảng cách 100–200m, hướng ngẫu nhiên **deterministic** theo `HMAC(propertyId, salt)`.
   - `public_radius_m = 150`; UI hiển thị vòng tròn, không marker chính xác.
   - Không trả khoảng cách chính xác đến mét; làm tròn 100m.
   - Deterministic để không bị suy ra bằng trung bình nhiều lần gọi.

3. **Che địa chỉ**
   - `public_address` chỉ đường + phường + quận; không số nhà, số hẻm, số căn hộ.
   - `GET /internal/properties/:id` trả exact; public không bao giờ.

4. **Claim Lead + Audit bắt buộc để mở khóa**
   - SĐT/địa chỉ thật/hoa hồng chỉ trả qua `POST /internal/leads/:id/contact-reveal`.
   - Điều kiện: người gọi là `claimed_by`, claim còn hạn, trạng thái hợp lệ, có lý do ≥ 10 ký tự.
   - Ghi `audit_logs` + `contact_reveals` trong cùng transaction; audit lỗi → rollback, không trả số.
   - Rate limit 30/giờ, 200/ngày/người; vượt → 429 + cảnh báo.

5. **Watermark & private docs** (bổ trợ)
   - Mọi ảnh/video public qua pipeline watermark + strip EXIF GPS.
   - Giấy tờ pháp lý/CCCD/hợp đồng ở bucket private, signed URL ≤ 300s, audit mỗi lần đọc.

### Lý do

- **Tách bảng thay vì ẩn cột:** nếu để chung bảng và chỉ ẩn ở serializer, một lỗi `SELECT *` hoặc `...row` sẽ rò rỉ. Tách bảng + cột riêng tạo ranh giới vật lý; public query không được phép chạm.
- **Mã hóa thay vì chỉ hash:** cần hiển thị SĐT cho người có quyền; hash một chiều không đủ. AES-GCM cho phép giải mã có kiểm soát, hash để so trùng.
- **Làm lệch deterministic thay vì random mỗi request:** random mỗi request cho phép kẻ tấn công lấy trung bình 100 lần → suy ra vị trí thật. Deterministic giữ nguyên một điểm, không suy luận được.
- **Claim + audit thay vì phân quyền đơn thuần:** RBAC nói "operator được xem SĐT", nhưng không nói "xem của lead nào". Claim tạo quan hệ trách nhiệm cụ thể; audit tạo bằng chứng.
- **Watermark thay vì chặn tải:** không thể chặn hoàn toàn screenshot; watermark làm giảm giá trị ảnh bị đánh cắp và tăng khả năng truy vết.

### Hệ quả

**Tích cực:**

- Giảm mạnh rủi ro mất nguồn hàng — lợi thế cạnh tranh trực tiếp.
- Có bằng chứng khi tranh chấp hoa hồng ("ai đã xem SĐT, khi nào, lý do gì").
- Tuân thủ nguyên tắc tối thiểu hóa dữ liệu (Nghị định 13/2023/NĐ-CP).
- Nếu DB bị lộ, SĐT vẫn được mã hóa; kẻ tấn công cần thêm KMS key.

**Tiêu cực:**

- Khách không gọi trực tiếp được → phụ thuộc chất lượng xử lý lead. Bù lại bằng SLA 30 phút và phản hồi nhanh.
- Nhân viên mất thêm 1 bước claim trước khi gọi → tăng ma sát. Bù lại bằng UI một chạm, auto-claim khi mở lead được phân công.
- Tọa độ lệch có thể gây khó chịu cho khách muốn xem chính xác. Bù lại bằng mô tả khoảng cách tới landmark và địa chỉ đường.
- Chi phí mã hóa/giải mã và audit insert (advisory lock) làm chậm một số thao tác. Chấp nhận; đo và tối ưu nếu cần.
- Khó debug khi SĐT không hiển thị → cần log lý do từ chối rõ ràng.

**Trung tính:**

- Có thể mở "chế độ chủ nhà tự quản lý" sau này, nhưng vẫn giữ nguyên lớp bảo vệ.

### Phương án bị loại

1. **Chỉ ẩn ở serializer:** quá dễ rò rỉ qua `SELECT *`, log, error, admin export.
2. **Random tọa độ mỗi request:** bị tấn công thống kê; trải nghiệm bản đồ nhấp nháy.
3. **Ẩn hoàn toàn bản đồ:** giảm trải nghiệm; khách khó chọn khu vực.
4. **Hiển thị SĐT cho tất cả operator:** không kiểm soát được ai xem lead nào; không có audit.
5. **Chỉ dùng hash SĐT:** không thể hiển thị lại cho người có quyền.
6. **Lưu SĐT plaintext + mã hóa ở tầng ứng dụng khi trả:** DB vẫn là kho plaintext; rủi ro cao.

### Điều kiện xem lại

- Khi có cổng chủ nhà tự phục vụ: vẫn giữ nguyên, thêm consent rõ ràng.
- Khi mở tỉnh mới: salt và pepper phải tách theo môi trường, không dùng chung.
- Khi có yêu cầu pháp lý buộc cung cấp SĐT: quy trình có phê duyệt + audit, không thay đổi kiến trúc.

### Ghi chú triển khai

- `OBFUSCATION_SALT`, `PHONE_HASH_PEPPER`, `PII_ENCRYPTION_KEY` trong secret manager; không commit.
- Test bắt buộc: `dto-leak`, `obfuscation`, `contact-reveal`, `self-approval`, `media-private`.
- Dashboard: số lần reveal/ngày, top người reveal, tỷ lệ audit thành công (phải 100%).
- Cảnh báo tự động nếu một operator reveal > 20 lần/ngày hoặc một IP public scrape > 1.000 request/giờ.

---

## ADR-005 — Phân cấp Property → PropertyUnit → Listing

| Trường               | Giá trị                            |
| -------------------- | ---------------------------------- |
| **Mã**               | ADR-005                            |
| **Ngày**             | 17/11/2026                         |
| **Người quyết định** | Principal Architect, Product Owner |
| **Trạng thái**       | Accepted                           |
| **Supersedes**       | —                                  |
| **Liên quan**        | ADR-003, ADR-004                   |

### Bối cảnh

Một khu trọ thực tế tại Cần Thơ thường có:

- 1 địa chỉ, 1 chủ nhà.
- 8–20 phòng vật lý.
- 2–4 hạng phòng khác nhau: đơn 15m² giá 1,8 triệu; đôi 22m² giá 2,5 triệu; sleepbox 6m² giá 900k; có gác 3 triệu.
- Mỗi hạng có số phòng trống riêng, tiện ích riêng, giá điện/nước chung hoặc riêng.
- Có thể có 1 mặt bằng tầng trệt cho thuê kinh doanh.
- Có thể bán cả tòa nhà hoặc sang nhượng hợp đồng thuê.

Nếu mỗi hạng phòng là một listing độc lập:

- 3 hạng × 5 khu trọ = 15 tin trùng địa chỉ, gây nhiễu.
- Cập nhật giá phải sửa nhiều nơi.
- Không thể hiển thị "khu trọ này có 3 loại phòng" trên một trang.
- Chống trùng 50m sẽ chặn nhầm chính các tin của mình.

Nếu chỉ có một bảng `listings` chứa tất cả:

- Không mô hình hóa được nhiều hạng phòng.
- Không quản lý được tồn phòng theo hạng.
- Không tái sử dụng được thông tin chủ nhà/địa chỉ cho nhiều tin.

### Quyết định

Mô hình **ba tầng**:

```
Property (tài sản gốc: khu trọ, tòa nhà, căn nhà, mặt bằng)
  └── PropertyUnit (hạng phòng/đơn vị: đơn, đôi, sleepbox, studio, sàn...)
        └── Listing (tin đăng công khai: RENT hoặc SALE)
```

Quy tắc:

- `Property` giữ: địa chỉ thật, tọa độ thật/public, chủ sở hữu (partner), tổng số phòng, thông tin chung.
- `PropertyUnit` giữ: giá chuẩn, diện tích, sức chứa, tiện ích, tồn phòng, tiền điện/nước, nội thất.
- `Listing` giữ: tiêu đề, slug, mô tả, giá hiển thị, trạng thái duyệt, TTL, SEO; liên kết `property_id` + `unit_id`.
- `RENT` bắt buộc `unit_id`; `SALE` có thể chỉ trỏ `property_id` (bán cả tài sản) hoặc `unit_id` (bán một phần).
- Một `unit` chỉ có tối đa một `Listing RENT` đang hiệu lực (BR-03), nhưng có thể có nhiều bản DRAFT/ARCHIVED.
- Một `Property` có thể có nhiều `Listing` (mỗi hạng một tin, hoặc một tin tổng).
- `Listing` snapshot `public_address`, `public_location`, `area_m2`, `province_id` để tìm kiếm nhanh mà không join nặng; trigger/service đồng bộ khi property đổi.

### Lý do

**Vì sao không chỉ có `listings`:**

- Không thể biểu diễn "3 hạng phòng, mỗi hạng 4 phòng" mà không nhân bản.
- Không có nơi lưu tồn phòng theo hạng.
- Không tái sử dụng thông tin chủ nhà/địa chỉ.
- Chống trùng theo địa chỉ sẽ chặn nhầm.

**Vì sao không chỉ có `properties` + `listings` (không unit):**

- Giá và diện tích là thuộc tính của hạng phòng, không phải của cả khu trọ.
- Không thể hiển thị bảng giá nhiều hạng.
- Không thể quản lý "còn 2 phòng đơn, 1 phòng đôi".

**Vì sao không dùng bảng EAV (entity-attribute-value) cho thuộc tính:**

- Khó type-safe, khó index, khó validate.
- Bảng mở rộng 1-1 (`rental_listing_details`, `sale_listing_details`) rõ ràng hơn, cột có kiểu, index được.

**Vì sao snapshot dữ liệu lên Listing:**

- Tìm kiếm không phải join 3 bảng mỗi query.
- Listing là bản ghi lịch sử: nếu property đổi địa chỉ, tin cũ vẫn giữ địa chỉ tại thời điểm đăng (trừ khi chủ động cập nhật).
- Trigger đồng bộ đảm bảo không lệch khi property đổi.

### Hệ quả

**Tích cực:**

- Một khu trọ = một Property + nhiều Unit + một hoặc vài Listing; không nhân bản tin rác.
- Trang chi tiết khu trọ hiển thị bảng giá nhiều hạng, tồn phòng realtime.
- Cập nhật giá một lần ở Unit, tất cả listing tham chiếu đúng.
- Chống trùng 50m chỉ áp dụng cho Property, không chặn nhầm listing cùng khu.
- Hỗ trợ nhiều dòng sản phẩm: trọ, căn hộ, mặt bằng, mua bán.

**Tiêu cực:**

- Mô hình phức tạp hơn; UI admin phải quản lý 3 tầng.
- Cần trigger/service đồng bộ snapshot; nếu quên sẽ lệch.
- Query public phải join hoặc dùng snapshot đúng.
- Xóa property phải kiểm tra unit/listing liên quan.
- Báo cáo phải phân biệt "số property" và "số listing" — không được nhầm.

**Trung tính:**

- Có thể thêm `PropertyUnit` cho cả SALE (bán từng căn hộ trong tòa nhà).
- Có thể thêm bảng `property_amenities` chuẩn hóa sau nếu cần lọc phức tạp; hiện dùng `jsonb`.

### Phương án bị loại

1. **Chỉ `listings`, mỗi hạng một tin:** loại vì trùng lặp, nhiễu, khó cập nhật, khó chống trùng.
2. **Chỉ `properties` + `listings`, giá trên listing:** loại vì không quản lý được nhiều hạng, tồn phòng.
3. **EAV cho thuộc tính:** loại vì mất type-safety và hiệu năng.
4. **Mỗi phòng vật lý là một Unit:** quá chi tiết, tăng số bản ghi gấp 10–20 lần; chỉ cần theo hạng. Khi cần quản lý từng phòng (Phase 5), thêm bảng `unit_rooms` tham chiếu `property_units`, không đổi mô hình.
5. **Mỗi tòa nhà là một listing tổng, không có unit:** loại vì không thể hiển thị giá/tiện ích từng hạng.

### Điều kiện xem lại

- Khi cần quản lý từng phòng vật lý (hợp đồng, khách thuê, hóa đơn) → thêm `unit_rooms` và `tenants`, không đổi 3 tầng hiện tại.
- Khi cần bán từng căn hộ trong tòa nhà → dùng `unit_id` cho SALE (đã hỗ trợ).
- Khi có dự án lớn nhiều block/tòa → thêm `property_blocks` giữa Property và Unit.

### Ghi chú triển khai

- FK `listings.property_id` NOT NULL; `listings.unit_id` nullable nhưng CHECK cho RENT.
- Unique partial `uq_listings_active_rent_per_unit`.
- Trigger `sync_listing_public_location` (mục 7.1 của `03`) đồng bộ địa chỉ/tọa độ.
- UI admin: luồng tạo mới = Property → Units → Listing; cho phép tạo nhanh 1 unit mặc định nếu chỉ có một hạng.
- API: `GET /internal/properties/:id/units`, `POST /internal/properties/:id/units`.
- Public: `unitSummary` trong DTO chi tiết; không trả `total_room_count`/`available_room_count` chính xác, chỉ `available: boolean`.

---

## ADR-006 — Map tile miễn phí qua biến môi trường thay vì khóa cứng nhà cung cấp

| Trường               | Giá trị                                        |
| -------------------- | ---------------------------------------------- |
| **Mã**               | ADR-006                                        |
| **Ngày**             | 17/11/2026                                     |
| **Người quyết định** | Product Owner, Principal Architect             |
| **Trạng thái**       | Accepted                                       |
| **Supersedes**       | —                                              |
| **Liên quan**        | ADR-003, `02` mục 4.6.5, `03` bảng `landmarks` |

### Bối cảnh

Bản đồ là thành phần cốt lõi của cổng tìm kiếm (tìm quanh trường, bệnh viện, KDC). Các lựa chọn gồm Vietmap (trả phí, dữ liệu địa giới Việt Nam tốt), Google Maps (đắt, điều khoản hạn chế), OSM/OpenFreeMap (miễn phí, phủ tốt nhưng ít tên nội bộ). Giai đoạn 1 chưa có doanh thu để trả license.

### Quyết định

Dùng **MapLibre GL JS** với tile **OpenFreeMap/OpenStreetMap**; URL tile và style JSON chỉ đến từ `NEXT_PUBLIC_MAP_TILE_URL` và `NEXT_PUBLIC_MAP_STYLE_URL`. Tìm kiếm theo bán kính và theo địa danh dùng bảng `landmarks` nội bộ trên PostGIS, không phụ thuộc API geocoding bên ngoài.

### Lý do

- Chi phí 0 ở giai đoạn 1; không bị khóa hợp đồng.
- MapLibre là mã nguồn mở, không cần API key trên client.
- `landmarks` nội bộ cho kết quả chính xác theo nhu cầu thực tế ("gần ĐH Y Dược") tốt hơn geocoder tổng quát.
- Đổi sang Vietmap chỉ cần đổi biến môi trường + style JSON, không sửa component.

### Hệ quả

- **Tích cực:** không phụ thuộc nhà cung cấp, không lộ API key, kiểm soát được dữ liệu hiển thị.
- **Tiêu cực:** tile OSM có thể chậm hoặc thiếu tên hẻm mới; nếu lưu lượng lớn phải tự host tile hoặc trả phí.
- **Giảm thiểu:** cache tile ở CDN, giới hạn zoom mặc định 12–17, hiển thị attribution đúng ODbL.

### Phương án bị loại

| Phương án           | Lý do loại                                                                 |
| ------------------- | -------------------------------------------------------------------------- |
| Vietmap ngay từ đầu | Chi phí license khi chưa có doanh thu; chưa cần độ chi tiết đó             |
| Google Maps         | Giá cao, điều khoản cấm lưu tọa độ/derivative, xung đột với cache          |
| Leaflet             | Hai hệ projection/thư viện khác nhau làm tăng bề mặt lỗi; MapLibre đủ dùng |

### Điều kiện xem lại

- Có ≥ 5.000 lượt xem bản đồ/ngày và tile OSM bị chậm > 1s p95.
- Cần hiển thị địa giới hành chính cấp phường chính xác theo dữ liệu Việt Nam.
- Có ngân sách marketing cho bản đồ.

### Ghi chú triển khai

- Biến: `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_STYLE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION`.
- Component `apps/web/src/components/map/*` chỉ nhận props, không đọc hằng số nhà cung cấp.
- Test: render với hai style khác nhau, không có chuỗi `vietmap`/`mapbox` hardcode trong source.

---

## ADR-007 — Tự xử lý media bằng `sharp` trong worker thay vì Cloudflare Images

| Trường               | Giá trị                            |
| -------------------- | ---------------------------------- |
| **Mã**               | ADR-007                            |
| **Ngày**             | 17/11/2026                         |
| **Người quyết định** | Principal Architect, Product Owner |
| **Trạng thái**       | Accepted                           |
| **Supersedes**       | —                                  |
| **Liên quan**        | ADR-001, `02` mục 4.7–4.8          |

### Bối cảnh

Cần resize đa kích thước, chuyển WebP/AVIF, đóng watermark "TayDo Rental", tách tuyệt đối giấy tờ pháp lý sang bucket private. Cloudflare Images tính phí theo số ảnh lưu và số lần biến đổi, không kiểm soát được watermark động và không phù hợp với yêu cầu private bucket.

### Quyết định

Tự xử lý trong `worker.ts` bằng `sharp` (libvips): strip EXIF/GPS → resize `thumb` 400px, `detail` 1200px, `og` 1200×630 → encode WebP/AVIF → watermark → upload R2 qua S3 SDK. Local dùng MinIO cùng API, cùng tên bucket (`taydo-public-media`, `taydo-private-docs`).

### Lý do

- Kiểm soát hoàn toàn watermark, vị trí, opacity, ngưỡng chất lượng.
- Không phát sinh phí biến đổi; chi phí chỉ là CPU worker.
- Giấy tờ private không bao giờ đi qua dịch vụ ngoài.
- `sharp` xử lý ảnh 12MP trong ~200–400ms, đủ cho nhu cầu.

### Hệ quả

- **Tích cực:** chủ động pipeline, dễ thêm variant, dễ test idempotent theo `mediaAssetId + variant`.
- **Tiêu cực:** phải tự vận hành worker, theo dõi queue depth, retry; sharp là native dependency nên CI/Windows cần prebuilt binary.
- **Giảm thiểu:** retry 3 lần exponential; `status=FAILED` + `processing_error`; healthcheck worker; giới hạn concurrency 4.

### Phương án bị loại

| Phương án                   | Lý do loại                                       |
| --------------------------- | ------------------------------------------------ |
| Cloudflare Images           | Phí theo ảnh, không kiểm soát watermark/private  |
| ImageMagick CLI             | Chậm hơn, bề mặt lỗi shell injection, khó stream |
| Xử lý đồng bộ trong request | Tăng latency, dễ timeout, chặn API               |

### Điều kiện xem lại

- Queue `media.image` có backlog > 1.000 job kéo dài > 15 phút.
- Volume > 200.000 ảnh/tháng khiến chi phí CPU worker vượt phí dịch vụ.
- Cần CDN biến đổi ảnh on-the-fly theo thiết bị.

### Ghi chú triển khai

- Biến: `S3_*`, `MEDIA_VARIANT_*`, `MEDIA_WATERMARK_TEXT`.
- Test: ảnh có GPS → output không còn EXIF; public READY ⇒ `watermark_applied=true`; private không watermark.
- Job idempotent theo `media_asset_id + variant`; upload đè cùng key an toàn.

---

## ADR-008 — Hóa đơn điện tử ngoài phạm vi giai đoạn 1–2

| Trường               | Giá trị                |
| -------------------- | ---------------------- |
| **Mã**               | ADR-008                |
| **Ngày**             | 17/11/2026             |
| **Người quyết định** | Product Owner, Kế toán |
| **Trạng thái**       | Accepted               |
| **Supersedes**       | —                      |
| **Liên quan**        | ADR-009, `03` mục 10.4 |

### Bối cảnh

Phí môi giới là doanh thu của agency, về lý thuyết cần hóa đơn cho khách/chủ nhà. Tuy nhiên giai đoạn 1–2 chưa có pháp nhân vận hành ổn định, chưa có tích hợp nhà cung cấp hóa đơn điện tử, và số lượng giao dịch còn nhỏ.

### Quyết định

**Không** triển khai hóa đơn điện tử. Chỉ ghi nhận `expected_commission` và `actual_commission` trên lead khi chuyển `CLOSED_WON`; kế toán đối soát thủ công và xuất hóa đơn ngoài hệ thống nếu cần.

### Lý do

- Tránh tích hợp sớm với nhà cung cấp hóa đơn khi chưa rõ mẫu số, ký hiệu, cơ quan thuế.
- Dữ liệu hoa hồng đã đủ để đối soát và tính doanh thu nội bộ.
- Giảm phạm vi Phase 1–2 để tập trung vào chất lượng nguồn hàng.

### Hệ quả

- **Tích cực:** giảm phức tạp, không phụ thuộc dịch vụ ngoài, không rủi ro sai hóa đơn.
- **Tiêu cực:** kế toán phải làm thủ công; không có hóa đơn tự động gửi khách.
- **Giảm thiểu:** giữ `actual_commission` + audit đầy đủ để xuất báo cáo; thiết kế sẵn trường để tích hợp sau.

### Phương án bị loại

| Phương án       | Lý do loại                                       |
| --------------- | ------------------------------------------------ |
| Tích hợp ngay   | Chưa có pháp nhân/mẫu hóa đơn; thay đổi quy định |
| Xuất PDF tự chế | Không có giá trị pháp lý như hóa đơn điện tử     |

### Điều kiện xem lại

- Có ≥ 50 giao dịch/tháng cần hóa đơn.
- Có yêu cầu từ khách doanh nghiệp hoặc cơ quan thuế.
- Đã chọn nhà cung cấp hóa đơn điện tử được cấp phép.

### Ghi chú triển khai

- Không thêm bảng hóa đơn ở Phase 1.
- `leads.actual_commission` là nguồn duy nhất cho báo cáo doanh thu.
- Khi triển khai: thêm bảng `invoices` + `invoice_items`, không sửa `leads`.

---

## ADR-009 — Mô hình hoa hồng linh hoạt theo `commission_type` và `commission_value`

| Trường               | Giá trị                              |
| -------------------- | ------------------------------------ |
| **Mã**               | ADR-009                              |
| **Ngày**             | 17/11/2026                           |
| **Người quyết định** | Product Owner, Principal Architect   |
| **Trạng thái**       | Accepted                             |
| **Supersedes**       | —                                    |
| **Liên quan**        | ADR-008, `01` mục 4.3, `03` mục 10.4 |

### Bối cảnh

Bốn dòng sản phẩm có cách tính hoa hồng khác nhau: phòng trọ thường nửa tháng đầu, nhà nguyên căn một tháng, mặt bằng một tháng, sang nhượng phần trăm tổng giá. Mỗi chủ nhà có thể thương lượng riêng; cùng một chủ nhà có nhiều tài sản với mức khác nhau.

### Quyết định

Chuẩn hóa thành ba `commission_type` (`PERCENT_FIRST_MONTH`, `PERCENT_TOTAL`, `FIXED_AMOUNT`) + `commission_value` + `commission_min_amount`, cho phép override theo thứ tự: `sale_listing_details` → `properties` → `partners` → mặc định theo `property_category`.

### Lý do

- Một mô hình dữ liệu duy nhất phục vụ cả thuê và bán.
- Override theo tài sản giải quyết trường hợp cùng chủ nhà, nhiều mức hoa hồng.
- Snapshot `commission_basis` trên lead đảm bảo tranh chấp có căn cứ tại thời điểm claim.

### Hệ quả

- **Tích cực:** không hardcode; thêm dòng sản phẩm mới chỉ cần thêm cấu hình mặc định.
- **Tiêu cực:** logic phân giải phức tạp hơn; phải test đủ thứ tự override.
- **Giảm thiểu:** hàm thuần `resolveCommission()` trong `packages/validation` hoặc `packages/shared-types` + unit test bảng.

### Phương án bị loại

| Phương án                        | Lý do loại                                             |
| -------------------------------- | ------------------------------------------------------ |
| Chỉ `commission_rate` (%)        | Không biểu diễn được "nửa tháng tiền thuê" và sàn 500k |
| Cột riêng cho từng dòng sản phẩm | Nhân bản logic, khó mở rộng                            |
| Lưu % trên listing               | Mất tính nhất quán khi tái sử dụng unit                |

### Điều kiện xem lại

- Xuất hiện mô hình chia hoa hồng nhiều bên (co-brokerage) ở giai đoạn 1.
- Cần hoa hồng theo bậc (tiered) hoặc theo thời hạn hợp đồng phức tạp.

### Ghi chú triển khai

- Enum `commission_type_enum` dùng chung cho `partners`, `properties`, `sale_listing_details`.
- CHECK: `PERCENT_*` ⇒ 0–100; `FIXED_AMOUNT` ⇒ 0–5 tỷ.
- Unique/consistency: `(commission_type IS NULL) = (commission_value IS NULL)`.
- `leads.commission_basis` lưu snapshot `{ type, value, minAmount, baseAmount, source }`.

---

## Phụ lục — Mẫu ADR cho quyết định mới

Khi cần đưa ra quyết định kiến trúc mới, tạo mục theo mẫu sau (đánh số tiếp theo):

```markdown
## ADR-00X — Tiêu đề ngắn, mô tả quyết định

| Trường               | Giá trị                                                  |
| -------------------- | -------------------------------------------------------- |
| **Mã**               | ADR-00X                                                  |
| **Ngày**             | DD/MM/YYYY                                               |
| **Người quyết định** | ...                                                      |
| **Trạng thái**       | Proposed / Accepted / Deprecated / Superseded by ADR-00Y |
| **Supersedes**       | ADR-00Z hoặc —                                           |
| **Liên quan**        | ...                                                      |

### Bối cảnh

Vấn đề, ràng buộc, dữ liệu, lực lượng ảnh hưởng.

### Quyết định

Một câu khẳng định + chi tiết triển khai.

### Lý do

So sánh phương án, số liệu, nguyên tắc.

### Hệ quả

Tích cực / Tiêu cực / Trung tính, rủi ro và giảm thiểu.

### Phương án bị loại

Liệt kê và lý do.

### Điều kiện xem lại

Ngưỡng số liệu hoặc sự kiện.

### Ghi chú triển khai

Biến môi trường, test, dashboard, migration.
```

**Quy tắc:** ADR cũ không bị sửa; chỉ đổi trạng thái ở bảng đầu mục (thêm dòng "Superseded by"). Nội dung lịch sử giữ nguyên để truy vết.

---

## Liên kết

- Nghiệp vụ: [`01-system-overview-and-business-rules.md`](./01-system-overview-and-business-rules.md)
- Kiến trúc & bảo mật: [`02-system-architecture-and-security.md`](./02-system-architecture-and-security.md)
- Database & API: [`03-database-and-api-design.md`](./03-database-and-api-design.md)
- Tiến độ: [`AGENT_PROGRESS.md`](./AGENT_PROGRESS.md)
