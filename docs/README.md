# Tài liệu Dự án — Nền tảng Trưng bày & Vận hành Bất động sản chọn lọc

> **Mã dự án:** `RENTAL-CURATED`
> **Thị trường khởi điểm:** Cần Thơ (Ninh Kiều, Cái Răng, Bình Thủy, Ô Môn, Thốt Nốt)
> **Mô hình:** Curated / Agency-led — nguồn cung kiểm soát 100% nội bộ
> **Trạng thái tài liệu:** Phase 0 hoàn thành — sẵn sàng cho Phase 1
> **Cập nhật lần cuối:** 17/11/2026 — Phiên #01

---

## 1. Tài liệu này dùng để làm gì?

Thư mục `docs/` là **Single Source of Truth (SSOT)** của dự án. Mọi quyết định về nghiệp vụ, kiến trúc, dữ liệu và bảo mật đều phải truy vết được về một tệp trong đây.

Ba đối tượng sử dụng:

| Đối tượng               | Cách dùng                                                                        |
| ----------------------- | -------------------------------------------------------------------------------- |
| AI Agent                | Đọc `AGENT_PROGRESS.md` trước, rồi 4 tệp thiết kế, tuân thủ `AGENTS.md`          |
| Lập trình viên mới      | Đọc theo thứ tự 01 → 02 → 03 → 04, sau đó làm theo lát cắt được giao             |
| Chủ sản phẩm / vận hành | Đọc 01 để hiểu quy tắc nghiệp vụ, đọc 02 mục bảo mật để hiểu cam kết với chủ nhà |

---

## 2. Mục lục thư mục `docs/`

```
docs/
├── README.md                                   # Tệp này — mục lục, sơ đồ, quy trình
├── 01-system-overview-and-business-rules.md    # Bối cảnh, actors, BR-01..BR-22, state machines
├── 02-system-architecture-and-security.md      # Monorepo, module, bảo mật nhiều lớp, media pipeline
├── 03-database-and-api-design.md               # ERD, schema chi tiết, index, hợp đồng REST API
├── 04-adr-decisions.md                         # 5 Architecture Decision Records
└── AGENT_PROGRESS.md                           # Bảng điều khiển tiến độ + nhật ký phiên
```

| Tệp                                        | Nội dung cốt lõi                                                                       | Khi nào phải đọc                         |
| ------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------- |
| `01-system-overview-and-business-rules.md` | Bài toán Cần Thơ, mô hình curated, 6 nhóm actor, 22 quy tắc nghiệp vụ, 2 state machine | Trước khi thiết kế bất kỳ tính năng nào  |
| `02-system-architecture-and-security.md`   | Cây monorepo, 13 module API, JWT + 2FA, RBAC + policy, obfuscation, R2, BullMQ         | Trước khi tạo module, endpoint, job      |
| `03-database-and-api-design.md`            | ERD, 20+ bảng, index chiến lược, public vs internal API, DTO                           | Trước khi viết migration hoặc controller |
| `04-adr-decisions.md`                      | 5 quyết định nền tảng và hệ quả                                                        | Khi muốn thay đổi kiến trúc              |
| `AGENT_PROGRESS.md`                        | Phase 0–6, checklist, nhật ký phiên, task kế tiếp                                      | **Đầu tiên**, mỗi phiên                  |

Tệp quy tắc gốc: [`../AGENTS.md`](../AGENTS.md) — hiến pháp vận hành, 6 luật cấm.

---

## 3. Sơ đồ kiến trúc tổng quan

