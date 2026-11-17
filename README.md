# rental-taydo

Nền tảng trung bày và vận hành bất động sản cho thuê & chuyển nhượng có kiểm duyệt, khởi đầu tại **Cần Thơ** và thiết kế sẵn để mở rộng đa tỉnh thành qua `province_code`.

Đây là kho **tài liệu kiến trúc trước, mã nguồn sau**. Ở thời điểm hiện tại kho chưa chứa mã ứng dụng; toàn bộ quyết định về nghiệp vụ, kiến trúc, dữ liệu và bảo mật đã được chốt trong `docs/` và có hiệu lực bắt buộc cho mọi phiên làm việc tiếp theo.

## Mô hình sản phẩm

- **Có kiểm duyệt (curated)**: nhân sự thu thập nguồn hàng tạo tin ở trạng thái `DRAFT`, gửi duyệt `PENDING_REVIEW`; chỉ `MODERATOR`/`ADMIN` khác người tạo mới được duyệt. Không có tin rao tự do.
- **Bốn dòng sản phẩm**: phòng trọ (`BOARDING_ROOM`), nhà nguyên căn (`APARTMENT_HOUSE`), mặt bằng kinh doanh (`COMMERCIAL_SPACE`), chuyển nhượng (`SALE_TRANSFER`).
- **Phân cấp dữ liệu**: `Property` → `Unit` → `Listing`, tách tài sản gốc khỏi tin rao theo thời điểm.
- **Lead do nhân sự xử lý**: khách để lại nhu cầu, sale claim lead trong 24 giờ, mở số điện thoại chủ nhà qua đúng một endpoint có ghi audit log bất biến.
- **Bảo vệ dữ liệu nhạy cảm**: tọa độ công khai bị làm lệch tất định 100–200m, số điện thoại chỉ lưu dạng `phone_hash` + `phone_encrypted`, không bao giờ xuất hiện trong DTO public.

## Cấu trúc kho

```
AGENTS.md          Hiến pháp vận hành AI Agent: 6 luật cấm, quy trình phiên, Definition of Done
docs/
├── README.md                              Mục lục, sơ đồ tổng quan, quy trình 6 lát cắt dọc
├── 01-system-overview-and-business-rules.md   Bối cảnh, actor, 22 quy tắc BR-01 → BR-22, state machine
├── 02-system-architecture-and-security.md     Monorepo, module boundary, bảo mật nhiều lớp, media pipeline
├── 03-database-and-api-design.md              Schema, index, hợp đồng API, so sánh DTO public/internal
├── 04-adr-decisions.md                        ADR-001 → ADR-005
└── AGENT_PROGRESS.md                          Nguồn chân lý duy nhất về tiến độ và nhiệm vụ phiên sau
```

## Đọc theo thứ tự nào

1. `docs/AGENT_PROGRESS.md` — đang ở phase nào, việc tiếp theo là gì.
2. `docs/01-system-overview-and-business-rules.md` — nghiệp vụ và 22 quy tắc bắt buộc.
3. `docs/02-system-architecture-and-security.md` — kiến trúc và ranh giới bảo mật.
4. `docs/03-database-and-api-design.md` — dữ liệu và hợp đồng API.
5. `docs/04-adr-decisions.md` — lý do các quyết định, không tự đảo ngược.
6. `AGENTS.md` — quy trình bắt buộc và sáu luật cấm.

## Trạng thái

| Phase | Nội dung | Trạng thái |
|---|---|---|
| 0 | Tài liệu kiến trúc & quy tắc Agent | Hoàn thành |
| 1 | Khởi tạo monorepo & hạ tầng dữ liệu | Chưa bắt đầu |
| 2 | Core backend: auth, RBAC, audit, địa lý | Chưa bắt đầu |
| 3 | Nguồn cung & kiểm duyệt | Chưa bắt đầu |
| 4 | Media pipeline & admin CRM | Chưa bắt đầu |
| 5 | Cổng trung bày khách hàng | Chưa bắt đầu |
| 6 | Luồng chốt khách, TTL & ra mắt | Chưa bắt đầu |

Chi tiết tiến độ và nhiệm vụ của phiên kế tiếp nằm trong [`docs/AGENT_PROGRESS.md`](./docs/AGENT_PROGRESS.md).

## Nguyên tắc đóng góp

- Tài liệu đi trước hoặc cùng lúc với mã nguồn, không bao giờ đi sau quá một phiên.
- Mỗi phiên phải cập nhật `docs/AGENT_PROGRESS.md`; không có nhật ký thì phiên chưa kết thúc.
- Thay đổi schema phải cập nhật `docs/03-database-and-api-design.md` trong cùng phiên.
- Quyết định kiến trúc mới phải ghi ADR mới trong `docs/04-adr-decisions.md`, không sửa ADR cũ.
- Commit theo Conventional Commits, mỗi commit phải build được.

## Giấy phép

Chưa công bố. Mọi quyền được bảo lưu cho đến khi có quyết định chính thức.
