# 01 — Tổng quan hệ thống & Quy tắc nghiệp vụ

> **Phiên bản:** 1.0.0 — 17/11/2026
> **Trạng thái:** Đã chốt cho Phase 0 → 6
> **Phạm vi:** Nền tảng Trưng bày & Vận hành Bất động sản chọn lọc, khởi điểm tại Cần Thơ
> **Tệp liên quan:** [`AGENTS.md`](../AGENTS.md), [`02`](./02-system-architecture-and-security.md), [`03`](./03-database-and-api-design.md), [`04`](./04-adr-decisions.md)

---

## 1. Bối cảnh thị trường & bài toán

### 1.1. Thị trường Cần Thơ

Cần Thơ là trung tâm kinh tế - giáo dục - y tế của Đồng bằng sông Cửu Long, với nhu cầu thuê phòng và mặt bằng rất lớn nhưng phân mảnh:

| Cụm nhu cầu          | Điểm mốc tiêu biểu                                                         | Đặc điểm nguồn cung                                        | Nhu cầu chính                                                          |
| -------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| Sinh viên            | ĐH Cần Thơ (khu I, II, III), ĐH Y Dược Cần Thơ, ĐH FPT Cần Thơ, CĐ Cần Thơ | Khu trọ tự phát trong hẻm, nhà dân chia phòng, KTX tư nhân | Giá rẻ 1–2,5 triệu/tháng, gần trường, có chỗ để xe, giờ giấc linh hoạt |
| Người đi làm         | Ninh Kiều, Cái Răng, Bình Thủy                                             | Căn hộ mini, studio, nhà nguyên căn                        | 3–7 triệu/tháng, riêng tư, có máy lạnh, gần chợ/trục đường lớn         |
| Kinh doanh nhỏ       | Trục 30/4, Mậu Thân, Nguyễn Văn Cừ, Hòa Bình, KDC Hồng Loan, KDC Nam Long  | Nhà mặt tiền, shophouse, kiosk chợ                         | Mặt tiền ≥ 4m, lộ giới rõ, giá 8–40 triệu/tháng                        |
| Đầu tư / sang nhượng | Quận Ninh Kiều, Cái Răng, Bình Thủy                                        | Nhà phố, đất nền, dự án                                    | Pháp lý rõ, giá 1–20 tỷ, thông tin chính chủ                           |

### 1.2. Vấn đề của thị trường hiện tại

1. **Tin ảo, tin cũ:** Sàn rao vặt cho phép đăng tự do; một phòng có thể được đăng 20 lần với 20 giá khác nhau; tin đã cho thuê vẫn còn hiển thị nhiều tháng.
2. **Môi giới "câu" khách:** Đăng giá thấp hơn thực tế để lấy SĐT, sau đó báo "hết phòng" và dẫn sang phòng khác.
3. **Lộ thông tin chủ nhà:** SĐT và địa chỉ chính xác bị thu thập, gọi làm phiền, thậm chí bị dùng để chiếm đoạt nguồn hàng.
4. **Khó tìm theo điểm mốc:** Khách muốn "phòng trong 2km quanh ĐH Y Dược" nhưng các trang chỉ lọc theo quận.
5. **Một khu trọ nhiều loại phòng:** 12 phòng với 3 mức giá bị nhân bản thành 3 tin rác, gây nhiễu.
6. **Chủ nhà không rành công nghệ:** Không thể yêu cầu họ tự đăng bài, tự cập nhật trạng thái phòng.

### 1.3. Giải pháp: Curated Agency-led Platform

Khác với sàn rao vặt mở, dự án vận hành như một **agency bất động sản có nền tảng số**:

```mermaid
flowchart LR
    subgraph Supply["Nguồn cung (không tự đăng)"]
        O["Chủ nhà"]
        B["Môi giới liên kết"]
    end
    subgraph Internal["Đội ngũ nội bộ"]
        C["Supply Collector<br/>đi thực địa / nhận nguồn"]
        M["Moderator<br/>kiểm duyệt chéo"]
    end
    subgraph Public["Mặt tiền công khai"]
        W["Website trưng bày<br/>thông tin đã làm mờ"]
    end
    subgraph Sales["Chốt khách"]
        S["Contact Operator<br/>claim lead + gọi"]
    end
    O -->|"ký gửi / hợp tác"| C
    B -->|"gửi nguồn qua Zalo"| C
    C -->|"nhập CRM"| M
    M -->|"duyệt"| W
    W -->|"khách để lại nhu cầu"| S
    S -->|"dẫn xem"| O
    S -->|"dẫn xem"| B
```

**Ba trụ cột giá trị:**

1. **Nguồn hàng thật, được xác minh định kỳ** — mọi tin có hạn 7–10 ngày, hết hạn tự ẩn.
2. **Bảo vệ chủ nhà** — không lộ SĐT, không lộ địa chỉ chính xác, không lộ hoa hồng.
3. **Trải nghiệm tìm phòng theo điểm mốc** — tìm quanh trường, chợ, bệnh viện; xem video dọc 9:16 như TikTok.

### 1.4. Mở rộng đa tỉnh thành ngay từ đầu

- Mọi bảng nghiệp vụ (`properties`, `listings`, `landmarks`, `leads`, `partners`) đều có `province_id` (và thường có `district_id`, `ward_id`).
- `province_code` dùng mã đơn vị hành chính Việt Nam; không hardcode "Cần Thơ" trong logic.
- Slug tin đăng duy nhất trong phạm vi tỉnh: `phong-tro-gan-dh-y-duoc-can-tho`.
- Nhân sự có thể được giới hạn phạm vi tỉnh (`user_province_scopes`) để tránh tranh chấp nguồn hàng khi mở rộng.
- Cấu hình TTL, giá, đơn vị tính theo tỉnh nếu cần (`province_settings` ở giai đoạn sau, chưa nằm trong schema Phase 1).

---

## 2. Phạm vi & phi phạm vi

### 2.1. Trong phạm vi giai đoạn 1 (Cần Thơ)

- Trưng bày 4 dòng sản phẩm: phòng trọ/KTX/sleepbox, căn hộ mini/nhà, mặt bằng/văn phòng, mua bán/sang nhượng.
- CRM nội bộ nhập nguồn, quản lý chủ nhà/môi giới, kiểm duyệt, quản lý lead.
- Tìm kiếm theo khu vực, giá, diện tích, tiện ích, điểm mốc + bán kính.
- Trang chi tiết khu trọ hiển thị nhiều hạng phòng.
- Video review dọc 9:16.
- Lead queue + claim + mở khóa SĐT có audit.
- TTL tự động ẩn tin quá hạn.
- SEO theo tỉnh/quận/đường/trường học.

### 2.2. Ngoài phạm vi giai đoạn 1

| Hạng mục                                        | Lý do                                                                             | Giai đoạn dự kiến                          |
| ----------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------ |
| Cổng đăng nhập cho chủ nhà/môi giới tự đăng tin | Phá vỡ mô hình curated, cần kiểm soát chất lượng trước                            | Giai đoạn 3 (sau khi có quy trình ổn định) |
| Thanh toán online, đặt cọc giữ chỗ              | Rủi ro pháp lý và đối soát                                                        | Giai đoạn 4                                |
| Hợp đồng điện tử, chữ ký số                     | Cần tích hợp đối tác                                                              | Giai đoạn 4                                |
| App mobile native                               | Web mobile-first đủ dùng                                                          | Giai đoạn 4                                |
| Chat realtime trong app                         | Zalo là kênh chính                                                                | Giai đoạn 3                                |
| Định giá tự động bằng AI                        | Chưa đủ dữ liệu                                                                   | Giai đoạn 5                                |
| Quảng cáo trả phí của chủ nhà                   | Xung đột với curated                                                              | Không ưu tiên                              |
| Hóa đơn điện tử (e-invoice) cho phí môi giới    | Ngoài phạm vi giai đoạn 1–2; kế toán đối soát thủ công từ dữ liệu hoa hồng nội bộ | Xem lại sau Phase 6 (Quyết định D-03)      |

---

## 3. Actors & phân quyền cấp cao

### 3.1. Bảng actor

