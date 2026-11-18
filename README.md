
Nền tảng trưng bày và vận hành bất động sản cho thuê & chuyển nhượng có kiểm duyệt, khởi đầu tại **Cần Thơ** và thiết kế sẵn để mở rộng đa tỉnh thành qua `province_code`.

Mọi quyết định về nghiệp vụ, kiến trúc, dữ liệu và bảo mật đã được chốt trong `docs/` và có hiệu lực bắt buộc cho mọi phiên làm việc tiếp theo.

## Mô hình sản phẩm

- **Có kiểm duyệt (curated)**: nhân sự thu thập nguồn hàng tạo tin ở trạng thái `DRAFT`, gửi duyệt `PENDING_REVIEW`; chỉ `MODERATOR`/`ADMIN` khác người tạo mới được duyệt. Không có tin rao tự do.
- **Bốn dòng sản phẩm**: phòng trọ (`BOARDING_ROOM`), nhà nguyên căn (`APARTMENT_HOUSE`), mặt bằng kinh doanh (`COMMERCIAL_SPACE`), chuyển nhượng (`SALE_TRANSFER`).
- **Phân cấp dữ liệu**: `Property` → `Unit` → `Listing`, tách tài sản gốc khỏi tin rao theo thời điểm.
- **Lead do nhân sự xử lý**: khách để lại nhu cầu, sale claim lead trong 24 giờ, mở số điện thoại chủ nhà qua đúng một endpoint có ghi audit log bất biến.
- **Bảo vệ dữ liệu nhạy cảm**: tọa độ công khai bị làm lệch tất định 100–200 m, số điện thoại chỉ lưu dạng `phone_hash` + `phone_encrypted`, không bao giờ xuất hiện trong DTO public.

## Quickstart

### Cách 1: 1-Click (Khuyến nghị trên Windows)
- **Khởi động**: Nhấp đúp chuột vào file `start.bat` tại thư mục gốc. Script sẽ tự động bật Docker, khởi chạy cơ sở dữ liệu (PostGIS, Redis, MinIO), chạy Background Worker, khởi động API + Web + Admin và tự động mở trình duyệt.
- **Tắt hệ thống**: Nhấp đúp chuột vào file `stop.bat` tại thư mục gốc.

### Cách 2: Bằng dòng lệnh (Terminal)

```bash
pnpm install
cp .env.example .env          # điền bí mật dev, đặt ALLOW_DEMO_SEED=true
docker compose up -d          # PostGIS 16 + Redis 7 + MinIO + job tạo bucket
pnpm db:migrate && pnpm db:seed
pnpm dev                      # api :3001, web :3002, admin :5173
```

Kiểm tra nhanh: `curl http://localhost:3001/api/v1/health` và `curl http://localhost:3001/api/v1/health/ready`.

## Cấu trúc kho

```
AGENTS.md          Hiến pháp vận hành AI Agent: 6 luật cấm, quy trình phiên, Definition of Done
docker-compose.yml PostGIS 16, Redis 7, MinIO, job tạo bucket public/private
apps/
├── api            NestJS 10 + Fastify 4 — /api/v1/health, /api/v1/health/ready
├── web            Next.js 15 App Router (mobile-first, SEO)
└── admin          Vite + React 19 + React Router
packages/
├── config         ESLint flat/TS/Tailwind/Prettier dùng chung
├── shared-types   Enum, DTO contract, tiện ích thuần (không import DB)
├── validation     Zod schema cho request/response + env
├── db             Drizzle schema, migration SQL tay, PostGIS, PII crypto, seed
└── api-client     openapi-typescript + openapi-fetch
docs/
├── README.md                                  Mục lục, sơ đồ tổng quan, quy trình 6 lát cắt dọc
├── 01-system-overview-and-business-rules.md    Bối cảnh, actor, 22 quy tắc BR-01 → BR-22, state machine
├── 02-system-architecture-and-security.md      Monorepo, module boundary, bảo mật nhiều lớp, media pipeline
├── 03-database-and-api-design.md               Schema, index, hợp đồng API, so sánh DTO public/internal
├── 04-adr-decisions.md                         ADR-001 → ADR-009
└── AGENT_PROGRESS.md                           Nguồn chân lý duy nhất về tiến độ và nhiệm vụ phiên sau
```

## Cổng kiểm chứng

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:security
pnpm build
```

Cổng dữ liệu (cần Docker): `docker compose up -d`, `pnpm db:migrate`, `pnpm db:seed` (chạy hai lần phải idempotent).

## Cổng dịch vụ dev

| Dịch vụ              | Địa chỉ                             | Ghi chú                                           |
| -------------------- | ----------------------------------- | ------------------------------------------------- |
| PostgreSQL + PostGIS | `localhost:5434`                    | cổng 5433 thường bị project khác chiếm            |
| Redis                | `localhost:6380`                    |                                                   |
| MinIO API / Console  | `localhost:9000` / `localhost:9001` | bucket `taydo-public-media`, `taydo-private-docs` |
| API                  | `localhost:3001`                    | base path `/api/v1`                               |
| Web                  | `localhost:3002`                    |                                                   |
| Admin                | `localhost:5173`                    |                                                   |

## Đọc theo thứ tự nào

1. `docs/AGENT_PROGRESS.md` — đang ở phase nào, việc tiếp theo là gì.
2. `docs/01-system-overview-and-business-rules.md` — nghiệp vụ và 22 quy tắc bắt buộc.
3. `docs/02-system-architecture-and-security.md` — kiến trúc và ranh giới bảo mật.
4. `docs/03-database-and-api-design.md` — dữ liệu và hợp đồng API.
5. `docs/04-adr-decisions.md` — lý do các quyết định, không tự đảo ngược.
6. `AGENTS.md` — quy trình bắt buộc và sáu luật cấm.

## Trạng thái

| Phase | Nội dung                                | Trạng thái    |
| ----- | --------------------------------------- | ------------- |
| 0     | Tài liệu kiến trúc & quy tắc Agent      | ✅ Hoàn thành |
| 1     | Khởi tạo monorepo & hạ tầng dữ liệu     | ✅ Hoàn thành |
| 2     | Core backend: auth, RBAC, audit, địa lý | Chưa bắt đầu  |
| 3     | Nguồn cung & kiểm duyệt                 | Chưa bắt đầu  |
| 4     | Media pipeline & admin CRM              | Chưa bắt đầu  |
| 5     | Cổng trưng bày khách hàng               | Chưa bắt đầu  |
| 6     | Luồng chốt khách, TTL & ra mắt          | Chưa bắt đầu  |

Chi tiết tiến độ và nhiệm vụ của phiên kế tiếp nằm trong [`docs/AGENT_PROGRESS.md`](./docs/AGENT_PROGRESS.md).

## Nguyên tắc đóng góp

- Tài liệu đi trước hoặc cùng lúc với mã nguồn, không bao giờ đi sau quá một phiên.
- Mỗi phiên phải cập nhật `docs/AGENT_PROGRESS.md`; không có nhật ký thì phiên chưa kết thúc.
- Thay đổi schema phải cập nhật `docs/03-database-and-api-design.md` trong cùng phiên.
- Quyết định kiến trúc mới phải ghi ADR mới trong `docs/04-adr-decisions.md`, không sửa ADR cũ.
- Commit theo Conventional Commits, mỗi commit phải build được.

## Giấy phép

Chưa công bố. Mọi quyền được bảo lưu cho đến khi có quyết định chính thức.
