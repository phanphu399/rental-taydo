-- =====================================================================
-- 0012 — Reference data idempotent (docs/03 mục 14.2)
-- 5 role hệ thống + địa giới TP. Cần Thơ + điểm mốc thực tế.
-- KHÔNG seed dữ liệu demo ở đây — demo nằm trong `pnpm db:seed`.
--
-- UUID cố định theo nhóm:
--   roles     01910000-0004-7000-8000-0000000000NN
--   province  01910000-0000-7000-8000-000000000001
--   districts 01910000-0001-7000-8000-0000000000NN
--   wards     01910000-0002-7000-8000-0000000000NN
--   landmarks 01910000-0003-7000-8000-0000000000NN
-- =====================================================================

-- ---------------------------------------------------------------------
-- 5 role hệ thống — không cho tạo role tùy ý ở Phase 1
-- ---------------------------------------------------------------------
INSERT INTO roles (id, code, name, description, is_system) VALUES
  ('01910000-0004-7000-8000-000000000001', 'SUPER_ADMIN', 'Super Admin',
   'Toàn quyền hệ thống; thao tác nguy hiểm yêu cầu 2FA lại', true),
  ('01910000-0004-7000-8000-000000000002', 'ADMIN', 'Quản trị viên',
   'Quản lý người dùng, cấu hình, xem báo cáo', true),
  ('01910000-0004-7000-8000-000000000003', 'MODERATOR', 'Kiểm duyệt viên',
   'Duyệt/từ chối tin đăng, xử lý báo cáo', true),
  ('01910000-0004-7000-8000-000000000004', 'SUPPLY_COLLECTOR', 'Thu thập nguồn',
   'Tạo và cập nhật tài sản/phòng trọ thực địa', true),
  ('01910000-0004-7000-8000-000000000005', 'CONTACT_OPERATOR', 'Tư vấn khách',
   'Nhận lead, liên hệ khách, mở khóa thông tin có audit', true)
ON CONFLICT (code) DO NOTHING;

-- ---------------------------------------------------------------------
-- Địa giới: TP. Cần Thơ (đơn vị hành chính cấp tỉnh)
-- ---------------------------------------------------------------------
INSERT INTO provinces (id, code, name, slug, type, region, is_active, sort_order) VALUES
  ('01910000-0000-7000-8000-000000000001', 'CT', 'Cần Thơ', 'can-tho', 'CITY', 'MEKONG_DELTA', true, 1)
ON CONFLICT (code) DO NOTHING;

INSERT INTO districts (id, province_id, code, name, slug, is_active, sort_order) VALUES
  ('01910000-0001-7000-8000-000000000001', '01910000-0000-7000-8000-000000000001',
   '916', 'Ninh Kiều', 'ninh-kieu', true, 1),
  ('01910000-0001-7000-8000-000000000002', '01910000-0000-7000-8000-000000000001',
   '917', 'Cái Răng', 'cai-rang', true, 2),
  ('01910000-0001-7000-8000-000000000003', '01910000-0000-7000-8000-000000000001',
   '918', 'Bình Thủy', 'binh-thuy', true, 3)
ON CONFLICT (code) DO NOTHING;