| Actor                    | Định danh kỹ thuật              | Là tài khoản đăng nhập?                   | Mục tiêu chính                                            | Quyền hạn tóm tắt                                                                                                 |
| ------------------------ | ------------------------------- | ----------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Khách vãng lai           | `Visitor`                       | Không                                     | Tìm phòng/mặt bằng phù hợp, xem thông tin, để lại nhu cầu | Chỉ đọc dữ liệu public + tạo lead                                                                                 |
| Người tìm thuê/mua       | `Customer`                      | Không bắt buộc (chỉ cần SĐT khi tạo lead) | Xem tin, đặt lịch, được tư vấn                            | Như Visitor + theo dõi trạng thái lead qua mã tra cứu                                                             |
| Nhân viên thu thập nguồn | `Supply Collector`              | Có (`SUPPLY_COLLECTOR`)                   | Thu thập, nhập liệu thực địa, cập nhật tình trạng phòng   | Tạo/sửa property, unit, listing của mình; upload media; submit duyệt; không duyệt, không reveal SĐT               |
| Kiểm duyệt viên          | `Moderator`                     | Có (`MODERATOR`)                          | Đảm bảo tin đúng, đủ, không trùng, không vi phạm          | Duyệt/từ chối tin không phải của mình; yêu cầu chỉnh sửa; tạm ẩn; xác minh lại; xem dữ liệu nội bộ (SĐT vẫn mask) |
| Nhân viên xử lý khách    | `Contact Operator` / `Sales`    | Có (`CONTACT_OPERATOR`)                   | Nhận lead, tư vấn, dẫn xem, chốt                          | Claim lead, reveal SĐT/địa chỉ thật của lead đã claim, ghi hoạt động, cập nhật trạng thái lead                    |
| Quản trị viên vận hành   | `Admin`                         | Có (`ADMIN`)                              | Vận hành toàn hệ thống trong tỉnh                         | Quản lý user (trừ Super Admin), partner, property, listing, moderation, lead, media, xem audit, cấu hình          |
| Quản trị tối cao         | `Super Admin`                   | Có (`SUPER_ADMIN`)                        | Quản trị hệ thống, phân quyền, cấu hình cấp cao           | Toàn quyền + quản lý role + export audit; vẫn bị ràng buộc bởi 6 luật cấm và dual control                         |
| Chủ nhà                  | `Owner` (Partner type)          | **Không** ở giai đoạn 1                   | Cho thuê/bán tài sản, nhận khách qua agency               | Là **bản ghi dữ liệu** trong `partners`, không có mật khẩu, không đăng nhập                                       |
| Môi giới liên kết        | `Partner Broker` (Partner type) | **Không** ở giai đoạn 1                   | Cung cấp nguồn, nhận hoa hồng                             | Là **bản ghi dữ liệu** trong `partners`, có mã số, mức hoa hồng, ghi chú nội bộ                                   |
| Tiến trình hệ thống      | `System Worker`                 | Không (service principal)                 | Chạy cron TTL, media, nhắc việc                           | Chỉ được ghi các bảng được whitelist; mọi hành động ghi audit với `is_system = true`                              |

### 3.2. Ma trận Use Case × Actor

Ký hiệu: `✓` được phép · `—` không được phép · `△` có điều kiện (ghi chú bên dưới)

| Use case                 | Visitor | Collector                                             | Moderator                 | Contact Operator                      | Admin                     | Super Admin               |
| ------------------------ | ------- | ----------------------------------------------------- | ------------------------- | ------------------------------------- | ------------------------- | ------------------------- |
| Xem tin public           | ✓       | ✓                                                     | ✓                         | ✓                                     | ✓                         | ✓                         |
| Tìm quanh điểm mốc       | ✓       | ✓                                                     | ✓                         | ✓                                     | ✓                         | ✓                         |
| Gửi lead                 | ✓       | —                                                     | —                         | —                                     | —                         | —                         |
| Tạo property/unit        | —       | ✓                                                     | —                         | —                                     | ✓                         | ✓                         |
| Sửa property/unit        | —       | △ chỉ bản ghi mình tạo                                | —                         | —                                     | ✓                         | ✓                         |
| Tạo listing DRAFT        | —       | ✓                                                     | —                         | —                                     | ✓                         | ✓                         |
| Submit duyệt             | —       | △ chỉ listing của mình                                | —                         | —                                     | ✓                         | ✓                         |
| Duyệt / từ chối          | —       | —                                                     | △ không phải tin mình tạo | —                                     | △ không phải tin mình tạo | △ không phải tin mình tạo |
| Yêu cầu chỉnh sửa        | —       | —                                                     | ✓                         | —                                     | ✓                         | ✓                         |
| Xác minh lại (re-verify) | —       | △ đề xuất                                             | ✓                         | —                                     | ✓                         | ✓                         |
| Tạm ẩn / archive tin     | —       | —                                                     | ✓                         | —                                     | ✓                         | ✓                         |
| Xem lead queue           | —       | —                                                     | —                         | ✓                                     | ✓                         | ✓                         |
| Claim lead               | —       | —                                                     | —                         | ✓                                     | ✓                         | ✓                         |
| Reveal SĐT/địa chỉ thật  | —       | —                                                     | —                         | △ chỉ lead mình claim, phải ghi audit | △ có quyền + audit        | △ có quyền + audit        |
| Cập nhật trạng thái lead | —       | —                                                     | —                         | △ lead mình claim                     | ✓                         | ✓                         |
| Quản lý partner          | —       | △ tạo mới, sửa thông tin cơ bản, không xem SĐT đầy đủ | △ xem mask                | △ xem mask                            | ✓                         | ✓                         |
| Xem audit log            | —       | —                                                     | △ chỉ log của tin mình    | —                                     | ✓                         | ✓                         |
| Quản lý user             | —       | —                                                     | —                         | —                                     | △ trừ Super Admin         | ✓                         |
| Gán/thu hồi role         | —       | —                                                     | —                         | —                                     | —                         | ✓                         |
| Cấu hình hệ thống        | —       | —                                                     | —                         | —                                     | △ cấu hình vận hành       | ✓                         |
| Export dữ liệu           | —       | —                                                     | —                         | —                                     | △ không gồm SĐT           | ✓ có audit                |

**Ghi chú điều kiện:**

1. `Collector` chỉ sửa được bản ghi có `created_by = mình` và đang ở `DRAFT` hoặc `NEEDS_VERIFICATION` (khi được giao xác minh).
2. `Moderator`/`Admin`/`Super Admin` **không bao giờ** được duyệt tin do chính mình tạo (Luật 4). Với `SALE_TRANSFER` ≥ 10 tỷ, cần 2 người duyệt khác nhau.
3. `Contact Operator` chỉ thấy SĐT của lead đã claim và còn hạn claim; mọi lần reveal ghi `audit_logs`.
4. `Admin` không được tự nâng quyền mình lên `Super Admin`; việc gán `SUPER_ADMIN` phải do một `Super Admin` khác thực hiện + 2FA lại + audit.
5. `System Worker` chỉ được ghi `listings`, `moderation_logs`, `media_assets`, `audit_logs`, `lead_activities` theo whitelist.

### 3.3. Vì sao Owner/Broker không có tài khoản ở giai đoạn 1

- Bảo vệ chất lượng: mọi tin phải qua nhân viên đào tạo, không phụ thuộc việc chủ nhà biết dùng công nghệ.
- Bảo vệ nguồn hàng: chủ nhà không thấy được giá niêm yết công khai, hoa hồng, hay danh sách khách.
- Giảm bề mặt tấn công: không có mật khẩu của người ngoài, không có luồng reset password cho hàng nghìn chủ nhà.
- Khi mở cổng tự phục vụ ở giai đoạn sau, `partners` sẽ được liên kết với `users` qua `partner_users` và vẫn phải qua kiểm duyệt.

---

## 4. Danh mục sản phẩm & mô hình phân cấp

### 4.1. Bốn dòng sản phẩm

| Mã                 | Tên hiển thị                          | Loại giao dịch     | Đơn vị trưng bày             | Đặc thù bắt buộc                                              |
| ------------------ | ------------------------------------- | ------------------ | ---------------------------- | ------------------------------------------------------------- |
| `BOARDING_ROOM`    | Phòng trọ / KTX / Sleepbox            | `RENT`             | Hạng phòng (unit)            | Giá điện, nước, giờ giấc, số người tối đa, có gác không       |
| `APARTMENT_HOUSE`  | Căn hộ mini / Studio / Nhà nguyên căn | `RENT`             | Căn/nhà (unit)               | Nội thất, số phòng ngủ, tiền cọc, thời hạn hợp đồng tối thiểu |
| `COMMERCIAL_SPACE` | Mặt bằng kinh doanh / Văn phòng       | `RENT` hoặc `SALE` | Mặt bằng/tầng (unit)         | Bề ngang mặt tiền, lộ giới, tải trọng sàn, giờ mở cửa, PCCC   |
| `SALE_TRANSFER`    | Bất động sản mua bán / Sang nhượng    | `SALE`             | Tài sản (property) hoặc unit | Pháp lý, diện tích đất, hướng, quy hoạch, hoa hồng            |

### 4.2. Mô hình phân cấp ba tầng

```mermaid
graph TB
    P["Property<br/>Khu trọ / Tòa nhà / Căn nhà / Mặt bằng<br/>1 địa chỉ thật, 1 chủ sở hữu"]
    U1["PropertyUnit<br/>Phòng đơn 15m²<br/>1.8 triệu/tháng"]
    U2["PropertyUnit<br/>Phòng đôi 22m²<br/>2.5 triệu/tháng"]
    U3["PropertyUnit<br/>Sleepbox 6m²<br/>900k/tháng"]
    L1["Listing RENT<br/>Phòng trọ gần ĐH Y Dược"]
    L2["Listing RENT<br/>Khu trọ 3 loại phòng"]
    L3["Listing RENT<br/>Mặt bằng 60m²"]
    P --> U1
    P --> U2
    P --> U3
    U1 --> L1
    U2 --> L2
    P --> L3
```

**Ví dụ thực tế:**