```mermaid
graph TB
    subgraph Client["Tầng khách hàng"]
        VISITOR["Khách vãng lai<br/>Mobile / Desktop"]
    end

    subgraph Frontend["Tầng giao diện"]
        WEB["apps/web<br/>Next.js App Router<br/>SSR / ISR / SEO"]
        ADMIN["apps/admin<br/>React + Vite SPA<br/>CRM nội bộ"]
    end

    subgraph Edge["Tầng biên"]
        CDN["Cloudflare CDN<br/>public-media-bucket"]
        WAF["Cloudflare WAF<br/>Rate limit / Bot"]
    end

    subgraph Backend["Tầng ứng dụng"]
        API["apps/api<br/>NestJS Modular Monolith<br/>REST + OpenAPI"]
        WORKER["Worker process<br/>BullMQ Consumer + Cron"]
        REDIS[("Redis<br/>Queue / Cache / Rate limit")]
    end

    subgraph Data["Tầng dữ liệu"]
        PG[("PostgreSQL 16 + PostGIS 3<br/>FTS tiếng Việt")]
        R2PUB[("R2 Public Bucket<br/>Ảnh / Video đã duyệt")]
        R2PRIV[("R2 Private Bucket<br/>Sổ hồng / HĐ / CCCD")]
    end

    subgraph External["Dịch vụ ngoài"]
        ZALO["Zalo OA / SMS<br/>Thông báo lead"]
        SENTRY["Sentry<br/>Error tracking"]
    end

    VISITOR --> WAF --> WEB
    WEB -->|"HTTPS /api/v1/public"| API
    ADMIN -->|"HTTPS /api/v1/internal<br/>HttpOnly Cookie"| API
    WEB -->|"img/video"| CDN
    CDN --> R2PUB
    API --> PG
    API --> REDIS
    API --> R2PUB
    API -->|"Signed URL 300s"| R2PRIV
    WORKER --> REDIS
    WORKER --> PG
    WORKER --> R2PUB
    WORKER --> R2PRIV
    API --> ZALO
    API --> SENTRY
    ADMIN -->|"presigned upload"| API
```

### 3.1. Luồng dữ liệu cốt lõi

```mermaid
flowchart LR
    OWNER["Chủ nhà / Môi giới liên kết<br/>(không có tài khoản)"] -->|"gặp trực tiếp / Zalo"| COLLECTOR["Supply Collector<br/>nhập liệu thực địa"]
    COLLECTOR -->|"tạo Property + Unit + Listing DRAFT"| CRM["Admin CRM"]
    CRM -->|"SUBMIT"| MOD["Moderator<br/>kiểm duyệt chéo"]
    MOD -->|"APPROVE"| PUB["Listing PUBLISHED<br/>public_location lệch 100–200m"]
    MOD -->|"REJECT + lý do"| COLLECTOR
    PUB -->|"hiển thị"| WEBPUB["apps/web"]
    WEBPUB -->|"khách bấm Đặt lịch"| LEAD["Lead NEW"]
    LEAD -->|"Claim"| OP["Contact Operator"]
    OP -->|"contact-reveal + audit"| PHONE["SĐT chủ nhà"]
    OP -->|"gọi / dẫn xem"| CLOSE["CLOSED_WON / LOST"]
    PUB -->|"quá expires_at"| TTL["NEEDS_VERIFICATION"]
    TTL -->|"xác minh lại"| PUB
    TTL -->|"quá 72h"| ARCH["ARCHIVED"]
```

---

## 4. Cách đọc tài liệu

### 4.1. Lộ trình 90 phút cho người mới

| Phút  | Việc cần làm                                           |
| ----- | ------------------------------------------------------ |
| 0–10  | Đọc tệp này, xem 3 sơ đồ                               |
| 10–30 | Đọc `01`, tập trung mục Actors và BR-01 → BR-22        |
| 30–55 | Đọc `02`, tập trung mục 4 (bảo mật) và mục 7 (media)   |
| 55–80 | Đọc `03`, xem ERD và phần so sánh Public/Internal DTO  |
| 80–90 | Đọc `04` và `AGENT_PROGRESS.md` để biết Phase hiện tại |

### 4.2. Quy tắc đọc cho Agent

1. **Không đọc một phần rồi suy diễn phần còn lại.** Quy tắc nghiệp vụ nằm rải ở `01` và `03`; bảo mật nằm ở `02` và `AGENTS.md`.
2. Khi code chạm vào dữ liệu nhạy cảm, đọc lại Luật 2 và Luật 5 trong `AGENTS.md` **trước khi viết dòng đầu tiên**.
3. Khi thêm bảng/cột, đọc mục 5 của `03` (quy ước đặt tên, index, migration) trước.
4. Khi thấy tài liệu thiếu, **bổ sung tài liệu trước**, rồi mới code.

### 4.3. Quy ước thuật ngữ