INSERT INTO wards (id, district_id, province_id, code, name, slug, is_active, sort_order) VALUES
  -- Ninh Kiều
  ('01910000-0002-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0000-7000-8000-000000000001', 'CT-NK-XK', 'Xuân Khánh', 'xuan-khanh', true, 1),
  ('01910000-0002-7000-8000-000000000002', '01910000-0001-7000-8000-000000000001',
   '01910000-0000-7000-8000-000000000001', 'CT-NK-AK', 'An Khánh', 'an-khanh', true, 2),
  ('01910000-0002-7000-8000-000000000003', '01910000-0001-7000-8000-000000000001',
   '01910000-0000-7000-8000-000000000001', 'CT-NK-HL', 'Hưng Lợi', 'hung-loi', true, 3),
  ('01910000-0002-7000-8000-000000000004', '01910000-0001-7000-8000-000000000001',
   '01910000-0000-7000-8000-000000000001', 'CT-NK-AB', 'An Bình', 'an-binh', true, 4),
  ('01910000-0002-7000-8000-000000000005', '01910000-0001-7000-8000-000000000001',
   '01910000-0000-7000-8000-000000000001', 'CT-NK-CK', 'Cái Khế', 'cai-khe', true, 5),
  ('01910000-0002-7000-8000-000000000006', '01910000-0001-7000-8000-000000000001',
   '01910000-0000-7000-8000-000000000001', 'CT-NK-AH', 'An Hòa', 'an-hoa', true, 6),
  -- Cái Răng
  ('01910000-0002-7000-8000-000000000007', '01910000-0001-7000-8000-000000000002',
   '01910000-0000-7000-8000-000000000001', 'CT-CR-TT', 'Thường Thạnh', 'thuong-thanh', true, 7),
  ('01910000-0002-7000-8000-000000000008', '01910000-0001-7000-8000-000000000002',
   '01910000-0000-7000-8000-000000000001', 'CT-CR-HP', 'Hưng Phú', 'hung-phu', true, 8),
  -- Bình Thủy
  ('01910000-0002-7000-8000-000000000009', '01910000-0001-7000-8000-000000000003',
   '01910000-0000-7000-8000-000000000001', 'CT-BT-LH', 'Long Hòa', 'long-hoa', true, 9)
ON CONFLICT (code) DO NOTHING;

-- ---------------------------------------------------------------------
-- Điểm mốc thực tế tại Cần Thơ (lng, lat) — OSM/Nominatim, 6 chữ số.
-- Bất biến: ST_MakePoint(kinh độ, vĩ độ).
-- ---------------------------------------------------------------------
INSERT INTO landmarks
  (id, province_id, district_id, ward_id, name, slug, category, aliases, location, address, is_featured, sort_order)