- **Khu trọ 12 phòng** (Property) có 3 hạng phòng (Unit): đơn 15m², đôi 22m², sleepbox 6m². Mỗi hạng có `total_room_count` và `available_room_count`. Có thể tạo **một listing tổng** cho cả khu (hiển thị 3 hạng phòng) hoặc **một listing riêng cho một hạng** nếu muốn SEO riêng.
- **Nhà nguyên căn** (Property) có 1 Unit (toàn bộ nhà). Listing RENT trỏ tới unit đó.
- **Mặt bằng 60m²** trong tòa nhà (Property) là 1 Unit tầng trệt. Listing RENT trỏ tới unit; nếu bán cả tòa nhà, tạo Listing SALE trỏ tới Property.
- **Sang nhượng quán cà phê** (SALE_TRANSFER): Property là địa điểm, Unit có thể là toàn bộ mặt bằng; Listing SALE chứa thông tin pháp lý, giá sang nhượng, bao gồm hợp đồng thuê còn lại.

**Vì sao không lưu giá trực tiếp trên Listing cho thuê?**

- Một khu trọ có nhiều mức giá; nếu lưu trên Listing sẽ phải nhân bản tin.
- `PropertyUnit` là nơi giá chuẩn, diện tích, tiện ích, số phòng trống — cập nhật một lần, tất cả listing tham chiếu đều đúng.
- Listing có `price_amount` để hỗ trợ trường hợp giá khuyến mãi/giá hiển thị khác giá chuẩn, nhưng khi unit tồn tại thì giá unit là nguồn chuẩn và UI hiển thị khoảng giá `từ ...`.

---

## 4.3. Chính sách hoa hồng (Quyết định D-04 — 17/11/2026)

Hoa hồng được mô hình hóa linh hoạt, không hardcode theo từng tin:

- `commission_type`: `PERCENT_FIRST_MONTH` | `PERCENT_TOTAL` | `FIXED_AMOUNT`.
- `commission_value`: phần trăm hoặc số tiền VND tùy type.
- `commission_min_amount`: sàn hoa hồng (áp dụng cho phòng trọ).
- Có thể override ở `properties`, `sale_listing_details`; mặc định lấy theo `partners`, cuối cùng là mặc định theo dòng sản phẩm.

| Dòng sản phẩm      | Mặc định                                                       |
| ------------------ | -------------------------------------------------------------- |
| `BOARDING_ROOM`    | 50% tiền thuê tháng đầu, tối thiểu 500.000 VND                 |
| `APARTMENT_HOUSE`  | 100% tháng đầu nếu hợp đồng ≥ 12 tháng; 50% nếu 6–11 tháng     |
| `COMMERCIAL_SPACE` | 100% tiền thuê tháng đầu                                       |
| `SALE_TRANSFER`    | 2% tổng giá trị giao dịch, hoặc `FIXED_AMOUNT` theo thỏa thuận |

`leads.expected_commission` được tính tại thời điểm claim; `leads.actual_commission` chỉ ghi khi lead `CLOSED_WON` và có audit. Không có hóa đơn điện tử ở giai đoạn 1–2.