| Thuật ngữ      | Ý nghĩa                                                           | Không nhầm với   |
| -------------- | ----------------------------------------------------------------- | ---------------- |
| `Property`     | Tài sản gốc: khu trọ, tòa nhà, căn nhà, mặt bằng                  | Listing          |
| `PropertyUnit` | Hạng phòng/đơn vị cụ thể trong property                           | Property         |
| `Listing`      | Tin đăng công khai, gắn 1 property và (với cho thuê) 1 unit       | Property         |
| `Partner`      | Chủ nhà hoặc môi giới liên kết — **dữ liệu CRM**, không phải user | User             |
| `Lead`         | Yêu cầu đặt lịch/tư vấn từ khách                                  | Customer account |
| `Claim`        | Hành động nhân viên nhận xử lý độc quyền một lead                 | Assign           |
| `Reveal`       | Hành động mở khóa SĐT/địa chỉ thật, kèm audit                     | View             |
| `TTL`          | Hạn xác minh của tin đăng (7–10 ngày)                             | Cache TTL        |
| `Obfuscation`  | Làm lệch tọa độ công khai 100–200m                                | Clustering       |
| `Curated`      | Nguồn cung do nội bộ kiểm soát và kiểm duyệt                      | Marketplace mở   |

---

## 5. Quy trình phát triển theo 6 lát cắt dọc (Vertical Slices)

Dự án không xây theo kiểu "làm hết database → làm hết backend → làm hết frontend". Mỗi lát cắt là một **luồng nghiệp vụ chạy được xuyên suốt** từ dữ liệu → API → UI → kiểm thử.

### 5.1. Định nghĩa lát cắt

Một lát cắt dọc hoàn chỉnh phải có đủ 6 lớp:

```
1. Dữ liệu      : bảng + cột + index + migration
2. Miền nghiệp vụ: service + policy + validation
3. Hợp đồng API : endpoint + DTO + OpenAPI + SDK
4. Giao diện    : màn hình web hoặc admin tương ứng
5. Bảo mật      : DTO stripping + authorization + audit
6. Kiểm thử     : unit + integration + security
```

Nếu thiếu bất kỳ lớp nào, lát cắt **chưa xong** và không được chuyển Phase.

### 5.2. Sáu lát cắt

| Lát cắt                 | Phase | Câu chuyện người dùng xuyên suốt                                                                              | Kết quả kiểm chứng được                                                     |
| ----------------------- | ----- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Nền móng                | 1     | "Một lập trình viên clone repo, chạy `pnpm dev`, có DB PostGIS + Redis, seed Cần Thơ, mọi package build được" | `docker compose up` + `pnpm db:migrate` + `pnpm build` thành công           |
| Danh tính & địa lý      | 2     | "Admin tạo nhân sự, gán role, đăng nhập 2FA; khách chọn quận Cần Thơ và thấy landmark ĐH Cần Thơ"             | Login + RBAC + audit + GET landmarks hoạt động                              |
| Nguồn cung & kiểm duyệt | 3     | "Collector nhập khu trọ 12 phòng, 3 hạng phòng; Moderator duyệt; tin hiện public với tọa độ lệch"             | Tạo property/unit/listing, chống trùng 50m, duyệt chéo, public DTO sạch     |
| Media & CRM             | 4     | "Collector chụp ảnh bằng điện thoại, ảnh tự nén + watermark; admin quản lý chủ nhà"                           | Upload → job → 3 variant WebP/AVIF có watermark; private doc qua signed URL |
| Trưng bày               | 5     | "Khách tìm phòng quanh ĐH Y Dược trong 2km, lọc giá < 2 triệu, xem video 9:16, trang SEO"                     | Web pages + filter PostGIS + sitemap + Lighthouse mobile ≥ 85               |
| Chốt khách              | 6     | "Khách đặt lịch, sale claim, mở SĐT có audit, TTL tự ẩn tin cũ"                                               | E2E lead → claim → reveal → close; cron TTL chạy đúng                       |

### 5.3. Vòng lặp trong một lát cắt

```mermaid
flowchart LR
    A["1. Đọc Phase<br/>trong AGENT_PROGRESS"] --> B["2. Thiết kế nhỏ<br/>schema + API + UI"]
    B --> C["3. Migration<br/>+ seed"]
    C --> D["4. Service + Policy<br/>+ DTO"]
    D --> E["5. Endpoint<br/>+ OpenAPI"]
    E --> F["6. UI<br/>admin/web"]
    F --> G["7. Test<br/>unit + security"]
    G --> H{"Pass?"}
    H -->|"Không"| D
    H -->|"Có"| I["8. Cập nhật<br/>AGENT_PROGRESS"]
    I --> J["9. Task tiếp theo<br/>trong cùng Phase"]
    J --> B
```

### 5.4. Định nghĩa "Done" cho một lát cắt