VALUES
  -- Ninh Kiều
  ('01910000-0003-7000-8000-000000000001',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000001',
   'Đại học Cần Thơ (Khu II)', 'dai-hoc-can-tho-khu-ii', 'UNIVERSITY',
   ARRAY['dai hoc can tho', 'dhct', 'đhct', 'khu 2', 'đại học cần thơ'],
   ST_SetSRID(ST_MakePoint(105.768305, 10.032149), 4326)::geography,
   'Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ', true, 1),
  ('01910000-0003-7000-8000-000000000002',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000002',
   'Đại học Y Dược Cần Thơ', 'dai-hoc-y-duoc-can-tho', 'UNIVERSITY',
   ARRAY['dai hoc y duoc', 'dhyd', 'đhyd', 'y dược'],
   ST_SetSRID(ST_MakePoint(105.752208, 10.036030), 4326)::geography,
   '179 Nguyễn Văn Cừ, Phường An Khánh, Quận Ninh Kiều, Cần Thơ', true, 2),
  ('01910000-0003-7000-8000-000000000003',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000002',
   'Đại học FPT Cần Thơ', 'dai-hoc-fpt-can-tho', 'UNIVERSITY',
   ARRAY['dai hoc fpt', 'fpt', 'đại học fpt'],
   ST_SetSRID(ST_MakePoint(105.777720, 10.029085), 4326)::geography,
   'Đường Mậu Thân, Phường An Khánh, Quận Ninh Kiều, Cần Thơ', false, 3),
  ('01910000-0003-7000-8000-000000000004',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000004',
   'Đại học Nam Cần Thơ', 'dai-hoc-nam-can-tho', 'UNIVERSITY',
   ARRAY['dai hoc nam can tho', 'dhnct', 'đại học nam cần thơ'],
   ST_SetSRID(ST_MakePoint(105.723154, 10.007729), 4326)::geography,
   '168 Nguyễn Văn Cừ, Phường An Bình, Quận Ninh Kiều, Cần Thơ', false, 4),
  ('01910000-0003-7000-8000-000000000005',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000005',
   'Đại học Kỹ thuật - Công nghệ Cần Thơ', 'dai-hoc-ky-thuat-cong-nghe-can-tho', 'UNIVERSITY',
   ARRAY['dai hoc ky thuat cong nghe', 'dktcn', 'đại học kỹ thuật công nghệ'],
   ST_SetSRID(ST_MakePoint(105.767826, 10.047173), 4326)::geography,
   '256 Nguyễn Văn Cừ, Phường Cái Khế, Quận Ninh Kiều, Cần Thơ', false, 5),
  ('01910000-0003-7000-8000-000000000006',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000001',
   'Cao đẳng Kinh tế - Kỹ thuật Cần Thơ', 'cao-dang-kinh-te-ky-thuat-can-tho', 'COLLEGE',
   ARRAY['cao dang kinh te ky thuat', 'cd ktkt', 'cđ kt-kt'],
   ST_SetSRID(ST_MakePoint(105.776606, 10.028619), 4326)::geography,
   'Đường Mậu Thân, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ', false, 6),
  ('01910000-0003-7000-8000-000000000007',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   NULL,
   'Bến Ninh Kiều', 'ben-ninh-kieu', 'OTHER',
   ARRAY['ben ninh kieu', 'bến ninh kiều', 'bến tàu cần thơ', 'công viên ninh kiều'],
   ST_SetSRID(ST_MakePoint(105.788585, 10.033404), 4326)::geography,
   'Hai Bà Trưng, Phường Tân An, Quận Ninh Kiều, Cần Thơ', true, 7),
  ('01910000-0003-7000-8000-000000000008',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000001',
   'Chợ Xuân Khánh', 'cho-xuan-khanh', 'MARKET',
   ARRAY['cho xuan khanh', 'chợ xuân khánh'],
   ST_SetSRID(ST_MakePoint(105.776916, 10.026707), 4326)::geography,
   'Đường Mậu Thân, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ', false, 8),
  ('01910000-0003-7000-8000-000000000009',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000002',
   'Bệnh viện Đa khoa Trung ương Cần Thơ', 'benh-vien-da-khoa-trung-uong-can-tho', 'HOSPITAL',
   ARRAY['benh vien da khoa trung uong', 'bv tw', 'bệnh viện trung ương'],
   ST_SetSRID(ST_MakePoint(105.755728, 10.029389), 4326)::geography,
   '315 Nguyễn Văn Linh, Phường An Khánh, Quận Ninh Kiều, Cần Thơ', true, 9),
  ('01910000-0003-7000-8000-000000000010',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000002',
   'Bệnh viện Trường Đại học Y Dược Cần Thơ', 'benh-vien-dai-hoc-y-duoc-can-tho', 'HOSPITAL',
   ARRAY['benh vien y duoc', 'bv dh y duoc'],
   ST_SetSRID(ST_MakePoint(105.755402, 10.034525), 4326)::geography,
   'Đường Cầu Long, Phường An Khánh, Quận Ninh Kiều, Cần Thơ', false, 10),
  ('01910000-0003-7000-8000-000000000011',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000004',
   'Bệnh viện Nhi đồng Cần Thơ', 'benh-vien-nhi-dong-can-tho', 'HOSPITAL',
   ARRAY['benh vien nhi dong', 'bv nhi dong'],
   ST_SetSRID(ST_MakePoint(105.737997, 10.016876), 4326)::geography,
   'Nguyễn Văn Cừ, Phường An Bình, Quận Ninh Kiều, Cần Thơ', false, 11),
  ('01910000-0003-7000-8000-000000000012',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000002',
   'Khu dân cư 91B', 'khu-dan-cu-91b', 'OTHER',
   ARRAY['khu dan cu 91b', 'kdc 91b', '91b'],
   ST_SetSRID(ST_MakePoint(105.758007, 10.024697), 4326)::geography,
   'Đường Nguyễn Hiền, Phường An Khánh, Quận Ninh Kiều, Cần Thơ', true, 12),
  ('01910000-0003-7000-8000-000000000013',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000001',
   '01910000-0002-7000-8000-000000000001',
   'Vincom Xuân Khánh', 'vincom-xuan-khanh', 'MALL',
   ARRAY['vincom xuan khanh', 'vincom', 'tttm xuân khánh'],
   ST_SetSRID(ST_MakePoint(105.775603, 10.024840), 4326)::geography,
   'Đường 30 Tháng 4, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ', false, 13),
  -- Cái Răng
  ('01910000-0003-7000-8000-000000000014',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000002',
   '01910000-0002-7000-8000-000000000008',
   'Khu đô thị Hưng Phú', 'khu-do-thi-hung-phu', 'OTHER',
   ARRAY['khu do thi hung phu', 'kdc hung phu', 'hưng phú'],
   ST_SetSRID(ST_MakePoint(105.789240, 10.010996), 4326)::geography,
   'Phường Hưng Phú, Quận Cái Răng, Cần Thơ', true, 14),
  ('01910000-0003-7000-8000-000000000015',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000002',
   '01910000-0002-7000-8000-000000000008',
   'Khu dân cư Nam Long', 'khu-dan-cu-nam-long', 'OTHER',
   ARRAY['khu dan cu nam long', 'kdc nam long', 'nam long'],
   ST_SetSRID(ST_MakePoint(105.782873, 9.995571), 4326)::geography,
   'Phường Hưng Phú, Quận Cái Răng, Cần Thơ', false, 15),
  ('01910000-0003-7000-8000-000000000016',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000002',
   NULL,
   'Chợ Cái Răng', 'cho-cai-rang', 'MARKET',
   ARRAY['cho cai rang', 'chợ cái răng'],
   ST_SetSRID(ST_MakePoint(105.750985, 10.006007), 4326)::geography,
   'Đường Lê Thái Tổ, Phường Lê Bình, Quận Cái Răng, Cần Thơ', false, 16),
  ('01910000-0003-7000-8000-000000000017',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000002',
   '01910000-0002-7000-8000-000000000008',
   'Bến xe Trung tâm Cần Thơ', 'ben-xe-trung-tam-can-tho', 'BUS_STATION',
   ARRAY['ben xe trung tam', 'bến xe cần thơ', 'bx cần thơ'],
   ST_SetSRID(ST_MakePoint(105.771312, 10.005344), 4326)::geography,
   'Đường Trần Hoàng Na, Phường Hưng Phú, Quận Cái Răng, Cần Thơ', false, 17),
  -- Bình Thủy
  ('01910000-0003-7000-8000-000000000018',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000003',
   '01910000-0002-7000-8000-000000000009',
   'Sân bay Quốc tế Cần Thơ', 'san-bay-quoc-te-can-tho', 'AIRPORT',
   ARRAY['san bay can tho', 'sân bay cần thơ', 'vvct'],
   ST_SetSRID(ST_MakePoint(105.712089, 10.082934), 4326)::geography,
   'Đường Nguyễn Chí Thanh, Phường Long Hòa, Quận Bình Thủy, Cần Thơ', false, 18),
  ('01910000-0003-7000-8000-000000000019',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000003',
   '01910000-0002-7000-8000-000000000009',
   'Chợ Bình Thủy', 'cho-binh-thuy', 'MARKET',
   ARRAY['cho binh thuy', 'chợ bình thủy', 'chợ an thới'],
   ST_SetSRID(ST_MakePoint(105.764299, 10.061296), 4326)::geography,
   'Đường Cách Mạng Tháng 8, Phường Long Hòa, Quận Bình Thủy, Cần Thơ', false, 19),
  ('01910000-0003-7000-8000-000000000020',
   '01910000-0000-7000-8000-000000000001', '01910000-0001-7000-8000-000000000003',
   NULL,
   'Khu công nghiệp Trà Nóc', 'khu-cong-nghiep-tra-noc', 'INDUSTRIAL_ZONE',
   ARRAY['khu cong nghiep tra noc', 'kcn tra noc'],
   ST_SetSRID(ST_MakePoint(105.705667, 10.109121), 4326)::geography,
   'Phường Thới An Đông, Quận Bình Thủy, Cần Thơ', false, 20)
ON CONFLICT (province_id, slug) DO NOTHING;