Chi tiết phân giải, công thức và ràng buộc dữ liệu: [`03` mục 10.4](./03-database-and-api-design.md#104-chính-sách-hoa-hồng-quyết-định-d-04--17112026).

---

## 5. Hai mươi hai quy tắc nghiệp vụ (BR-01 → BR-22)

Mỗi quy tắc gồm: **Phát biểu** — **Lý do** — **Cưỡng chế (enforcement)** — **Kiểm thử**.

---

### BR-01 — Phân cấp bắt buộc Property → Unit → Listing

**Phát biểu:** Mọi tin đăng phải thuộc một `Property`. Tin cho thuê (`RENT`) phải trỏ tới đúng một `PropertyUnit` đang hoạt động. Tin mua bán (`SALE`) có thể trỏ tới `PropertyUnit` (bán một phần) hoặc chỉ trỏ `Property` (bán toàn bộ). Không tồn tại Listing "mồ côi".

**Lý do:** Đảm bảo một nguồn sự thật cho địa chỉ, tọa độ, chủ sở hữu; tránh nhân bản tin; cho phép cập nhật hàng loạt.

**Cưỡng chế:**

- FK `listings.property_id NOT NULL`, `listings.unit_id` nullable.
- CHECK: `listing_type = 'RENT'` ⇒ `unit_id IS NOT NULL`.
- CHECK: `unit.property_id = listing.property_id` (trigger hoặc kiểm tra service trong transaction).
- Không cho xóa cứng Property khi còn Listing chưa `ARCHIVED`.

**Kiểm thử:** tạo listing RENT không có unit → 422; tạo listing với unit thuộc property khác → 422; tạo listing SALE không có unit → 201.

---

### BR-02 — Tương thích giữa loại hình và loại giao dịch

**Phát biểu:**

| `property_category` | `listing_type` hợp lệ |
| ------------------- | --------------------- |
| `BOARDING_ROOM`     | Chỉ `RENT`            |
| `APARTMENT_HOUSE`   | Chỉ `RENT`            |
| `COMMERCIAL_SPACE`  | `RENT` hoặc `SALE`    |
| `SALE_TRANSFER`     | Chỉ `SALE`            |

**Lý do:** Ngăn dữ liệu vô nghĩa (ví dụ "bán phòng trọ theo tháng") và giúp bộ lọc public chính xác.

**Cưỡng chế:** Zod refine ở `packages/validation` + CHECK constraint ở database + kiểm tra service khi đổi category.

**Kiểm thử:** mọi tổ hợp 4×2, chỉ 6 tổ hợp hợp lệ được pass.

---

### BR-03 — Một đơn vị cho thuê chỉ có tối đa một tin RENT đang hiệu lực

**Phát biểu:** Với mỗi `unit_id`, tại một thời điểm chỉ được tồn tại tối đa **một** Listing `RENT` ở trạng thái `PUBLISHED` hoặc `NEEDS_VERIFICATION`. Các bản `DRAFT`, `REJECTED`, `ARCHIVED`, `RENTED_SOLD` không tính. Với `SALE_TRANSFER`, mỗi `property_id` chỉ có tối đa một Listing `SALE` đang hiệu lực, trừ khi các listing trỏ tới các unit khác nhau (bán từng phần).

**Lý do:** Chống trùng lặp và tranh chấp giá; đảm bảo khách không thấy cùng một phòng với hai giá.

**Cưỡng chế:** partial unique index:

```sql
CREATE UNIQUE INDEX uq_listings_active_rent_per_unit
ON listings (unit_id)
WHERE listing_type = 'RENT'
  AND status IN ('PUBLISHED', 'NEEDS_VERIFICATION')
  AND deleted_at IS NULL;
```

**Kiểm thử:** publish tin thứ hai cho cùng unit → 409 `DUPLICATE_ACTIVE_LISTING`.

---

### BR-04 — Chống trùng tài sản: bán kính 50m + SĐT chuẩn hóa + địa chỉ

**Phát biểu:** Khi tạo Property mới, hệ thống phải kiểm tra trùng theo thứ tự:

1. **Trùng mạnh (block):** có Partner cùng `phone_hash` **và** tọa độ thật cách ≤ 50m **và** cùng `property_category` → trả `409 DUPLICATE_PROPERTY`, gợi ý property hiện có để gộp.
2. **Trùng vừa (warn + cần xác nhận):** cùng `phone_hash` nhưng cách 50–200m, hoặc cách ≤ 50m nhưng khác partner → trả `409 DUPLICATE_SUSPECTED` kèm danh sách ứng viên; người dùng phải chọn "đây là tài sản khác" kèm lý do, ghi audit.
3. **Trùng địa chỉ:** chuẩn hóa địa chỉ (bỏ dấu, lowercase, bỏ từ "hẻm", "kiệt", gộp khoảng trắng) và so khớp ≥ 90% (trigram) trong cùng phường → cảnh báo.

**Lý do:** Một khu trọ thường được nhiều môi giới chào; nhập trùng làm loãng dữ liệu và tranh chấp hoa hồng.

**Cưỡng chế:**

- Hàm `GeoService.findNearbyProperties(lng, lat, radiusMeters)` dùng `ST_DWithin(exact_location, point, 50)` + GiST index.
- Hàm `PhoneService.hash(normalizedPhone)` dùng HMAC-SHA256 với pepper từ secret manager.
- Endpoint `POST /internal/properties/check-duplicate` trả danh sách ứng viên trước khi tạo.
- Gộp tài sản (`merge`) chỉ Admin, giữ lịch sử trong `audit_logs`.

**Kiểm thử:** hai property cùng partner, cách 30m → block; cách 120m → warn; khác partner cách 40m → warn; cùng địa chỉ text nhưng khác phường → không warn.

---

### BR-05 — Chuẩn hóa & bảo vệ số điện thoại của Partner

**Phát biểu:**

- SĐT nhập vào được chuẩn hóa về dạng `84XXXXXXXXX` (bỏ `+`, bỏ số `0` đầu, bỏ khoảng trắng/dấu chấm/gạch).
- Chỉ lưu `phone_hash` (HMAC-SHA256, pepper) để so trùng và `phone_encrypted` (AES-256-GCM) để hiển thị khi được phép; cộng thêm `phone_last4` để nhân viên nhận diện.
- Không lưu plaintext ở bất kỳ bảng, log, backup logic nào.
- Một `phone_hash` chỉ được gắn với tối đa một Partner chưa bị xóa mềm (unique partial index). Nếu nhập lại, hệ thống gợi ý Partner cũ.

**Lý do:** Chống trùng nguồn hàng mà không biến database thành kho SĐT plaintext; giảm thiệt hại nếu DB bị lộ.

**Cưỡng chế:** `packages/validation` chuẩn hóa; `CryptoService` mã hóa; unique index `uq_partners_phone_hash_active`.

**Kiểm thử:** `+84 909 123 456`, `0909.123.456`, `0909123456` cho cùng hash; giải mã trả đúng số; DB không chứa chuỗi `0909123456`.

---

### BR-06 — Kiểm duyệt chéo & tách nhiệm vụ

**Phát biểu:**

1. Người tạo Listing không được duyệt/từ chối Listing đó, kể cả `SUPER_ADMIN`.
2. `Moderator` chỉ duyệt được Listing ở `PENDING_REVIEW`.
3. Từ chối bắt buộc có `reason_code` thuộc danh mục chuẩn và ghi chú ≥ 20 ký tự nếu chọn `OTHER`.
4. `SALE_TRANSFER` có `price_amount ≥ 10.000.000.000` VND cần **hai** lần duyệt của hai người khác nhau, khác người tạo.
5. Không ai được tự nâng quyền; thay đổi role phải do người khác thực hiện, có 2FA lại và ghi audit.
6. Mọi hành động duyệt/từ chối/ẩn/hiện ghi `moderation_logs` + `audit_logs`.

**Danh mục `reason_code` khi từ chối:**

| Mã                  | Ý nghĩa                                            |
| ------------------- | -------------------------------------------------- |
| `INSUFFICIENT_INFO` | Thiếu thông tin bắt buộc (giá, diện tích, địa chỉ) |
| `WRONG_CATEGORY`    | Sai loại hình/loại giao dịch                       |
| `DUPLICATE`         | Trùng tài sản/tin đã có                            |
| `UNVERIFIED_SUPPLY` | Không xác minh được nguồn/chủ nhà                  |
| `LOW_QUALITY_MEDIA` | Ảnh mờ, thiếu, không đúng thực tế                  |
| `PRICE_ANOMALY`     | Giá bất thường so với thị trường                   |
| `LEGAL_RISK`        | Pháp lý không rõ (đặc biệt SALE_TRANSFER)          |
| `POLICY_VIOLATION`  | Nội dung vi phạm quy định                          |
| `OTHER`             | Khác, bắt buộc ghi chú                             |

**Lý do:** Chống gian lận nội bộ, đảm bảo chất lượng nguồn hàng — đây là lợi thế cạnh tranh cốt lõi.

**Cưỡng chế:** `ListingPolicy.assertCanModerate(actor, listing)` ném `SELF_APPROVAL_FORBIDDEN`; CHECK `created_by <> approved_by` ở `moderation_logs`; service đếm số approval cho giao dịch lớn.

**Kiểm thử:** self-approve → 403; thiếu reason → 422; giao dịch 12 tỷ với 1 approval → 409 `DUAL_APPROVAL_REQUIRED`; 2 approval khác nhau → 200.

---

### BR-07 — Hạn xác minh (TTL) theo dòng sản phẩm

**Phát biểu:** Mỗi Listing `PUBLISHED` có `expires_at`:

| Loại               | TTL mặc định | Ghi chú                              |
| ------------------ | ------------ | ------------------------------------ |
| `BOARDING_ROOM`    | 7 ngày       | Biến động nhanh, sinh viên hỏi nhiều |
| `APARTMENT_HOUSE`  | 10 ngày      | Ít biến động hơn                     |
| `COMMERCIAL_SPACE` | 10 ngày      | Chủ nhà thường báo muộn              |
| `SALE_TRANSFER`    | 10 ngày      | Giá trị lớn, cần xác minh kỹ         |

`expires_at = verified_at + TTL`. Khi duyệt lần đầu, `verified_at = now()`. Admin có thể cấu hình TTL trong khoảng 7–10 ngày, không được ngoài khoảng này nếu chưa có ADR mới.

**Lý do:** Chống tin ảo/tin cũ — cam kết cốt lõi với khách hàng.

**Cưỡng chế:** service tính khi publish; CHECK `expires_at > verified_at`; cron quét mỗi giờ.

**Kiểm thử:** publish BOARDING_ROOM → `expires_at = verified_at + 7 ngày`; publish SALE → +10 ngày; cấu hình 3 ngày → 422.

---

### BR-08 — Xử lý khi hết hạn xác minh

**Phát biểu:** Vòng đời tự động:

1. **T−48h:** tạo thông báo nhắc `Supply Collector` phụ trách và `Moderator` (in-app + email/Zalo tùy cấu hình).
2. **T0 (`expires_at`):** cron chuyển `PUBLISHED → NEEDS_VERIFICATION`, ghi `moderation_logs` với `actor = System`, `is_system = true`; Listing **biến mất khỏi tìm kiếm, bộ lọc, sitemap** ngay lập tức nhưng trang chi tiết vẫn trả `410` kèm gợi ý tin tương tự (giữ SEO, không trả 404).
3. **T+72h:** nếu vẫn chưa xác minh, chuyển `ARCHIVED`, ghi lý do `TTL_EXPIRED`.
4. Trong suốt thời gian `NEEDS_VERIFICATION`, Listing không được tạo lead mới; lead cũ vẫn xử lý bình thường.

**Lý do:** Khách không bao giờ xem tin quá cũ; chủ nhà không bị làm phiền bởi khách hỏi phòng đã cho thuê.

**Cưỡng chế:** BullMQ repeatable job `listing.ttl.scan` mỗi giờ; query có index `(status, expires_at)`; transaction theo batch 500 bản ghi; idempotent.

**Kiểm thử:** giả lập `expires_at = now() - 1 phút` → cron chạy → status `NEEDS_VERIFICATION`; không xuất hiện trong `GET /public/listings`; sau 72h → `ARCHIVED`; chạy cron 2 lần không tạo log trùng.

---

### BR-09 — Xác minh lại phải có bằng chứng

**Phát biểu:** Để đưa Listing từ `NEEDS_VERIFICATION` về `PUBLISHED`, phải:

1. Có ít nhất một trong: cuộc gọi xác nhận (ghi `lead_activities`/`verification_note`), ảnh mới trong 24h, hoặc chủ nhà xác nhận qua Zalo (ghi chú + mã tham chiếu).
2. Người xác minh phải khác người tạo nếu Listing ở trạng thái này do TTL (tránh tự gia hạn khống). Nếu người tạo chính là người duy nhất có thông tin, cần Moderator phê duyệt lại.
3. Cập nhật `verified_at = now()`, `expires_at = now() + TTL`, `last_verified_by`.
4. Ghi `moderation_logs` action `REVERIFY` + `audit_logs`.

**Lý do:** Tránh việc "bấm gia hạn" hình thức mà không kiểm tra thực tế.

**Cưỡng chế:** service yêu cầu `verificationEvidence` enum + note; policy chặn self-reverify.

**Kiểm thử:** reverify không evidence → 422; reverify bởi người tạo không có moderator → 403; đủ điều kiện → `expires_at` mới đúng.

---

### BR-10 — Nhất quán số lượng phòng trống

**Phát biểu:**

- `0 ≤ available_room_count ≤ total_room_count`.
- Khi `available_room_count` giảm về 0, tất cả Listing RENT đang hiệu lực của unit đó tự chuyển `RENTED_SOLD` sau 15 phút (cho phép hoàn tác nhập nhầm), ghi log hệ thống.
- Khi tăng từ 0 lên > 0, Listing `RENTED_SOLD` không tự publish lại; cần người dùng bấm "Mở lại" và hệ thống kiểm tra TTL.
- Tổng `available_room_count` của các unit không được vượt `property.total_units` nếu property khai báo tổng.

**Lý do:** Tránh khách gọi vào phòng đã hết; tránh dữ liệu tự mâu thuẫn.

**Cưỡng chế:** CHECK constraint; trigger/service cập nhật; job delayed 15 phút có thể hủy nếu số lượng được sửa lại.

**Kiểm thử:** set available = 0 → sau job listing `RENTED_SOLD`; sửa lại 2 trong 10 phút → job bị hủy, listing vẫn `PUBLISHED`; set available > total → 422.

---

### BR-11 — Giá, cọc và phí phải minh bạch

**Phát biểu:**

1. Giá thuê hiển thị theo **tháng**, đơn vị VND, làm tròn đến 1.000 VND. Không hiển thị giá "thương lượng" cho thuê (trừ `COMMERCIAL_SPACE` được phép `price_amount = null` + `price_note = "Thương lượng"`).
2. Với khu trọ nhiều hạng, hiển thị dải giá `từ X đến Y` và liệt kê từng hạng.
3. Phải hiển thị rõ: tiền cọc, điện (đ/ kWh), nước (đ/m³ hoặc đ/người), internet, gửi xe, phí dịch vụ, rác — nếu có. Không được ẩn phí bắt buộc.
4. Giá bán hiển thị tổng giá và giá/m² (nếu có diện tích đất).
5. Kiểm tra biên giá hợp lý (soft warning, không block): phòng trọ < 300.000đ hoặc > 15.000.000đ/tháng; căn hộ < 1.000.000đ hoặc > 50.000.000đ/tháng; mặt bằng < 2.000.000đ hoặc > 200.000.000đ/tháng; bán < 200.000.000đ hoặc > 100 tỷ. Vượt biên phải nhập lý do, Moderator xem xét.
6. Không hiển thị hoa hồng, chiết khấu nội bộ, giá chủ nhà chốt riêng.

**Lý do:** Minh bạch là yếu tố chống "câu khách"; bảo vệ biên lợi nhuận nội bộ.

**Cưỡng chế:** Zod schema + `PriceAnomalyService` + DTO public không có trường hoa hồng.

**Kiểm thử:** giá âm → 422; thiếu phí bắt buộc → warning; hoa hồng không xuất hiện trong JSON public.

---

### BR-12 — Thông tin liên hệ không bao giờ xuất hiện công khai

**Phát biểu:** API public và mọi trang web public **không** chứa: SĐT chủ nhà, SĐT môi giới, SĐT nội bộ, email, số CCCD, tên đầy đủ của chủ nhà (chỉ hiển thị "Chủ nhà" hoặc "Môi giới liên kết"), mã partner, ghi chú nội bộ. CTA duy nhất là form "Đặt lịch xem / Nhận tư vấn".

**Lý do:** Bảo vệ nguồn hàng khỏi bị cắt cầu; tuân thủ nguyên tắc tối thiểu hóa dữ liệu.

**Cưỡng chế:** `PublicListingResponseDto` allow-list; test quét JSON + HTML + JSON-LD; CSP không cho inline script lạ.

**Kiểm thử:** gọi toàn bộ endpoint public → không khớp regex SĐT Việt Nam (`/(0|\+84)\d{9,10}/`); không có khóa cấm.

---

### BR-13 — Làm lệch tọa độ công khai 100–200m (deterministic)

**Phát biểu:**

- `public_location` được sinh từ `exact_location` bằng thuật toán ở [`02` mục 6](./02-system-architecture-and-security.md#6-làm-lệch-tọa-độ-coordinate-obfuscation), khoảng cách **100m ≤ d ≤ 200m**, hướng ngẫu nhiên nhưng **deterministic** theo `property_id` + `salt`.
- `public_radius_m = 150`; UI hiển thị vòng tròn bán kính tương đối, không ghim chính xác.
- Khi `exact_location` thay đổi, `public_location` phải sinh lại trong cùng transaction.
- Không bao giờ trả `exact_location`, không suy ra được từ nhiều lần gọi (vì deterministic, không jitter).
- `public_location` phải nằm trên đất liền Việt Nam; nếu điểm lệch rơi ra biển/sông lớn, xoay hướng ±15° và thử lại tối đa 8 lần, sau đó giảm khoảng cách về 100m.

**Lý do:** Khách đủ biết khu vực để quyết định, nhưng không thể đến gõ cửa hoặc dùng để tranh nguồn.

**Cưỡng chế:** `GeoService.obfuscate()`; test khoảng cách; CHECK `public_radius_m BETWEEN 100 AND 200`.

**Kiểm thử:** 10.000 lần sinh cho cùng property → cùng một điểm; khoảng cách luôn trong [100, 200]; khác property → khác điểm; đảo cực trị (lat/lng) bị phát hiện.

---

### BR-14 — Che địa chỉ thật

**Phát biểu:**

- `exact_address` (số nhà, hẻm, kiệt) chỉ lưu nội bộ.
- `public_address` hiển thị tối đa: **đường + phường + quận + thành phố**, hoặc **khu vực + khoảng cách tới landmark** (ví dụ "Cách ĐH Y Dược 800m, phường An Khánh, Ninh Kiều").
- Không hiển thị số nhà, số hẻm, tên chủ nhà, số căn hộ trong bất kỳ ngữ cảnh public.
- Với `SALE_TRANSFER`, được hiển thị tên đường nhưng vẫn ẩn số nhà.

**Lý do:** Địa chỉ chính xác + SĐT là bộ đôi đủ để cắt cầu; địa chỉ một mình cũng đủ để tìm ra nhà.

**Cưỡng chế:** service tạo `public_address` khi lưu; DTO chỉ trả `public_address`; test regex số nhà.

**Kiểm thử:** `exact_address = "123/45 Hẻm 6, Trần Nam Phú"` → public không chứa `123`, `45`, `6`.

---

### BR-15 — Media công khai phải qua pipeline

**Phát biểu:** Mọi ảnh/video public phải:

1. Strip EXIF (đặc biệt GPS) và metadata thiết bị.
2. Tạo các variant: `thumb` 400px, `detail` 1200px, `og` 1200×630 (WebP + AVIF); video 720×1280 H.264/AAC, ≤ 60s, có poster.
3. Đóng watermark logo + domain, góc dưới phải, opacity 0.55.
4. Chỉ hiển thị ảnh có `status = READY`; ảnh `PROCESSING`/`FAILED` không được trả ra public.
5. Tối đa 20 ảnh và 2 video cho một Listing; ảnh đầu tiên là cover.

**Lý do:** Chống lấy cắp ảnh, giảm dung lượng, bảo vệ vị trí nhà qua GPS trong EXIF.

**Cưỡng chế:** `MediaService` + BullMQ; `media_assets.status`; test magic bytes; virus scan.

**Kiểm thử:** upload ảnh có GPS → file output không còn EXIF GPS; mọi variant tồn tại; ảnh chưa READY không xuất hiện trong DTO.

---

### BR-16 — Giấy tờ pháp lý lưu private tuyệt đối

**Phát biểu:** Sổ hồng, sổ đỏ, hợp đồng ký gửi, CCCD, giấy phép kinh doanh:

- `is_private = true`, bucket `private-docs-bucket`, không qua CDN.
- Chỉ truy cập bằng signed URL ≤ 300 giây, do endpoint có phân quyền sinh ra.
- Mỗi lần sinh signed URL ghi `audit_logs` action `PRIVATE_DOC_ACCESS`.
- Không watermark, không resize làm mất chi tiết, không index, không xuất hiện trong sitemap hay backup công khai.

**Lý do:** Rò rỉ giấy tờ là rủi ro pháp lý và danh dự nghiêm trọng.

**Cưỡng chế:** bucket policy; service tách `public`/`private`; test không có URL private trong DTO public; signed URL ngắn hạn.

**Kiểm thử:** gọi endpoint public → không có `private` URL; signed URL hết hạn sau 300s; user không đủ quyền → 403 và không có audit giả.

---

### BR-17 — Vòng đời Lead & độc quyền Claim

**Phát biểu:**

1. Khách gửi form → Lead `NEW`, mã tra cứu dạng `LD-YYMMDD-XXXX`, không cần đăng nhập.
2. Một Lead chỉ có **một** người `claimed_by` tại một thời điểm.
3. Claim mặc định 24 giờ (`claim_expires_at`); hết hạn tự nhả (release) về `NEW`, ghi activity.
4. Người claim phải thuộc tỉnh của Lead (nếu có cấu hình scope) và có role `CONTACT_OPERATOR`/`ADMIN`.
5. Không được claim Lead đã `CLOSED_*` hoặc `SPAM`.
6. Chống trùng: cùng `customer_phone_hash` + cùng `listing_id` trong 24h → trả Lead cũ, không tạo mới (idempotent), trừ khi nội dung khác biệt rõ.
7. Lead `NEW` quá 48h không ai claim → cảnh báo cho Admin; quá 7 ngày → `CLOSED_LOST` lý do `NO_RESPONSE`.
8. Mọi chuyển trạng thái ghi `lead_activities` (ai, lúc nào, từ đâu).

**Lý do:** Tránh hai sale gọi cùng khách, tránh bỏ rơi khách, tạo dữ liệu chuyển đổi chính xác.

**Cưỡng chế:** transaction + `SELECT FOR UPDATE`; partial index `(status, created_at)`; job `lead.claim.expiry`.

**Kiểm thử:** 2 sale claim đồng thời → 1 thành công, 1 nhận 409; hết 24h → `NEW`; claim lead đã đóng → 409.

---

### BR-18 — Mở khóa SĐT chỉ qua Claim + Audit

**Phát biểu:** Tuân thủ Luật 5 của [`AGENTS.md`](../AGENTS.md):

- Chỉ endpoint `POST /internal/leads/:id/contact-reveal` trả SĐT/địa chỉ thật/hoa hồng.
- Điều kiện: người gọi là `claimed_by`, claim còn hạn, trạng thái hợp lệ, có `reason` ≥ 10 ký tự, `fields` hợp lệ.
- Ghi `audit_logs` trong cùng transaction; nếu ghi audit thất bại, rollback và trả 500.
- Rate limit: tối đa 30 lần reveal/người/giờ; 200 lần/người/ngày; vượt → 429 + cảnh báo.
- Không log số đã reveal; response có header `Cache-Control: no-store`.

**Lý do:** Đây là điểm rò rỉ nguy hiểm nhất; audit là bằng chứng pháp lý khi có tranh chấp.

**Cưỡng chế:** `LeadPolicy.assertCanReveal()`; audit interceptor; test lỗi audit; rate limiter Redis.

**Kiểm thử:** 4 tình huống ở Luật 5; kiểm tra bảng audit có `ip`, `request_id`, `reason`; response không cache.

---

### BR-19 — Bảo vệ PII trong log, export và môi trường

**Phát biểu:**

1. Log ứng dụng phải mask SĐT (`0909***123`), email (`a***@gmail.com`), CCCD (`******1234`).
2. Không log body của request chứa `password`, `token`, `otp`, `refresh_token`, `phone`.
3. Export CSV/Excel chỉ dành cho Admin; cột SĐT được mask trừ khi có quyền `PII_EXPORT` và mỗi lần export ghi audit.
4. Môi trường staging dùng dữ liệu giả hoặc đã ẩn danh; không copy DB production.
5. Backup mã hóa at-rest; thời gian lưu audit 24 tháng, lead 24 tháng, log ứng dụng 30 ngày.
6. Xóa theo yêu cầu: ẩn danh hóa (`customer_phone_encrypted = null`, hash giữ lại để chống trùng) sau 24 tháng.

**Lý do:** Tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân và giảm thiệt hại khi sự cố.

**Cưỡng chế:** logger serializer; lint cấm `console.log`; policy export; script ẩn danh hóa.

**Kiểm thử:** gửi request có SĐT → log không chứa chuỗi đầy đủ; export không có quyền → 403; user thường không thấy nút export.

---

### BR-20 — Phạm vi tỉnh thành & mở rộng

**Phát biểu:**

1. Mọi Property, Listing, Landmark, Partner, Lead đều có `province_id`.
2. Slug Listing unique theo `(province_id, slug)`; slug toàn hệ thống có thể trùng giữa các tỉnh.
3. Tìm kiếm mặc định giới hạn theo tỉnh đang chọn; không trộn kết quả Cần Thơ và TP.HCM trong một lần phân trang.
4. Nhân sự có `user_province_scopes`; nếu rỗng, được hiểu là toàn quốc (chỉ Admin/Super Admin).
5. Chống trùng chỉ so trong cùng tỉnh (điện thoại có thể trùng giữa các tỉnh do nhập sai, nhưng 50m đã đủ phân biệt).
6. Khi mở tỉnh mới: seed địa giới + landmark + ít nhất 10 tài sản thật trước khi bật public.

**Lý do:** Tránh phải migrate dữ liệu khi mở rộng; tránh xung đột slug và tranh chấp nguồn hàng.

**Cưỡng chế:** FK NOT NULL; composite unique; query luôn có `province_id`; middleware kiểm tra scope.

**Kiểm thử:** tạo 2 listing cùng slug khác tỉnh → OK; cùng tỉnh → 409; user scope Cần Thơ truy cập lead Hà Nội → 403.

---

### BR-21 — SEO, slug và canonical

**Phát biểu:**

1. Slug sinh từ tiêu đề + khu vực, bỏ dấu tiếng Việt, lowercase, gạch nối; tối đa 90 ký tự; không chứa UUID.
2. Ví dụ: `phong-tro-gan-dai-hoc-y-duoc-can-tho-2-trieu`.
3. Nếu trùng, thêm hậu tố `-2`, `-3`; không dùng timestamp ngẫu nhiên.
4. Trang chi tiết có canonical tự tham chiếu; trang lọc có canonical về trang gốc của khu vực; trang `NEEDS_VERIFICATION` trả `410` + `noindex`.
5. Sitemap chỉ chứa `PUBLISHED`, chia theo tỉnh/loại, cập nhật mỗi 6 giờ.
6. JSON-LD `RealEstateListing` chỉ chứa dữ liệu public; không chứa `telephone`, `address.streetAddress` chi tiết.
7. Đổi slug phải redirect 301 từ slug cũ; lưu `slug_history`.

**Lý do:** SEO là kênh thu hút chính; slug bẩn hoặc 404 hàng loạt làm mất thứ hạng.

**Cưỡng chế:** `SlugService`; bảng `listing_slug_history`; test canonical; sitemap generator.

**Kiểm thử:** tiêu đề tiếng Việt có dấu → slug đúng; đổi slug → 301; tin NEEDS_VERIFICATION không có trong sitemap và có `noindex`.

---

### BR-22 — Quy tắc đặc thù cho từng dòng sản phẩm

#### BR-22.1 — `BOARDING_ROOM` (Phòng trọ / KTX / Sleepbox)

- Bắt buộc: giá thuê, diện tích (hoặc loại phòng), sức chứa tối đa, giá điện, giá nước, hình thức tính nước, có gác/xếp hay không, giờ giấc (giờ đóng cửa nếu có), chỗ để xe.
- `unit_category` ∈ `SINGLE_ROOM`, `DORM_BED`, `SLEEPBOX`, `SHARED_ROOM`.
- Giá điện phải ghi rõ đơn giá; nếu "theo giá nhà nước" thì `electricity_billing_mode = STATE_RATE`.
- Không cho phép `price_amount` thấp hơn 300.000đ/tháng mà không có lý do (BR-11).
- Nếu là KTX/sleepbox theo giường, `price_unit = PER_MONTH_PER_PERSON` và `max_occupants` mô tả số người/giường.
- Bắt buộc có ảnh phòng, ảnh WC, ảnh lối vào (tối thiểu 3 ảnh) trước khi duyệt.
- Hiển thị cảnh báo nếu `curfew_time` khác `null` để khách biết.

#### BR-22.2 — `APARTMENT_HOUSE` (Căn hộ mini / Studio / Nhà nguyên căn)

- Bắt buộc: số phòng ngủ, số WC, diện tích, tình trạng nội thất (`furnished_level`), tiền cọc (số tháng), thời hạn hợp đồng tối thiểu, có cho nấu ăn/ nuôi thú cưng/ người nước ngoài không.
- Nhà nguyên căn phải ghi số tầng, có sân/thượng không, hẻm rộng bao nhiêu mét, có chỗ đậu ô tô không.
- Căn hộ mini trong tòa nhà phải ghi tầng, thang máy, giờ giấc, phí quản lý.
- Không cho `max_occupants` vượt quá 2 người/phòng ngủ mà không có ghi chú.
- Video review 9:16 được ưu tiên hiển thị trước ảnh.

#### BR-22.3 — `COMMERCIAL_SPACE` (Mặt bằng kinh doanh / Văn phòng)

- Bắt buộc: bề ngang mặt tiền, chiều sâu, tổng diện tích sử dụng, lộ giới/đường trước mặt (nếu biết), tải trọng sàn (với văn phòng/tầng cao), giờ mở cửa của tòa nhà, PCCC (đã nghiệm thu hay chưa), có cho cải tạo không.
- Với mặt bằng trong chợ/kiosk: ghi rõ vị trí sạp, ngành hàng được phép.
- Với văn phòng: ghi rõ giá đã gồm phí quản lý/điện/điều hòa chưa.
- Cho phép `price_amount = null` + `price_note = "Thương lượng"`; nhưng nếu có giá thì phải theo BR-11.
- Bắt buộc ảnh mặt tiền và ảnh không gian bên trong.
- Cảnh báo nếu ngành hàng của khách không phù hợp quy hoạch (dựa trên ghi chú nội bộ; không tự động chặn ở Phase 1).

#### BR-22.4 — `SALE_TRANSFER` (Mua bán / Sang nhượng)

- Bắt buộc: `legal_status` ∈ `SO_HONG`, `SO_DO`, `GIAY_TAY`, `DANG_CHO_SO`, `HOP_DONG_MUA_BAN`, `VI_BANG`; diện tích đất; diện tích sàn; hướng; số tầng; tình trạng quy hoạch; giá; hoa hồng (nội bộ).
- `GIAY_TAY`, `VI_BANG`, `DANG_CHO_SO` phải có cảnh báo công khai "Pháp lý cần kiểm tra thêm" và **không** được gắn nhãn "Sổ hồng".
- Bắt buộc upload ít nhất một giấy tờ pháp lý vào private bucket trước khi `PUBLISHED` (Moderator kiểm tra, không hiển thị public).
- Giá ≥ 10 tỷ cần dual approval (BR-06).
- Sang nhượng quán/kinh doanh: ghi rõ giá sang nhượng bao gồm thiết bị/hàng tồn kho không, thời hạn hợp đồng thuê còn lại, tiền cọc hiện tại.
- Không hiển thị tên chủ sở hữu hay số nhà; chỉ hiển thị đường + phường + quận.
- Không cho phép `price_amount = 0` hoặc "miễn phí".

---

## 6. Sơ đồ trạng thái

### 6.1. Vòng đời Tin đăng (Listing)

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Collector tạo
    DRAFT --> PENDING_REVIEW: submit
    PENDING_REVIEW --> PUBLISHED: approve (khác người tạo)
    PENDING_REVIEW --> REJECTED: reject + reason
    PENDING_REVIEW --> DRAFT: request_changes
    REJECTED --> DRAFT: sửa & gửi lại
    DRAFT --> ARCHIVED: hủy bản nháp
    PUBLISHED --> NEEDS_VERIFICATION: hết expires_at
    PUBLISHED --> PAUSED: unpublish chủ động
    PAUSED --> PUBLISHED: republish (còn hạn)
    NEEDS_VERIFICATION --> PUBLISHED: reverify + evidence
    NEEDS_VERIFICATION --> ARCHIVED: quá 72h không xác minh
    PUBLISHED --> RENTED_SOLD: hết phòng / chốt
    RENTED_SOLD --> PUBLISHED: mở lại (còn hạn, còn phòng)
    PUBLISHED --> ARCHIVED: ngừng cung cấp
    RENTED_SOLD --> ARCHIVED: ngừng cung cấp
    REJECTED --> ARCHIVED: bỏ
    ARCHIVED --> [*]
```

**Bảng chuyển trạng thái & điều kiện:**

| Từ                        | Sang                 | Ai được làm                         | Điều kiện                                                                | Ghi log                   |
| ------------------------- | -------------------- | ----------------------------------- | ------------------------------------------------------------------------ | ------------------------- |
| `DRAFT`                   | `PENDING_REVIEW`     | Collector (chủ tin), Admin          | Đủ trường bắt buộc, ≥1 ảnh READY                                         | `moderation_logs: SUBMIT` |
| `PENDING_REVIEW`          | `PUBLISHED`          | Moderator/Admin khác người tạo      | Không self-approve; đủ điều kiện sản phẩm; dual approval nếu giá ≥ 10 tỷ | `APPROVE` + `audit_logs`  |
| `PENDING_REVIEW`          | `REJECTED`           | Moderator/Admin                     | Có `reason_code`; `OTHER` cần note ≥ 20 ký tự                            | `REJECT`                  |
| `PENDING_REVIEW`          | `DRAFT`              | Moderator/Admin                     | Yêu cầu chỉnh sửa                                                        | `REQUEST_CHANGES`         |
| `PUBLISHED`               | `NEEDS_VERIFICATION` | System (cron)                       | `now() ≥ expires_at`                                                     | `AUTO_EXPIRE`             |
| `NEEDS_VERIFICATION`      | `PUBLISHED`          | Moderator/Admin/Collector được giao | Có evidence; khác người tạo nếu do TTL                                   | `REVERIFY`                |
| `NEEDS_VERIFICATION`      | `ARCHIVED`           | System (cron)                       | Quá 72h                                                                  | `AUTO_ARCHIVE`            |
| `PUBLISHED`               | `PAUSED`             | Moderator/Admin                     | Chủ động tạm ẩn                                                          | `UNPUBLISH`               |
| `PAUSED`                  | `PUBLISHED`          | Moderator/Admin                     | Còn hạn, còn phòng                                                       | `REPUBLISH`               |
| `PUBLISHED`/`RENTED_SOLD` | `ARCHIVED`           | Moderator/Admin                     | Ngừng cung cấp                                                           | `ARCHIVE`                 |
| `PUBLISHED`               | `RENTED_SOLD`        | System (BR-10) hoặc Admin           | `available_room_count = 0`                                               | `AUTO_SOLD_OUT`           |
| `RENTED_SOLD`             | `PUBLISHED`          | Moderator/Admin                     | Còn phòng + còn hạn                                                      | `REOPEN`                  |

**Bất biến:**

- Không có đường tắt từ `DRAFT` → `PUBLISHED`.
- Không có đường tắt từ `REJECTED` → `PUBLISHED`.
- `ARCHIVED` là trạng thái cuối; muốn đăng lại phải tạo bản mới (giữ liên kết `previous_listing_id` để tham chiếu).
- `PUBLISHED` luôn có `verified_at` và `expires_at`.

### 6.2. Vòng đời Lead

```mermaid
stateDiagram-v2
    [*] --> NEW: khách gửi form
    NEW --> CLAIMED: operator claim 24h
    NEW --> DUPLICATE: trùng SĐT + listing trong 24h
    NEW --> SPAM: honeypot / rate limit / nội dung rác
    CLAIMED --> CONTACTED: liên hệ lần đầu
    CLAIMED --> NEW: hết 24h / nhả (event RELEASED)
    NEW --> CLAIMED: operator claim lại
    CONTACTED --> VIEWING_SCHEDULED: hẹn xem
    CONTACTED --> CLOSED_LOST: khách không còn nhu cầu
    CONTACTED --> CLOSED_WON: chốt nhanh
    VIEWING_SCHEDULED --> VIEWING_DONE: khách đã xem
    VIEWING_SCHEDULED --> CLOSED_LOST: khách không đến / hủy
    VIEWING_DONE --> CLOSED_WON: chốt thuê/mua
    VIEWING_DONE --> CLOSED_LOST: không chốt
    CLAIMED --> CLOSED_LOST: không liên hệ được
    CLOSED_WON --> [*]
    CLOSED_LOST --> [*]
    DUPLICATE --> [*]
    SPAM --> [*]
```

**Quy tắc chuyển trạng thái Lead:**

| Từ                         | Sang                | Ai                | Bắt buộc                                                                |
| -------------------------- | ------------------- | ----------------- | ----------------------------------------------------------------------- |
| `NEW`                      | `CLAIMED`           | Operator/Admin    | Có quyền tỉnh; lead chưa bị claim; set `claim_expires_at = now() + 24h` |
| `CLAIMED`                  | `CONTACTED`         | Người claim       | Ghi `first_contacted_at`, kênh liên hệ, kết quả                         |
| `CLAIMED`/`CONTACTED`      | `NEW` (release)     | Người claim/Admin | Ghi lý do; `claimed_by = null`; ghi activity `RELEASED`                 |
| `CONTACTED`                | `VIEWING_SCHEDULED` | Người claim       | Có `desired_viewing_at`, địa điểm (nội bộ)                              |
| `VIEWING_SCHEDULED`        | `VIEWING_DONE`      | Người claim       | Ghi kết quả buổi xem                                                    |
| `VIEWING_DONE`/`CONTACTED` | `CLOSED_WON`        | Người claim/Admin | Ghi `deal_value`, `closed_at`                                           |
| Bất kỳ trạng thái mở       | `CLOSED_LOST`       | Người claim/Admin | `lost_reason` bắt buộc                                                  |
| `NEW` quá 7 ngày           | `CLOSED_LOST`       | System            | `NO_RESPONSE`                                                           |

**Bất biến:**

- `CLOSED_WON`/`CLOSED_LOST` là trạng thái cuối; không mở lại (tạo lead mới nếu khách quay lại).
- Không thể `CLOSED_WON` khi chưa `CONTACTED`.
- `claimed_by` phải là user có role phù hợp tại thời điểm claim.
- Mọi chuyển trạng thái có ít nhất một `lead_activities`.

---

## 7. Luồng nghiệp vụ chi tiết

### 7.1. Thu thập & nhập nguồn (Supply Intake)

```mermaid
sequenceDiagram
    autonumber
    participant O as Chủ nhà / Broker
    participant C as Supply Collector
    participant API as apps/api
    participant DB as PostgreSQL
    participant M as Moderator

    O->>C: Cung cấp thông tin + ảnh + giấy tờ
    C->>API: POST /internal/partners/check hoặc tạo mới
    API->>DB: Chuẩn hóa SĐT, hash, kiểm tra trùng
    API-->>C: Partner đã tồn tại / tạo mới
    C->>API: POST /internal/properties/check-duplicate (lng, lat)
    API->>DB: ST_DWithin 50m + phone_hash
    API-->>C: Ứng viên trùng (nếu có)
    C->>API: POST /internal/properties + units
    API->>DB: Lưu exact_location, sinh public_location 100–200m
    C->>API: POST /internal/listings (DRAFT)
    C->>API: POST /internal/media/presign + upload
    API-->>C: media PROCESSING → READY (worker)
    C->>API: POST /internal/listings/:id/submit
    API->>DB: status = PENDING_REVIEW
    M->>API: POST /internal/moderation/listings/:id/approve
    API->>DB: status = PUBLISHED, verified_at, expires_at
    API-->>M: OK + audit
```

**Thời gian mục tiêu:** từ lúc nhập xong đến `PUBLISHED` ≤ 24 giờ (SLA nội bộ).

### 7.2. Kiểm duyệt

**Checklist Moderator (hiển thị trong UI duyệt):**

- [ ] Tài sản không trùng (đã chạy check 50m).
- [ ] Giá hợp lý so với khu vực (cảnh báo tự động).
- [ ] Đủ trường bắt buộc theo dòng sản phẩm (BR-22).
- [ ] Ảnh thật, không watermark lạ, không phải ảnh stock.
- [ ] Địa chỉ public không lộ số nhà.
- [ ] SĐT không xuất hiện trong tiêu đề/mô tả/ảnh (OCR ở Phase 4).
- [ ] Với SALE_TRANSFER: có giấy tờ private, pháp lý khớp.
- [ ] Không có dấu hiệu "câu" khách (giá quá thấp so với mô tả).

**SLA:** duyệt trong 4 giờ làm việc; quá 24h → cảnh báo Admin.

### 7.3. TTL & xác minh lại

```mermaid
sequenceDiagram
    autonumber
    participant Cron as Worker Cron
    participant DB as PostgreSQL
    participant N as Notification
    participant C as Collector/Moderator

    Note over Cron: Mỗi giờ
    Cron->>DB: SELECT listings WHERE expires_at BETWEEN now()+48h AND now()+48h+1h
    Cron->>N: Nhắc xác minh trước 48h
    Cron->>DB: UPDATE listings SET status='NEEDS_VERIFICATION' WHERE status='PUBLISHED' AND expires_at<=now()
    Cron->>DB: INSERT moderation_logs (AUTO_EXPIRE)
    Cron->>DB: UPDATE listings SET status='ARCHIVED' WHERE status='NEEDS_VERIFICATION' AND needs_verification_since<=now()-72h
    C->>DB: Kiểm tra thực tế + nhập evidence
    C->>DB: UPDATE status='PUBLISHED', verified_at=now(), expires_at=now()+TTL
    Cron->>DB: Xóa cache search của listing
```

**Chống chạy trùng:** job dùng advisory lock `pg_try_advisory_lock(hashtext('listing.ttl.scan'))`; mỗi batch 500; ghi `job_runs` (hoặc log) với số bản ghi xử lý.

### 7.4. Lead → Claim → Reveal → Close

```mermaid
sequenceDiagram
    autonumber
    participant V as Visitor
    participant W as apps/web
    participant API as apps/api
    participant DB as PostgreSQL
    participant S as Contact Operator
    participant A as audit_logs

    V->>W: Bấm "Đặt lịch xem"
    W->>API: POST /public/leads (idempotency-key)
    API->>DB: INSERT leads (NEW), mask PII
    API-->>W: Mã tra cứu LD-...
    S->>API: POST /internal/leads/:id/claim
    API->>DB: SELECT FOR UPDATE, set claimed_by, claim_expires_at
    API-->>S: Lead đã claim (SĐT vẫn mask)
    S->>API: POST /internal/leads/:id/contact-reveal {reason, fields}
    API->>DB: Kiểm tra claim + status + hạn
    API->>A: INSERT audit_logs (CONTACT_REVEAL, ip, ua, request_id, reason)
    API-->>S: SĐT đã giải mã (no-store)
    S->>API: PATCH /internal/leads/:id/status (CONTACTED)
    S->>API: PATCH ... (VIEWING_SCHEDULED)
    S->>API: PATCH ... (CLOSED_WON) + deal_value
    API->>DB: lead_activities + audit
```

### 7.5. Tìm kiếm quanh điểm mốc

1. Khách chọn landmark (ví dụ "ĐH Y Dược Cần Thơ") + bán kính (1km, 2km, 5km).
2. API lấy `landmarks.location`.
3. Query:

```sql
SELECT l.*
FROM listings l
JOIN properties p ON p.id = l.property_id
WHERE l.status = 'PUBLISHED'
  AND l.deleted_at IS NULL
  AND l.province_id = $1
  AND ST_DWithin(p.public_location, $2::geography, $3)
ORDER BY ST_Distance(p.public_location, $2::geography) ASC, l.is_featured DESC
LIMIT $4 OFFSET $5;
```

4. Khoảng cách hiển thị làm tròn 100m ("Cách 800m"), dựa trên `public_location` (đã lệch), không dựa trên `exact_location`.
5. **Không** trả khoảng cách chính xác đến mét cho khách.

---

## 8. Chỉ số đo lường (KPI) & kiểm soát chất lượng

| Chỉ số                   | Định nghĩa                                                       | Mục tiêu giai đoạn 1         |
| ------------------------ | ---------------------------------------------------------------- | ---------------------------- |
| Tỷ lệ tin còn hạn        | `PUBLISHED / (PUBLISHED + NEEDS_VERIFICATION + ARCHIVED do TTL)` | ≥ 90%                        |
| Thời gian duyệt trung vị | Từ `SUBMIT` đến `APPROVED`                                       | ≤ 4 giờ làm việc             |
| Tỷ lệ từ chối            | `REJECTED / SUBMITTED`                                           | 10–20% (thấp quá = duyệt ẩu) |
| Tỷ lệ trùng phát hiện    | Số lần `DUPLICATE_*` / tổng tạo property                         | 3–8%                         |
| Lead được claim trong 1h | `CLAIMED trong 60 phút / NEW`                                    | ≥ 80%                        |
| Lead → viewing           | `VIEWING_DONE / CLAIMED`                                         | ≥ 35%                        |
| Viewing → chốt           | `CLOSED_WON / VIEWING_DONE`                                      | ≥ 25%                        |
| Tỷ lệ reveal có audit    | `audit CONTACT_REVEAL / số lần trả SĐT`                          | 100% (bắt buộc)              |
| Rò rỉ SĐT public         | Số phát hiện                                                     | 0 (bắt buộc)                 |
| Ảnh thiếu watermark      | Số phát hiện                                                     | 0 (bắt buộc)                 |

**Cảnh báo tự động:**

- Tỷ lệ tin hết hạn > 15% trong 7 ngày → báo Admin.
- Một Collector có > 30% tin bị từ chối → review đào tạo.
- Một Operator reveal > 20 lần/ngày → review.
- Một Partner có > 5 tài sản trong 50m → kiểm tra trùng/gian lận.

---

## 9. Câu hỏi nghiệp vụ đã chốt (Decision Log)

| Mã   | Câu hỏi                                | Quyết định                      | Lý do                                |
| ---- | -------------------------------------- | ------------------------------- | ------------------------------------ |
| D-01 | Chủ nhà có được tự đăng tin?           | Không, giai đoạn 1              | Bảo vệ chất lượng & nguồn hàng       |
| D-02 | Khách có cần tài khoản?                | Không                           | Giảm ma sát, tăng chuyển đổi         |
| D-03 | Giá hiển thị chính xác đến đâu?        | Đến 1.000đ, theo tháng          | Tránh số lẻ gây nhiễu                |
| D-04 | Có hiển thị số nhà?                    | Không, chỉ đường + phường       | Bảo vệ chủ nhà                       |
| D-05 | Bán kính làm lệch tọa độ?              | 100–200m, cố định 150m hiển thị | Cân bằng giữa hữu ích và bảo mật     |
| D-06 | TTL tối đa?                            | 10 ngày, tối thiểu 7            | Chống tin cũ mà không quá phiền      |
| D-07 | Claim giữ bao lâu?                     | 24 giờ                          | Đủ để liên hệ, tránh giữ lead vô ích |
| D-08 | Ai được xem SĐT?                       | Người claim + Admin có audit    | Tối thiểu hóa                        |
| D-09 | Có cho "giá thương lượng" với nhà trọ? | Không                           | Chống câu khách                      |
| D-10 | Có hiển thị hoa hồng?                  | Không bao giờ                   | Bảo vệ biên lợi nhuận                |
| D-11 | Tin hết hạn trả 404 hay 410?           | 410 + gợi ý tin tương tự        | Giữ SEO, báo đúng trạng thái         |
| D-12 | Có cho đăng lại tin ARCHIVED?          | Không, tạo bản mới              | Giữ lịch sử sạch                     |
| D-13 | SALE_TRANSFER tối thiểu bao nhiêu ảnh? | 5 ảnh + 1 giấy tờ private       | Giá trị lớn, cần kỹ                  |
| D-14 | Có tự động duyệt tin không?            | Không ở giai đoạn 1             | Chất lượng là ưu tiên                |
| D-15 | Xử lý lead trùng thế nào?              | Gộp vào lead cũ trong 24h       | Tránh sale gọi trùng                 |

---

## 10. Rủi ro nghiệp vụ & biện pháp

| Rủi ro                               | Khả năng   | Tác động   | Biện pháp                                                    |
| ------------------------------------ | ---------- | ---------- | ------------------------------------------------------------ |
| Nhân viên tự duyệt tin kém           | Trung bình | Cao        | Luật 4 + dual approval + audit + KPI                         |
| Chủ nhà bị môi giới ngoài cắt cầu    | Cao        | Cao        | Ẩn SĐT/địa chỉ, watermark, hợp đồng ký gửi                   |
| Tin hết hạn vẫn hiển thị do cron lỗi | Thấp       | Cao        | Alert khi job không chạy > 2h; hiển thị `verified_at` public |
| Ảnh bị lấy cắp                       | Cao        | Trung bình | Watermark + chặn hotlink qua CDN                             |
| Lead bị bỏ rơi                       | Trung bình | Cao        | Claim 24h, auto-release, cảnh báo 48h                        |
| Dữ liệu giả do collector nhập ẩu     | Trung bình | Cao        | Checklist duyệt + KPI + hậu kiểm mẫu 10%                     |
| Mở tỉnh mới làm loãng chất lượng     | Trung bình | Trung bình | Điều kiện seed tối thiểu, playbook mở tỉnh                   |
| Lộ giấy tờ pháp lý                   | Thấp       | Rất cao    | Bucket private + signed URL + audit + pentest                |
| Giá ảo để câu khách                  | Cao        | Cao        | Kiểm tra biên giá + phạt nội bộ + báo cáo                    |

---

## 11. Định nghĩa hoàn thành của Phase nghiệp vụ

Một Phase chỉ được coi là hoàn thành về mặt nghiệp vụ khi:

1. Mọi quy tắc `BR-01` → `BR-22` có điểm cưỡng chế trong code hoặc database.
2. Có test cho các quy tắc bảo mật: BR-12, BR-13, BR-14, BR-16, BR-18.
3. Hai state machine không có đường chuyển trạng thái không được định nghĩa.
4. KPI có dashboard hoặc ít nhất query đếm được.
5. Tài liệu này được cập nhật nếu có quy tắc mới; quy tắc cũ không bị xóa.

---

## 12. Liên kết

- Kiến trúc & bảo mật triển khai các quy tắc này: [`02-system-architecture-and-security.md`](./02-system-architecture-and-security.md)
- Schema & API thực thi: [`03-database-and-api-design.md`](./03-database-and-api-design.md)
- Lý do các quyết định: [`04-adr-decisions.md`](./04-adr-decisions.md)
- Tiến độ: [`AGENT_PROGRESS.md`](./AGENT_PROGRESS.md)