- [ ] Migration up/down chạy sạch trên DB trống và DB có seed.
- [ ] Endpoint có OpenAPI, SDK regenerate, frontend dùng SDK (không gọi fetch thủ công).
- [ ] DTO public đã qua test chống rò rỉ.
- [ ] Policy resource-level có test cho ít nhất 3 tình huống: đúng chủ, sai chủ, thiếu role.
- [ ] Có audit log cho hành động nhạy cảm.
- [ ] UI có trạng thái loading/empty/error.
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:security` pass.
- [ ] `docs/AGENT_PROGRESS.md` đã cập nhật.

---

## 6. Bản đồ phụ thuộc giữa các Phase

```mermaid
graph LR
    P0["Phase 0<br/>Tài liệu"] --> P1["Phase 1<br/>Monorepo + DB"]
    P1 --> P2["Phase 2<br/>Auth + Địa lý"]
    P1 --> P3["Phase 3<br/>Nguồn cung"]
    P2 --> P3
    P3 --> P4["Phase 4<br/>Media + Admin CRM"]
    P3 --> P5["Phase 5<br/>Web trưng bày"]
    P4 --> P5
    P4 --> P6["Phase 6<br/>Lead + TTL"]
    P5 --> P6
    P6 --> DONE["Production Launch<br/>Cần Thơ"]
```

**Đường găng:** P0 → P1 → P2 → P3 → P4 → P5 → P6. Không được nhảy cóc P3 khi P1 chưa có schema, vì mọi lát cắt sau đều phụ thuộc `properties` và `listings`.

---

## 7. Quy trình cập nhật tài liệu

### 7.1. Ai cập nhật gì

| Vai trò               | Tệp được sửa                                          | Tệp không được tự sửa    |
| --------------------- | ----------------------------------------------------- | ------------------------ |
| Agent thực thi        | `AGENT_PROGRESS.md`, tệp thiết kế liên quan trực tiếp | `AGENTS.md`, ADR đã chốt |
| Reviewer              | `AGENT_PROGRESS.md` (mục review), comment             | —                        |
| Con người (Architect) | Tất cả, bao gồm `AGENTS.md` và ADR mới                | —                        |

### 7.2. Quy tắc sửa

1. **Không sửa lịch sử ADR.** Quyết định mới = ADR mới, đánh số tiếp, ghi rõ "Supersedes ADR-00X".
2. **Không xóa quy tắc nghiệp vụ.** Nếu quy tắc hết hiệu lực, đánh dấu `[DEPRECATED — thay bởi BR-YY]`.
3. **Không đổi tên bảng/cột** trong tài liệu mà không có migration tương ứng trong cùng phiên.
4. Mọi thay đổi API breaking phải ghi vào mục `Changelog API` của `03`.
5. Ngày tháng ghi theo `DD/MM/YYYY`, giờ theo `HH:mm` múi giờ `Asia/Ho_Chi_Minh` khi ghi nhật ký.

### 7.3. Kiểm tra tài liệu trước khi commit

```bash
# Không còn placeholder
grep -rn "TODO\|FIXME\|tương tự\|sẽ bổ sung" docs/ AGENTS.md

# Đếm số quy tắc nghiệp vụ (kỳ vọng 22)
grep -c "^### BR-" docs/01-system-overview-and-business-rules.md

# Kiểm tra số khối Mermaid (mỗi khối có 1 dòng mở)
grep -c 'mermaid' docs/*.md
```

---

## 8. Trạng thái hiện tại & việc cần làm

| Hạng mục                | Trạng thái                      |
| ----------------------- | ------------------------------- |
| Phase 0 — Tài liệu      | ✅ Hoàn thành (Phiên #01)       |
| Phase 1 — Monorepo & DB | ⏳ Chưa bắt đầu                 |
| Code ứng dụng           | Chưa có (đúng quy định Phase 0) |
| Database                | Chưa khởi tạo                   |
| Môi trường dev          | Chưa có Docker Compose          |

**Việc tiếp theo:** xem mục "Nhiệm vụ cho Phiên #02" ở cuối [`AGENT_PROGRESS.md`](./AGENT_PROGRESS.md).

---

## 9. Liên kết nhanh

- [Hiến pháp Agent](../AGENTS.md)
- [Nghiệp vụ & quy tắc](./01-system-overview-and-business-rules.md)
- [Kiến trúc & bảo mật](./02-system-architecture-and-security.md)
- [Database & API](./03-database-and-api-design.md)
- [Quyết định kiến trúc](./04-adr-decisions.md)
- [Tiến độ & nhật ký](./AGENT_PROGRESS.md)
