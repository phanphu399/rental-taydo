/**
 * Seed dữ liệu DEMO cho môi trường dev/staging — Quyết định D-01 → D-04.
 *
 * Idempotent: mọi bản ghi dùng UUID tất định + `ON CONFLICT DO NOTHING`.
 * Chạy lại bao nhiêu lần cũng cho cùng trạng thái, không nhân bản dữ liệu.
 *
 * Nội dung:
 *   - 5 tài khoản dev (một tài khoản cho mỗi role hệ thống)
 *   - 10 đối tác (chủ nhà / môi giới) với PII đã băm + mã hóa
 *   - 8 tài sản, 20 hạng phòng, 15 tin đăng đủ 4 dòng sản phẩm
 *   - 30 lead trải đủ vòng đời + hoạt động + 2 lần mở khóa liên hệ
 *
 * Chạy: pnpm --filter @rental-taydo/db seed
 */
import { hash as argon2Hash } from '@node-rs/argon2';
import type postgres from 'postgres';

import { obfuscateLocation, preparePhone, toEwktPoint } from '../src/index.js';
import { createScriptClient, databaseUrl, loadEnv, requireEnv } from './shared.js';

// ---------------------------------------------------------------------
// Hằng số & tiện ích
// ---------------------------------------------------------------------

/**
 * Argon2id = 2.
 *
 * `Algorithm` của `@node-rs/argon2` là `const enum` ambient — không dùng được khi
 * bật `isolatedModules`/`verbatimModuleSyntax` (tsx không inline giá trị, sẽ lỗi
 * "Algorithm is not defined" lúc chạy). Dùng hằng số có tên thay thế.
 */
const ARGON2ID = 2;

/**
 * Kiểu tham số SQL bên trong transaction.
 * Dùng `TransactionSql` (không phải `Sql`) vì helper seed chỉ được gọi trong `sql.begin`.
 */
type SeedTx = postgres.TransactionSql<Record<string, never>>;

/**
 * UUID tất định theo nhóm bản ghi: `<group 4 chữ số>`, index 12 chữ số — cả hai đều
 * ở hệ thập phân để khớp reference data của migration 0012
 * (`01910000-0003-7000-8000-000000000013` là landmark thứ 13).
 */
function seedUuid(group: number, index: number): string {
  const g = group.toString(10).padStart(4, '0');
  const i = index.toString(10).padStart(12, '0');
  return `01910000-${g}-7000-8000-${i}`;
}

const PROVINCE_ID = seedUuid(0x0000, 1);
const districtId = (n: number): string => seedUuid(0x0001, n);
const wardId = (n: number): string => seedUuid(0x0002, n);
const landmarkId = (n: number): string => seedUuid(0x0003, n);
const userId = (n: number): string => seedUuid(0x0100, n);
const partnerId = (n: number): string => seedUuid(0x0101, n);
const propertyId = (n: number): string => seedUuid(0x0102, n);
const unitId = (n: number): string => seedUuid(0x0103, n);
const listingId = (n: number): string => seedUuid(0x0104, n);
const leadId = (n: number): string => seedUuid(0x0105, n);
const activityId = (n: number): string => seedUuid(0x0106, n);
const revealId = (n: number): string => seedUuid(0x0107, n);
const mediaId = (n: number): string => seedUuid(0x0108, n);

const NK = districtId(1);
const CR = districtId(2);
const BT = districtId(3);

/** Múi giờ dùng cho mốc thời gian demo. */
const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-11-17T08:00:00.000Z');
const daysAgo = (days: number): Date => new Date(NOW.getTime() - days * DAY_MS);
const daysAhead = (days: number): Date => new Date(NOW.getTime() + days * DAY_MS);

// ---------------------------------------------------------------------
// Kiểu dữ liệu nội bộ
// ---------------------------------------------------------------------

interface UserSeed {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly roleCode: string;
}

interface PartnerSeed {
  readonly id: string;
  readonly code: string;
  readonly type: 'OWNER' | 'BROKER' | 'BOTH';
  readonly fullName: string;
  readonly displayName: string;
  readonly phone: string;
  readonly districtId: string;
  readonly wardId: string | null;
  readonly commissionType: 'PERCENT_FIRST_MONTH' | 'PERCENT_TOTAL' | 'FIXED_AMOUNT';
  readonly commissionValue: string;
  readonly commissionMinAmount: number | null;
}

interface PropertySeed {
  readonly id: string;
  readonly code: string;
  readonly partnerId: string;
  readonly districtId: string;
  readonly wardId: string;
  readonly category: 'BOARDING_ROOM' | 'APARTMENT_HOUSE' | 'COMMERCIAL_SPACE' | 'SALE_TRANSFER';
  readonly name: string;
  readonly exactAddress: string;
  readonly publicAddress: string;
  readonly exactLng: number;
  readonly exactLat: number;
  readonly landmarkId: string;
  readonly totalUnits: number;
  readonly totalFloors: number | null;
  readonly commissionType: 'PERCENT_FIRST_MONTH' | 'PERCENT_TOTAL' | 'FIXED_AMOUNT';
  readonly commissionValue: string;
  readonly commissionMinAmount: number | null;
  readonly descriptionInternal: string;
}

interface UnitSeed {
  readonly id: string;
  readonly propertyId: string;
  readonly code: string;
  readonly name: string;
  readonly category:
    | 'SINGLE_ROOM'
    | 'DORM_BED'
    | 'STUDIO'
    | 'ONE_BEDROOM'
    | 'TWO_BEDROOM'
    | 'WHOLE_HOUSE'
    | 'SHOPHOUSE'
    | 'KIOSK';
  readonly floor: number | null;
  readonly areaM2: string;
  readonly maxOccupants: number;
  readonly rentPrice: number | null;
  readonly electricityPrice: number;
  readonly waterPrice: number;
  readonly waterMode: 'METER' | 'PER_PERSON' | 'INCLUDED';
  readonly furnished: 'UNFURNISHED' | 'BASIC' | 'FULL' | 'LUXURY';
  readonly amenities: Record<string, boolean>;
}

interface ListingSeed {
  readonly id: string;
  readonly code: string;
  readonly propertyId: string;
  readonly unitId: string;
  readonly listingType: 'RENT' | 'SALE';
  readonly category: 'BOARDING_ROOM' | 'APARTMENT_HOUSE' | 'COMMERCIAL_SPACE' | 'SALE_TRANSFER';
  readonly title: string;
  readonly slug: string;
  readonly description: string;
  readonly priceAmount: number;
  readonly priceUnit: 'PER_MONTH' | 'PER_MONTH_PER_PERSON' | 'TOTAL' | 'PER_M2';
  readonly depositAmount: number | null;
  readonly areaM2: string;
  readonly bedrooms: number | null;
  readonly bathrooms: number | null;
  readonly status: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'NEEDS_VERIFICATION';
  readonly isFeatured: boolean;
  readonly publishedDaysAgo: number | null;
}

// ---------------------------------------------------------------------
// Dữ liệu
// ---------------------------------------------------------------------

const USERS: readonly UserSeed[] = [
  {
    id: userId(1),
    email: 'superadmin@taydo.local',
    fullName: 'Nguyễn Quản Trị',
    roleCode: 'SUPER_ADMIN',
  },
  { id: userId(2), email: 'admin@taydo.local', fullName: 'Trần Thị Quản Lý', roleCode: 'ADMIN' },
  {
    id: userId(3),
    email: 'moderator@taydo.local',
    fullName: 'Lê Duyệt Tin',
    roleCode: 'MODERATOR',
  },
  {
    id: userId(4),
    email: 'collector@taydo.local',
    fullName: 'Phạm Thu Thập',
    roleCode: 'SUPPLY_COLLECTOR',
  },
  {
    id: userId(5),
    email: 'operator@taydo.local',
    fullName: 'Võ Tư Vấn',
    roleCode: 'CONTACT_OPERATOR',
  },
];

const PARTNERS: readonly PartnerSeed[] = [
  {
    id: partnerId(1),
    code: 'PT-0001',
    type: 'OWNER',
    fullName: 'Nguyễn Văn An',
    displayName: 'Chú An',
    phone: '0901111001',
    districtId: NK,
    wardId: wardId(2),
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '50.00',
    commissionMinAmount: 500_000,
  },
  {
    id: partnerId(2),
    code: 'PT-0002',
    type: 'OWNER',
    fullName: 'Trần Thị Bích',
    displayName: 'Cô Bích',
    phone: '0901111002',
    districtId: NK,
    wardId: wardId(1),
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '50.00',
    commissionMinAmount: 500_000,
  },
  {
    id: partnerId(3),
    code: 'PT-0003',
    type: 'BROKER',
    fullName: 'Lê Hoàng Cường',
    displayName: 'Cường BĐS',
    phone: '0901111003',
    districtId: NK,
    wardId: wardId(3),
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '50.00',
    commissionMinAmount: 500_000,
  },
  {
    id: partnerId(4),
    code: 'PT-0004',
    type: 'OWNER',
    fullName: 'Phạm Minh Dũng',
    displayName: 'Anh Dũng',
    phone: '0901111004',
    districtId: NK,
    wardId: wardId(5),
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '100.00',
    commissionMinAmount: null,
  },
  {
    id: partnerId(5),
    code: 'PT-0005',
    type: 'BOTH',
    fullName: 'Võ Thị Em',
    displayName: 'Chị Em',
    phone: '0901111005',
    districtId: NK,
    wardId: wardId(6),
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '100.00',
    commissionMinAmount: null,
  },
  {
    id: partnerId(6),
    code: 'PT-0006',
    type: 'OWNER',
    fullName: 'Đặng Quốc Hưng',
    displayName: 'Anh Hưng',
    phone: '0901111006',
    districtId: CR,
    wardId: wardId(8),
    commissionType: 'PERCENT_TOTAL',
    commissionValue: '2.00',
    commissionMinAmount: null,
  },
  {
    id: partnerId(7),
    code: 'PT-0007',
    type: 'BROKER',
    fullName: 'Bùi Thanh Lan',
    displayName: 'Lan Nhà Đất',
    phone: '0901111007',
    districtId: CR,
    wardId: wardId(7),
    commissionType: 'PERCENT_TOTAL',
    commissionValue: '2.00',
    commissionMinAmount: null,
  },
  {
    id: partnerId(8),
    code: 'PT-0008',
    type: 'OWNER',
    fullName: 'Hồ Văn Khánh',
    displayName: 'Chú Khánh',
    phone: '0901111008',
    districtId: BT,
    wardId: wardId(9),
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '50.00',
    commissionMinAmount: 500_000,
  },
  {
    id: partnerId(9),
    code: 'PT-0009',
    type: 'OWNER',
    fullName: 'Ngô Thị Mai',
    displayName: 'Cô Mai',
    phone: '0901111009',
    districtId: NK,
    wardId: wardId(4),
    commissionType: 'PERCENT_TOTAL',
    commissionValue: '2.00',
    commissionMinAmount: null,
  },
  {
    id: partnerId(10),
    code: 'PT-0010',
    type: 'BROKER',
    fullName: 'Dương Văn Nam',
    displayName: 'Nam Môi Giới',
    phone: '0901111010',
    districtId: NK,
    wardId: wardId(1),
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '50.00',
    commissionMinAmount: 500_000,
  },
];

const PROPERTIES: readonly PropertySeed[] = [
  {
    id: propertyId(1),
    code: 'PR-0001',
    partnerId: partnerId(2),
    districtId: NK,
    wardId: wardId(1),
    category: 'BOARDING_ROOM',
    name: 'Nhà trọ sinh viên Xuân Khánh',
    exactAddress: '12/3 Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ',
    exactLng: 105.7698,
    exactLat: 10.0305,
    landmarkId: landmarkId(1),
    totalUnits: 6,
    totalFloors: 2,
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '50.00',
    commissionMinAmount: 500_000,
    descriptionInternal: 'Dãy trọ 6 phòng, gần cổng chính ĐH Cần Thơ khu II, giờ giấc tự do.',
  },
  {
    id: propertyId(2),
    code: 'PR-0002',
    partnerId: partnerId(1),
    districtId: NK,
    wardId: wardId(2),
    category: 'BOARDING_ROOM',
    name: 'Nhà trọ An Khánh gần ĐH Y Dược',
    exactAddress: '45/7 Hẻm 51 Nguyễn Văn Cừ, Phường An Khánh, Quận Ninh Kiều, Cần Thơ',
    publicAddress: 'Hẻm 51 Nguyễn Văn Cừ, Phường An Khánh, Quận Ninh Kiều, Cần Thơ',
    exactLng: 105.7535,
    exactLat: 10.0352,
    landmarkId: landmarkId(2),
    totalUnits: 4,
    totalFloors: 2,
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '50.00',
    commissionMinAmount: 500_000,
    descriptionInternal: '4 phòng mới sửa, có gác lửng, cách bệnh viện ĐH Y Dược 300m.',
  },
  {
    id: propertyId(3),
    code: 'PR-0003',
    partnerId: partnerId(3),
    districtId: NK,
    wardId: wardId(3),
    category: 'APARTMENT_HOUSE',
    name: 'Chung cư mini Hưng Lợi',
    exactAddress: 'Số 8 Hẻm 216 Đường 30 Tháng 4, Phường Hưng Lợi, Quận Ninh Kiều, Cần Thơ',
    publicAddress: 'Hẻm 216 Đường 30 Tháng 4, Phường Hưng Lợi, Quận Ninh Kiều, Cần Thơ',
    exactLng: 105.7712,
    exactLat: 10.0215,
    landmarkId: landmarkId(13),
    totalUnits: 3,
    totalFloors: 4,
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '100.00',
    commissionMinAmount: null,
    descriptionInternal: 'Căn hộ dịch vụ cao cấp, thang máy, hợp đồng tối thiểu 12 tháng.',
  },
  {
    id: propertyId(4),
    code: 'PR-0004',
    partnerId: partnerId(4),
    districtId: NK,
    wardId: wardId(5),
    category: 'APARTMENT_HOUSE',
    name: 'Căn hộ dịch vụ Cái Khế',
    exactAddress: 'Số 25 Đường Cách Mạng Tháng 8, Phường Cái Khế, Quận Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường Cách Mạng Tháng 8, Phường Cái Khế, Quận Ninh Kiều, Cần Thơ',
    exactLng: 105.766,
    exactLat: 10.045,
    landmarkId: landmarkId(5),
    totalUnits: 2,
    totalFloors: 3,
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '50.00',
    commissionMinAmount: null,
    descriptionInternal: 'Căn hộ 1–2 phòng ngủ, gần ĐH Kỹ thuật - Công nghệ.',
  },
  {
    id: propertyId(5),
    code: 'PR-0005',
    partnerId: partnerId(5),
    districtId: NK,
    wardId: wardId(1),
    category: 'COMMERCIAL_SPACE',
    name: 'Mặt bằng kinh doanh Xuân Khánh',
    exactAddress: 'Số 102 Đường Mậu Thân, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường Mậu Thân, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ',
    exactLng: 105.7748,
    exactLat: 10.0252,
    landmarkId: landmarkId(13),
    totalUnits: 2,
    totalFloors: 1,
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '100.00',
    commissionMinAmount: null,
    descriptionInternal: 'Mặt tiền Mậu Thân, lưu lượng xe lớn, phù hợp F&B và cửa hàng tiện lợi.',
  },
  {
    id: propertyId(6),
    code: 'PR-0006',
    partnerId: partnerId(5),
    districtId: NK,
    wardId: wardId(6),
    category: 'COMMERCIAL_SPACE',
    name: 'Mặt bằng An Hòa',
    exactAddress: 'Số 7 Đường Trần Văn Khéo, Phường An Hòa, Quận Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường Trần Văn Khéo, Phường An Hòa, Quận Ninh Kiều, Cần Thơ',
    exactLng: 105.783,
    exactLat: 10.038,
    landmarkId: landmarkId(7),
    totalUnits: 1,
    totalFloors: 1,
    commissionType: 'PERCENT_FIRST_MONTH',
    commissionValue: '100.00',
    commissionMinAmount: null,
    descriptionInternal: 'Mặt bằng góc 2 mặt tiền gần bến Ninh Kiều, giá thương lượng.',
  },
  {
    id: propertyId(7),
    code: 'PR-0007',
    partnerId: partnerId(6),
    districtId: CR,
    wardId: wardId(8),
    category: 'SALE_TRANSFER',
    name: 'Nhà phố Hưng Phú',
    exactAddress: 'Số 33 Đường Lý Thái Tổ, Phường Hưng Phú, Quận Cái Răng, Cần Thơ',
    publicAddress: 'Đường Lý Thái Tổ, Phường Hưng Phú, Quận Cái Răng, Cần Thơ',
    exactLng: 105.788,
    exactLat: 10.0118,
    landmarkId: landmarkId(14),
    totalUnits: 1,
    totalFloors: 3,
    commissionType: 'PERCENT_TOTAL',
    commissionValue: '2.00',
    commissionMinAmount: null,
    descriptionInternal: 'Nhà phố 1 trệt 2 lầu trong KĐT Hưng Phú, sổ hồng riêng, hướng Đông Nam.',
  },
  {
    id: propertyId(8),
    code: 'PR-0008',
    partnerId: partnerId(9),
    districtId: NK,
    wardId: wardId(2),
    category: 'SALE_TRANSFER',
    name: 'Nhà KDC 91B',
    exactAddress: 'Số 15 Đường Nguyễn Hiền, Phường An Khánh, Quận Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường Nguyễn Hiền, Phường An Khánh, Quận Ninh Kiều, Cần Thơ',
    exactLng: 105.7585,
    exactLat: 10.0245,
    landmarkId: landmarkId(12),
    totalUnits: 1,
    totalFloors: 2,
    commissionType: 'PERCENT_TOTAL',
    commissionValue: '2.00',
    commissionMinAmount: null,
    descriptionInternal: 'Nhà 1 trệt 1 lầu KDC 91B, hoàn công đầy đủ, gần chợ và trường học.',
  },
];

const UNITS: readonly UnitSeed[] = [
  // pr1 — 6 phòng trọ
  ...[
    { id: unitId(1), code: 'P01', name: 'Phòng 01', rentPrice: 1_500_000, area: '20.00' },
    { id: unitId(2), code: 'P02', name: 'Phòng 02', rentPrice: 1_600_000, area: '22.00' },
    { id: unitId(3), code: 'P03', name: 'Phòng 03', rentPrice: 1_500_000, area: '20.00' },
    { id: unitId(4), code: 'P04', name: 'Phòng 04', rentPrice: 1_700_000, area: '24.00' },
    { id: unitId(5), code: 'P05', name: 'Phòng 05', rentPrice: 1_800_000, area: '25.00' },
    { id: unitId(6), code: 'P06', name: 'Phòng 06', rentPrice: 1_600_000, area: '22.00' },
  ].map<UnitSeed>((item) => ({
    id: item.id,
    propertyId: propertyId(1),
    code: item.code,
    name: item.name,
    category: 'SINGLE_ROOM',
    floor: 1,
    areaM2: item.area,
    maxOccupants: 2,
    rentPrice: item.rentPrice,
    electricityPrice: 3_500,
    waterPrice: 20_000,
    waterMode: 'METER',
    furnished: 'BASIC',
    amenities: { wifi: true, privateWc: true, window: true, parking: true, aircon: true },
  })),
  // pr2 — 4 phòng trọ
  ...[
    { id: unitId(7), code: 'A01', name: 'Phòng A01', rentPrice: 2_400_000, area: '28.00' },
    { id: unitId(8), code: 'A02', name: 'Phòng A02', rentPrice: 2_600_000, area: '30.00' },
    { id: unitId(9), code: 'A03', name: 'Phòng A03', rentPrice: 2_200_000, area: '26.00' },
    { id: unitId(10), code: 'A04', name: 'Phòng A04', rentPrice: 2_800_000, area: '32.00' },
  ].map<UnitSeed>((item) => ({
    id: item.id,
    propertyId: propertyId(2),
    code: item.code,
    name: item.name,
    category: 'SINGLE_ROOM',
    floor: 1,
    areaM2: item.area,
    maxOccupants: 2,
    rentPrice: item.rentPrice,
    electricityPrice: 3_800,
    waterPrice: 20_000,
    waterMode: 'METER',
    furnished: 'BASIC',
    amenities: { wifi: true, privateWc: true, mezzanine: true, parking: true, aircon: true },
  })),
  // pr3 — 3 căn hộ dịch vụ
  ...[
    {
      id: unitId(11),
      code: 'H01',
      name: 'Studio H01',
      rentPrice: 3_500_000,
      area: '35.00',
      cat: 'STUDIO' as const,
    },
    {
      id: unitId(12),
      code: 'H02',
      name: 'Căn hộ 1PN H02',
      rentPrice: 4_500_000,
      area: '48.00',
      cat: 'ONE_BEDROOM' as const,
    },
    {
      id: unitId(13),
      code: 'H03',
      name: 'Căn hộ 2PN H03',
      rentPrice: 5_800_000,
      area: '65.00',
      cat: 'TWO_BEDROOM' as const,
    },
  ].map<UnitSeed>((item) => ({
    id: item.id,
    propertyId: propertyId(3),
    code: item.code,
    name: item.name,
    category: item.cat,
    floor: 2,
    areaM2: item.area,
    maxOccupants: 3,
    rentPrice: item.rentPrice,
    electricityPrice: 4_000,
    waterPrice: 15_000,
    waterMode: 'METER',
    furnished: 'FULL',
    amenities: {
      wifi: true,
      aircon: true,
      fridge: true,
      kitchen: true,
      elevator: true,
      parking: true,
    },
  })),
  // pr4 — 2 căn hộ dịch vụ
  ...[
    {
      id: unitId(14),
      code: 'C01',
      name: 'Căn hộ 1PN C01',
      rentPrice: 4_200_000,
      area: '45.00',
      cat: 'ONE_BEDROOM' as const,
    },
    {
      id: unitId(15),
      code: 'C02',
      name: 'Căn hộ 2PN C02',
      rentPrice: 6_000_000,
      area: '70.00',
      cat: 'TWO_BEDROOM' as const,
    },
  ].map<UnitSeed>((item) => ({
    id: item.id,
    propertyId: propertyId(4),
    code: item.code,
    name: item.name,
    category: item.cat,
    floor: 2,
    areaM2: item.area,
    maxOccupants: 4,
    rentPrice: item.rentPrice,
    electricityPrice: 4_000,
    waterPrice: 100_000,
    waterMode: 'PER_PERSON',
    furnished: 'FULL',
    amenities: { wifi: true, aircon: true, kitchen: true, balcony: true, parking: true },
  })),
  // pr5 — 2 mặt bằng
  ...[
    { id: unitId(16), code: 'MB01', name: 'Mặt bằng MB01', rentPrice: 20_000_000, area: '90.00' },
    { id: unitId(17), code: 'MB02', name: 'Kiosk MB02', rentPrice: 8_000_000, area: '25.00' },
  ].map<UnitSeed>((item) => ({
    id: item.id,
    propertyId: propertyId(5),
    code: item.code,
    name: item.name,
    category: item.code.startsWith('MB01') ? 'SHOPHOUSE' : 'KIOSK',
    floor: 0,
    areaM2: item.area,
    maxOccupants: 10,
    rentPrice: item.rentPrice,
    electricityPrice: 3_800,
    waterPrice: 22_000,
    waterMode: 'METER',
    furnished: 'UNFURNISHED',
    amenities: { privateWc: true, parking: true },
  })),
  // pr6 — 1 mặt bằng
  {
    id: unitId(18),
    propertyId: propertyId(6),
    code: 'MB01',
    name: 'Mặt bằng góc MB01',
    category: 'SHOPHOUSE',
    floor: 0,
    areaM2: '120.00',
    maxOccupants: 15,
    rentPrice: 15_000_000,
    electricityPrice: 3_800,
    waterPrice: 22_000,
    waterMode: 'METER',
    furnished: 'UNFURNISHED',
    amenities: { privateWc: true, parking: true },
  },
  // pr7, pr8 — nhà nguyên căn bán
  {
    id: unitId(19),
    propertyId: propertyId(7),
    code: 'HOUSE',
    name: 'Nhà phố 1 trệt 2 lầu',
    category: 'WHOLE_HOUSE',
    floor: null,
    areaM2: '200.00',
    maxOccupants: 6,
    rentPrice: null,
    electricityPrice: 0,
    waterPrice: 0,
    waterMode: 'INCLUDED',
    furnished: 'UNFURNISHED',
    amenities: { privateWc: true, parking: true },
  },
  {
    id: unitId(20),
    propertyId: propertyId(8),
    code: 'HOUSE',
    name: 'Nhà 1 trệt 1 lầu',
    category: 'WHOLE_HOUSE',
    floor: null,
    areaM2: '150.00',
    maxOccupants: 5,
    rentPrice: null,
    electricityPrice: 0,
    waterPrice: 0,
    waterMode: 'INCLUDED',
    furnished: 'UNFURNISHED',
    amenities: { privateWc: true, parking: true },
  },
];

/** Mô tả dài ≥ 50 ký tự — ràng buộc ck_listings_description_length. */
function longDescription(headline: string, details: string): string {
  return (
    `${headline} Thông tin chi tiết: ${details} ` +
    'Vị trí thuận tiện đi lại, gần trường học, chợ và các tiện ích thiết yếu trong bán kính 1 km. ' +
    'Liên hệ TayDo Rental để được tư vấn và hẹn xem trực tiếp. Hình ảnh và thông tin đã được kiểm duyệt.'
  );
}

const LISTINGS: readonly ListingSeed[] = [
  {
    id: listingId(1),
    code: 'LS-0001',
    propertyId: propertyId(1),
    unitId: unitId(1),
    listingType: 'RENT',
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ Xuân Khánh sát Đại học Cần Thơ',
    slug: 'phong-tro-xuan-khanh-sat-dai-hoc-can-tho',
    description: longDescription(
      'Phòng trọ 20 m² ngay đường 3/2, cách cổng Đại học Cần Thơ khu II chỉ 3 phút đi bộ.',
      'Phòng có cửa sổ thoáng, nhà vệ sinh riêng, chỗ để xe miễn phí, wifi cáp quang.',
    ),
    priceAmount: 1_500_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 1_500_000,
    areaM2: '20.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: true,
    publishedDaysAgo: 12,
  },
  {
    id: listingId(2),
    code: 'LS-0002',
    propertyId: propertyId(1),
    unitId: unitId(2),
    listingType: 'RENT',
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ 22m2 có máy lạnh gần ĐH Cần Thơ',
    slug: 'phong-tro-22m2-co-may-lanh-gan-dh-can-tho',
    description: longDescription(
      'Phòng 22 m² trang bị máy lạnh, phù hợp sinh viên hoặc nhân viên văn phòng.',
      'Điện 3.500đ/kWh, nước 20.000đ/m³, giờ giấc tự do, camera an ninh 24/7.',
    ),
    priceAmount: 1_600_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 1_600_000,
    areaM2: '22.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: false,
    publishedDaysAgo: 10,
  },
  {
    id: listingId(3),
    code: 'LS-0003',
    propertyId: propertyId(1),
    unitId: unitId(3),
    listingType: 'RENT',
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ giá rẻ khu Xuân Khánh Ninh Kiều',
    slug: 'phong-tro-gia-re-khu-xuan-khanh-ninh-kieu',
    description: longDescription(
      'Phòng trọ giá rẻ 1,5 triệu/tháng tại khu vực Xuân Khánh, Ninh Kiều.',
      'Diện tích 20 m², có gác lửng, nhà vệ sinh khép kín, sân phơi chung rộng rãi.',
    ),
    priceAmount: 1_500_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 1_500_000,
    areaM2: '20.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: false,
    publishedDaysAgo: 9,
  },
  {
    id: listingId(4),
    code: 'LS-0004',
    propertyId: propertyId(1),
    unitId: unitId(4),
    listingType: 'RENT',
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ mới sửa 24m2 Xuân Khánh',
    slug: 'phong-tro-moi-sua-24m2-xuan-khanh',
    description: longDescription(
      'Phòng trọ 24 m² vừa sơn sửa mới, sạch sẽ, dọn vào ở ngay.',
      'Có cửa sổ lớn đón gió, nhà vệ sinh riêng, khu để xe có mái che.',
    ),
    priceAmount: 1_700_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 1_700_000,
    areaM2: '24.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'DRAFT',
    isFeatured: false,
    publishedDaysAgo: null,
  },
  {
    id: listingId(5),
    code: 'LS-0005',
    propertyId: propertyId(1),
    unitId: unitId(5),
    listingType: 'RENT',
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ rộng 25m2 có ban công Xuân Khánh',
    slug: 'phong-tro-rong-25m2-co-ban-cong-xuan-khanh',
    description: longDescription(
      'Phòng trọ rộng 25 m² có ban công thoáng mát tại Xuân Khánh, Ninh Kiều.',
      'Phù hợp 2 người ở, có sẵn máy lạnh, tủ lạnh nhỏ và chỗ nấu ăn.',
    ),
    priceAmount: 1_800_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 1_800_000,
    areaM2: '25.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: false,
    publishedDaysAgo: 7,
  },
  {
    id: listingId(6),
    code: 'LS-0006',
    propertyId: propertyId(2),
    unitId: unitId(7),
    listingType: 'RENT',
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ gần ĐH Y Dược An Khánh',
    slug: 'phong-tro-gan-dh-y-duoc-an-khanh',
    description: longDescription(
      'Phòng trọ 28 m² cách Bệnh viện Đại học Y Dược chỉ 300 m, rất tiện cho sinh viên y khoa.',
      'Có gác lửng, nhà vệ sinh riêng, wifi miễn phí, khu để xe rộng.',
    ),
    priceAmount: 2_400_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 2_400_000,
    areaM2: '28.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: false,
    publishedDaysAgo: 6,
  },
  {
    id: listingId(7),
    code: 'LS-0007',
    propertyId: propertyId(2),
    unitId: unitId(8),
    listingType: 'RENT',
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ cao cấp 30m2 An Khánh Ninh Kiều',
    slug: 'phong-tro-cao-cap-30m2-an-khanh-ninh-kieu',
    description: longDescription(
      'Phòng trọ cao cấp 30 m² nội thất cơ bản đầy đủ tại An Khánh, Ninh Kiều.',
      'Máy lạnh, nóng lạnh, tủ quần áo, bàn học; hợp đồng tối thiểu 6 tháng.',
    ),
    priceAmount: 2_600_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 2_600_000,
    areaM2: '30.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: true,
    publishedDaysAgo: 5,
  },
  {
    id: listingId(8),
    code: 'LS-0008',
    propertyId: propertyId(2),
    unitId: unitId(9),
    listingType: 'RENT',
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ 26m2 hẻm 51 Nguyễn Văn Cừ',
    slug: 'phong-tro-26m2-hem-51-nguyen-van-cu',
    description: longDescription(
      'Phòng trọ 26 m² trong hẻm 51 Nguyễn Văn Cừ, yên tĩnh, an ninh tốt.',
      'Cách chợ An Khánh 500 m, gần trường tiểu học và trạm y tế phường.',
    ),
    priceAmount: 2_200_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 2_200_000,
    areaM2: '26.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'NEEDS_VERIFICATION',
    isFeatured: false,
    publishedDaysAgo: null,
  },
  {
    id: listingId(9),
    code: 'LS-0009',
    propertyId: propertyId(3),
    unitId: unitId(11),
    listingType: 'RENT',
    category: 'APARTMENT_HOUSE',
    title: 'Căn hộ Studio Hưng Lợi full nội thất',
    slug: 'can-ho-studio-hung-loi-full-noi-that',
    description: longDescription(
      'Căn hộ studio 35 m² full nội thất tại Hưng Lợi, Ninh Kiều.',
      'Có thang máy, hầm xe, bảo vệ 24/7; hợp đồng tối thiểu 12 tháng, đóng 1 cọc 1.',
    ),
    priceAmount: 3_500_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 3_500_000,
    areaM2: '35.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: true,
    publishedDaysAgo: 4,
  },
  {
    id: listingId(10),
    code: 'LS-0010',
    propertyId: propertyId(3),
    unitId: unitId(12),
    listingType: 'RENT',
    category: 'APARTMENT_HOUSE',
    title: 'Căn hộ 1 phòng ngủ Hưng Lợi có thang máy',
    slug: 'can-ho-1-phong-ngu-hung-loi-co-thang-may',
    description: longDescription(
      'Căn hộ 1 phòng ngủ 48 m² tại chung cư mini Hưng Lợi, có thang máy.',
      'Nội thất đầy đủ gồm máy lạnh, tủ lạnh, máy giặt và bếp từ.',
    ),
    priceAmount: 4_500_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 4_500_000,
    areaM2: '48.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: false,
    publishedDaysAgo: 3,
  },
  {
    id: listingId(11),
    code: 'LS-0011',
    propertyId: propertyId(4),
    unitId: unitId(14),
    listingType: 'RENT',
    category: 'APARTMENT_HOUSE',
    title: 'Căn hộ dịch vụ 1PN Cái Khế gần ĐH KT-CN',
    slug: 'can-ho-dich-vu-1pn-cai-khe-gan-dh-kt-cn',
    description: longDescription(
      'Căn hộ dịch vụ 1 phòng ngủ 45 m² tại Cái Khế, gần ĐH Kỹ thuật - Công nghệ.',
      'Có ban công, bếp riêng, máy giặt chung; phí nước tính theo người.',
    ),
    priceAmount: 4_200_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 4_200_000,
    areaM2: '45.00',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: false,
    publishedDaysAgo: 2,
  },
  {
    id: listingId(12),
    code: 'LS-0012',
    propertyId: propertyId(5),
    unitId: unitId(16),
    listingType: 'RENT',
    category: 'COMMERCIAL_SPACE',
    title: 'Mặt bằng kinh doanh 90m2 mặt tiền Mậu Thân',
    slug: 'mat-bang-kinh-doanh-90m2-mat-tien-mau-than',
    description: longDescription(
      'Mặt bằng kinh doanh 90 m² mặt tiền đường Mậu Thân, đoạn sầm uất nhất Ninh Kiều.',
      'Phù hợp nhà hàng, quán cà phê, cửa hàng tiện lợi; hợp đồng dài hạn 3–5 năm.',
    ),
    priceAmount: 20_000_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 60_000_000,
    areaM2: '90.00',
    bedrooms: null,
    bathrooms: 1,
    status: 'PUBLISHED',
    isFeatured: false,
    publishedDaysAgo: 1,
  },
  {
    id: listingId(13),
    code: 'LS-0013',
    propertyId: propertyId(6),
    unitId: unitId(18),
    listingType: 'RENT',
    category: 'COMMERCIAL_SPACE',
    title: 'Mặt bằng góc 2 mặt tiền gần bến Ninh Kiều',
    slug: 'mat-bang-goc-2-mat-tien-gan-ben-ninh-kieu',
    description: longDescription(
      'Mặt bằng góc 2 mặt tiền 120 m² đường Trần Văn Khéo, cách bến Ninh Kiều 400 m.',
      'Vị trí đắc địa cho ngành F&B và dịch vụ du lịch; giá có thương lượng.',
    ),
    priceAmount: 15_000_000,
    priceUnit: 'PER_MONTH',
    depositAmount: 45_000_000,
    areaM2: '120.00',
    bedrooms: null,
    bathrooms: 2,
    status: 'PENDING_REVIEW',
    isFeatured: false,
    publishedDaysAgo: null,
  },
  {
    id: listingId(14),
    code: 'LS-0014',
    propertyId: propertyId(7),
    unitId: unitId(19),
    listingType: 'SALE',
    category: 'SALE_TRANSFER',
    title: 'Bán nhà phố 1 trệt 2 lầu KĐT Hưng Phú',
    slug: 'ban-nha-pho-1-tret-2-lau-kdt-hung-phu',
    description: longDescription(
      'Bán nhà phố 1 trệt 2 lầu diện tích 200 m² sàn trong KĐT Hưng Phú, Cái Răng.',
      'Sổ hồng riêng, hoàn công đầy đủ, hướng Đông Nam, đường nội bộ 12 m.',
    ),
    priceAmount: 4_200_000_000,
    priceUnit: 'TOTAL',
    depositAmount: null,
    areaM2: '200.00',
    bedrooms: 4,
    bathrooms: 4,
    status: 'PUBLISHED',
    isFeatured: false,
    publishedDaysAgo: 8,
  },
  {
    id: listingId(15),
    code: 'LS-0015',
    propertyId: propertyId(8),
    unitId: unitId(20),
    listingType: 'SALE',
    category: 'SALE_TRANSFER',
    title: 'Bán nhà 1 trệt 1 lầu KDC 91B Ninh Kiều',
    slug: 'ban-nha-1-tret-1-lau-kdc-91b-ninh-kieu',
    description: longDescription(
      'Bán nhà 1 trệt 1 lầu 150 m² sàn tại KDC 91B, phường An Khánh, Ninh Kiều.',
      'Nhà mới, gần chợ 91B và trường học, khu dân cư an ninh, đường 8 m.',
    ),
    priceAmount: 3_800_000_000,
    priceUnit: 'TOTAL',
    depositAmount: null,
    areaM2: '150.00',
    bedrooms: 3,
    bathrooms: 3,
    status: 'PUBLISHED',
    isFeatured: false,
    publishedDaysAgo: 6,
  },
];

type LeadStatus =
  'NEW' | 'CLAIMED' | 'CONTACTED' | 'VIEWING_SCHEDULED' | 'CLOSED_WON' | 'CLOSED_LOST';

interface LeadPlan {
  readonly status: LeadStatus;
  readonly listingIndex: number;
  readonly customerName: string;
  readonly phone: string;
  readonly createdDaysAgo: number;
  readonly lostReason?:
    'NO_RESPONSE' | 'PRICE_TOO_HIGH' | 'LOCATION_UNSUITABLE' | 'RENTED_BY_OTHER';
  readonly dealValue?: number;
  readonly expectedCommission?: number;
  readonly actualCommission?: number;
}

const LEAD_PLANS: readonly LeadPlan[] = [
  {
    status: 'NEW',
    listingIndex: 1,
    customerName: 'Nguyễn Minh Khôi',
    phone: '0908111001',
    createdDaysAgo: 1,
  },
  {
    status: 'NEW',
    listingIndex: 2,
    customerName: 'Trần Gia Hân',
    phone: '0908111002',
    createdDaysAgo: 1,
  },
  {
    status: 'NEW',
    listingIndex: 3,
    customerName: 'Lê Bảo Châu',
    phone: '0908111003',
    createdDaysAgo: 2,
  },
  {
    status: 'NEW',
    listingIndex: 5,
    customerName: 'Phạm Quốc Bảo',
    phone: '0908111004',
    createdDaysAgo: 2,
  },
  {
    status: 'NEW',
    listingIndex: 6,
    customerName: 'Võ Ngọc Diệp',
    phone: '0908111005',
    createdDaysAgo: 2,
  },
  {
    status: 'NEW',
    listingIndex: 7,
    customerName: 'Đặng Anh Tuấn',
    phone: '0908111006',
    createdDaysAgo: 3,
  },
  {
    status: 'NEW',
    listingIndex: 9,
    customerName: 'Bùi Thảo Vy',
    phone: '0908111007',
    createdDaysAgo: 3,
  },
  {
    status: 'NEW',
    listingIndex: 10,
    customerName: 'Hồ Nhật Nam',
    phone: '0908111008',
    createdDaysAgo: 3,
  },
  {
    status: 'CLAIMED',
    listingIndex: 1,
    customerName: 'Ngô Kim Ngân',
    phone: '0908111009',
    createdDaysAgo: 4,
  },
  {
    status: 'CLAIMED',
    listingIndex: 2,
    customerName: 'Dương Tấn Phát',
    phone: '0908111010',
    createdDaysAgo: 4,
  },
  {
    status: 'CLAIMED',
    listingIndex: 3,
    customerName: 'Lý Thanh Trúc',
    phone: '0908111011',
    createdDaysAgo: 4,
  },
  {
    status: 'CLAIMED',
    listingIndex: 6,
    customerName: 'Trịnh Văn Sơn',
    phone: '0908111012',
    createdDaysAgo: 5,
  },
  {
    status: 'CLAIMED',
    listingIndex: 9,
    customerName: 'Mai Phương Linh',
    phone: '0908111013',
    createdDaysAgo: 5,
  },
  {
    status: 'CLAIMED',
    listingIndex: 11,
    customerName: 'Cao Đức Thịnh',
    phone: '0908111014',
    createdDaysAgo: 5,
  },
  {
    status: 'CONTACTED',
    listingIndex: 1,
    customerName: 'Đỗ Hoàng Yến',
    phone: '0908111015',
    createdDaysAgo: 6,
  },
  {
    status: 'CONTACTED',
    listingIndex: 7,
    customerName: 'Vũ Trọng Khang',
    phone: '0908111016',
    createdDaysAgo: 6,
  },
  {
    status: 'CONTACTED',
    listingIndex: 9,
    customerName: 'Phan Mỹ Duyên',
    phone: '0908111017',
    createdDaysAgo: 7,
  },
  {
    status: 'CONTACTED',
    listingIndex: 12,
    customerName: 'Lâm Chí Cường',
    phone: '0908111018',
    createdDaysAgo: 7,
  },
  {
    status: 'CONTACTED',
    listingIndex: 14,
    customerName: 'Tạ Quang Huy',
    phone: '0908111019',
    createdDaysAgo: 8,
  },
  {
    status: 'VIEWING_SCHEDULED',
    listingIndex: 2,
    customerName: 'Nguyễn Thùy Dương',
    phone: '0908111020',
    createdDaysAgo: 9,
  },
  {
    status: 'VIEWING_SCHEDULED',
    listingIndex: 6,
    customerName: 'Trần Quốc Đạt',
    phone: '0908111021',
    createdDaysAgo: 9,
  },
  {
    status: 'VIEWING_SCHEDULED',
    listingIndex: 10,
    customerName: 'Lê Khánh Hòa',
    phone: '0908111022',
    createdDaysAgo: 10,
  },
  {
    status: 'CLOSED_WON',
    listingIndex: 1,
    customerName: 'Phạm Nhật Minh',
    phone: '0908111023',
    createdDaysAgo: 20,
    dealValue: 18_000_000,
    expectedCommission: 900_000,
    actualCommission: 900_000,
  },
  {
    status: 'CLOSED_WON',
    listingIndex: 7,
    customerName: 'Võ Thị Hồng',
    phone: '0908111024',
    createdDaysAgo: 18,
    dealValue: 31_200_000,
    expectedCommission: 1_560_000,
    actualCommission: 1_560_000,
  },
  {
    status: 'CLOSED_WON',
    listingIndex: 14,
    customerName: 'Đặng Văn Lộc',
    phone: '0908111025',
    createdDaysAgo: 25,
    dealValue: 4_200_000_000,
    expectedCommission: 84_000_000,
    actualCommission: 84_000_000,
  },
  {
    status: 'CLOSED_WON',
    listingIndex: 15,
    customerName: 'Bùi Thanh Hà',
    phone: '0908111026',
    createdDaysAgo: 22,
    dealValue: 3_800_000_000,
    expectedCommission: 76_000_000,
    actualCommission: 76_000_000,
  },
  {
    status: 'CLOSED_LOST',
    listingIndex: 3,
    customerName: 'Hồ Văn Tài',
    phone: '0908111027',
    createdDaysAgo: 16,
    lostReason: 'RENTED_BY_OTHER',
  },
  {
    status: 'CLOSED_LOST',
    listingIndex: 6,
    customerName: 'Ngô Bảo Trân',
    phone: '0908111028',
    createdDaysAgo: 15,
    lostReason: 'PRICE_TOO_HIGH',
  },
  {
    status: 'CLOSED_LOST',
    listingIndex: 11,
    customerName: 'Dương Minh Quân',
    phone: '0908111029',
    createdDaysAgo: 14,
    lostReason: 'LOCATION_UNSUITABLE',
  },
  {
    status: 'CLOSED_LOST',
    listingIndex: 13,
    customerName: 'Lý Gia Bảo',
    phone: '0908111030',
    createdDaysAgo: 13,
    lostReason: 'NO_RESPONSE',
  },
];

// ---------------------------------------------------------------------
// Thực thi seed
// ---------------------------------------------------------------------

interface PiiSecrets {
  readonly pepper: string;
  readonly encryptionKey: string;
}

async function seedUsers(sql: SeedTx, passwordHash: string): Promise<void> {
  const roles = await sql<{ id: string; code: string }[]>`SELECT id, code FROM roles`;
  const roleIdByCode = new Map(roles.map((row) => [row.code, row.id]));

  const rows = USERS.map((user) => ({
    id: user.id,
    email: user.email,
    password_hash: passwordHash,
    full_name: user.fullName,
    status: 'ACTIVE' as const,
    must_change_password: true,
  }));

  await sql`
    INSERT INTO users ${sql(rows, 'id', 'email', 'password_hash', 'full_name', 'status', 'must_change_password')}
    ON CONFLICT (id) DO NOTHING
  `;

  const roleRows = USERS.flatMap((user) => {
    const resolved = roleIdByCode.get(user.roleCode);
    if (resolved === undefined) {
      throw new Error(`Role ${user.roleCode} chưa được seed ở migration 0012`);
    }
    return [{ user_id: user.id, role_id: resolved, granted_by: userId(1) }];
  });

  await sql`
    INSERT INTO user_roles ${sql(roleRows, 'user_id', 'role_id', 'granted_by')}
    ON CONFLICT DO NOTHING
  `;

  const scopeRows = USERS.map((user) => ({
    user_id: user.id,
    province_id: PROVINCE_ID,
  }));

  await sql`
    INSERT INTO user_province_scopes ${sql(scopeRows, 'user_id', 'province_id')}
    ON CONFLICT DO NOTHING
  `;
}

async function seedPartners(sql: SeedTx, secrets: PiiSecrets): Promise<void> {
  const rows = PARTNERS.map((partner) => {
    const phone = preparePhone(partner.phone, secrets.pepper, secrets.encryptionKey);
    return {
      id: partner.id,
      code: partner.code,
      type: partner.type,
      full_name: partner.fullName,
      display_name: partner.displayName,
      phone_hash: phone.hash,
      phone_encrypted: phone.encrypted,
      phone_last4: phone.last4,
      province_id: PROVINCE_ID,
      district_id: partner.districtId,
      ward_id: partner.wardId,
      commission_type: partner.commissionType,
      commission_value: partner.commissionValue,
      commission_min_amount: partner.commissionMinAmount,
      source: 'FIELD_VISIT' as const,
      trust_score: 70,
      notes: 'Bản ghi demo — dữ liệu liên hệ đã được băm và mã hóa.',
      created_by: userId(4),
      updated_by: userId(4),
    };
  });

  await sql`
    INSERT INTO partners ${sql(
      rows,
      'id',
      'code',
      'type',
      'full_name',
      'display_name',
      'phone_hash',
      'phone_encrypted',
      'phone_last4',
      'province_id',
      'district_id',
      'ward_id',
      'commission_type',
      'commission_value',
      'commission_min_amount',
      'source',
      'trust_score',
      'notes',
      'created_by',
      'updated_by',
    )}
    ON CONFLICT (id) DO NOTHING
  `;
}

async function seedProperties(sql: SeedTx, obfuscationSalt: string): Promise<void> {
  const rows = PROPERTIES.map((property) => {
    const obfuscated = obfuscateLocation({
      propertyId: property.id,
      exactLng: property.exactLng,
      exactLat: property.exactLat,
      salt: obfuscationSalt,
    });

    return {
      id: property.id,
      code: property.code,
      partner_id: property.partnerId,
      province_id: PROVINCE_ID,
      district_id: property.districtId,
      ward_id: property.wardId,
      property_category: property.category,
      name: property.name,
      exact_address: property.exactAddress,
      public_address: property.publicAddress,
      exact_location: toEwktPoint(property.exactLng, property.exactLat),
      public_location: toEwktPoint(obfuscated.publicLng, obfuscated.publicLat),
      public_radius_m: obfuscated.radiusM,
      landmark_id: property.landmarkId,
      total_units: property.totalUnits,
      total_floors: property.totalFloors,
      frontage_m: null,
      alley_width_m: null,
      commission_type: property.commissionType,
      commission_value: property.commissionValue,
      commission_min_amount: property.commissionMinAmount,
      description_internal: property.descriptionInternal,
      status: 'ACTIVE' as const,
      created_by: userId(4),
      updated_by: userId(4),
    };
  });

  await sql`
    INSERT INTO properties ${sql(
      rows,
      'id',
      'code',
      'partner_id',
      'province_id',
      'district_id',
      'ward_id',
      'property_category',
      'name',
      'exact_address',
      'public_address',
      'exact_location',
      'public_location',
      'public_radius_m',
      'landmark_id',
      'total_units',
      'total_floors',
      'frontage_m',
      'alley_width_m',
      'commission_type',
      'commission_value',
      'commission_min_amount',
      'description_internal',
      'status',
      'created_by',
      'updated_by',
    )}
    ON CONFLICT (id) DO NOTHING
  `;
}

async function seedUnits(sql: SeedTx): Promise<void> {
  const rows = UNITS.map((unit) => ({
    id: unit.id,
    property_id: unit.propertyId,
    code: unit.code,
    name: unit.name,
    unit_category: unit.category,
    floor: unit.floor,
    area_m2: unit.areaM2,
    max_occupants: unit.maxOccupants,
    standard_rent_price: unit.rentPrice,
    deposit_amount: unit.rentPrice,
    deposit_months: unit.rentPrice === null ? null : '1.00',
    electricity_price_per_kwh: unit.electricityPrice,
    electricity_billing_mode: 'METER' as const,
    water_price_per_m3: unit.waterMode === 'METER' ? unit.waterPrice : null,
    water_billing_mode: unit.waterMode,
    water_price_per_person: unit.waterMode === 'PER_PERSON' ? unit.waterPrice : null,
    internet_fee: 100_000,
    parking_fee: 50_000,
    service_fee: 50_000,
    garbage_fee: 20_000,
    furnished_level: unit.furnished,
    amenities: JSON.stringify(unit.amenities),
    total_room_count: 1,
    available_room_count: 1,
    status: 'AVAILABLE' as const,
    sort_order: Number.parseInt(unit.code.replace(/\D/g, ''), 10) || 0,
  }));

  await sql`
    INSERT INTO property_units ${sql(
      rows,
      'id',
      'property_id',
      'code',
      'name',
      'unit_category',
      'floor',
      'area_m2',
      'max_occupants',
      'standard_rent_price',
      'deposit_amount',
      'deposit_months',
      'electricity_price_per_kwh',
      'electricity_billing_mode',
      'water_price_per_m3',
      'water_billing_mode',
      'water_price_per_person',
      'internet_fee',
      'parking_fee',
      'service_fee',
      'garbage_fee',
      'furnished_level',
      'amenities',
      'total_room_count',
      'available_room_count',
      'status',
      'sort_order',
    )}
    ON CONFLICT (id) DO NOTHING
  `;
}

async function seedListings(sql: SeedTx): Promise<void> {
  // public_address / public_location / province / district / ward do NOT được cấp:
  // trigger trg_listings_sync_location lấy từ properties khi INSERT.
  const rows = LISTINGS.map((listing) => {
    const publishedAt =
      listing.publishedDaysAgo === null ? null : daysAgo(listing.publishedDaysAgo);
    const verifiedAt = publishedAt;
    const expiresAt = publishedAt === null ? null : new Date(publishedAt.getTime() + 30 * DAY_MS);

    return {
      id: listing.id,
      code: listing.code,
      property_id: listing.propertyId,
      unit_id: listing.unitId,
      listing_type: listing.listingType,
      property_category: listing.category,
      title: listing.title,
      slug: listing.slug,
      description: listing.description,
      price_amount: listing.priceAmount,
      price_unit: listing.priceUnit,
      deposit_amount: listing.depositAmount,
      price_note: null,
      area_m2: listing.areaM2,
      bedrooms: listing.bedrooms,
      bathrooms: listing.bathrooms,
      status: listing.status,
      is_featured: listing.isFeatured,
      published_at: publishedAt,
      verified_at: verifiedAt,
      verified_by: verifiedAt === null ? null : userId(3),
      expires_at: expiresAt,
      needs_verification_since: listing.status === 'NEEDS_VERIFICATION' ? daysAgo(1) : null,
      seo_title: listing.title,
      seo_description: listing.description.slice(0, 160),
      view_count: 0,
      lead_count: 0,
      version: 1,
      created_by: userId(4),
      updated_by: userId(4),
      created_at: daysAgo((listing.publishedDaysAgo ?? 1) + 2),
    };
  });

  await sql`
    INSERT INTO listings ${sql(
      rows,
      'id',
      'code',
      'property_id',
      'unit_id',
      'listing_type',
      'property_category',
      'title',
      'slug',
      'description',
      'price_amount',
      'price_unit',
      'deposit_amount',
      'price_note',
      'area_m2',
      'bedrooms',
      'bathrooms',
      'status',
      'is_featured',
      'published_at',
      'verified_at',
      'verified_by',
      'expires_at',
      'needs_verification_since',
      'seo_title',
      'seo_description',
      'view_count',
      'lead_count',
      'version',
      'created_by',
      'updated_by',
      'created_at',
    )}
    ON CONFLICT (id) DO NOTHING
  `;

  const rentRows = LISTINGS.filter((listing) => listing.listingType === 'RENT').map((listing) => ({
    listing_id: listing.id,
    electricity_price: 3_500,
    electricity_billing_mode: 'METER' as const,
    water_price: 20_000,
    water_billing_mode: 'METER' as const,
    water_price_per_person: null,
    internet_fee: 100_000,
    parking_fee: 50_000,
    service_fee: 50_000,
    garbage_fee: 20_000,
    deposit_months: '1.00',
    min_lease_months: 6,
    max_occupants: 2,
    curfew_time: null,
    allow_foreigners: false,
    allow_pets: false,
    allow_cooking: true,
    allow_business_registration: false,
    has_private_wc: true,
    has_balcony: listing.category !== 'BOARDING_ROOM',
    has_window: true,
    has_mezzanine: listing.category === 'BOARDING_ROOM',
    parking_type: 'MOTORBIKE' as const,
    room_condition: 'GOOD' as const,
    handover_date: null,
    amenities: JSON.stringify({ wifi: true, aircon: true, parking: true }),
    furniture: JSON.stringify({ bed: true, wardrobe: true, desk: true }),
    note: 'Điện nước tính theo đồng hồ riêng, thanh toán đầu tháng.',
  }));

  await sql`
    INSERT INTO rental_listing_details ${sql(
      rentRows,
      'listing_id',
      'electricity_price',
      'electricity_billing_mode',
      'water_price',
      'water_billing_mode',
      'water_price_per_person',
      'internet_fee',
      'parking_fee',
      'service_fee',
      'garbage_fee',
      'deposit_months',
      'min_lease_months',
      'max_occupants',
      'curfew_time',
      'allow_foreigners',
      'allow_pets',
      'allow_cooking',
      'allow_business_registration',
      'has_private_wc',
      'has_balcony',
      'has_window',
      'has_mezzanine',
      'parking_type',
      'room_condition',
      'handover_date',
      'amenities',
      'furniture',
      'note',
    )}
    ON CONFLICT (listing_id) DO NOTHING
  `;

  const saleRows = LISTINGS.filter((listing) => listing.listingType === 'SALE').map((listing) => ({
    listing_id: listing.id,
    land_area_m2: listing.category === 'SALE_TRANSFER' ? '100.00' : null,
    floor_area_m2: listing.areaM2,
    frontage_m: '5.00',
    alley_width_m: null,
    direction: 'SE' as const,
    legal_status: 'SO_HONG' as const,
    planning_status: 'CLEAR' as const,
    floors: 3,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    handover_status: 'READY' as const,
    commission_type: 'PERCENT_TOTAL' as const,
    commission_value: '2.00',
    commission_months: null,
    co_brokerage: false,
    transfer_fee_bearer: 'BUYER' as const,
    remaining_lease_months: null,
    includes_equipment: false,
    includes_inventory: false,
    price_per_m2: Math.round(listing.priceAmount / Number.parseFloat(listing.areaM2)),
    note: 'Giá bán đã bao gồm toàn bộ nội thất gắn tường.',
  }));

  await sql`
    INSERT INTO sale_listing_details ${sql(
      saleRows,
      'listing_id',
      'land_area_m2',
      'floor_area_m2',
      'frontage_m',
      'alley_width_m',
      'direction',
      'legal_status',
      'planning_status',
      'floors',
      'bedrooms',
      'bathrooms',
      'handover_status',
      'commission_type',
      'commission_value',
      'commission_months',
      'co_brokerage',
      'transfer_fee_bearer',
      'remaining_lease_months',
      'includes_equipment',
      'includes_inventory',
      'price_per_m2',
      'note',
    )}
    ON CONFLICT (listing_id) DO NOTHING
  `;
}

async function seedMediaAssets(sql: SeedTx): Promise<void> {
  const UNSPLASH_COVERS = [
    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&q=80',
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80',
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=80',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80',
    'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800&q=80',
    'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800&q=80',
    'https://images.unsplash.com/photo-1459767129954-1b1c1f9b9ace?w=800&q=80',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&q=80',
    'https://images.unsplash.com/photo-1544984243-ec57ea16fe25?w=800&q=80',
    'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?w=800&q=80',
    'https://images.unsplash.com/photo-1565538810643-b5bdb714032a?w=800&q=80',
    'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=800&q=80',
    'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?w=800&q=80',
    'https://images.unsplash.com/photo-1523217582562-09d0def993a6?w=800&q=80',
    'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=800&q=80',
  ];

  const UNSPLASH_THUMBS = UNSPLASH_COVERS.map((url) => url.replace('w=800', 'w=400'));

  // 15 Cover images cho 15 listings
  for (let i = 1; i <= 15; i++) {
    const coverUrl = UNSPLASH_COVERS[(i - 1) % UNSPLASH_COVERS.length]!;
    const thumbUrl = UNSPLASH_THUMBS[(i - 1) % UNSPLASH_THUMBS.length]!;
    const variants = {
      thumb: { cdnUrl: thumbUrl, width: 400, height: 300 },
      detail: { cdnUrl: coverUrl, width: 800, height: 600 },
    };
    await sql`
      INSERT INTO media_assets (
        id, owner_id, owner_type, bucket, is_private, storage_key, cdn_url,
        kind, role, mime_type, size_bytes, width, height,
        checksum_sha256, variants, watermark_applied, status, sort_order, created_by
      ) VALUES (
        ${mediaId(i)},
        ${listingId(i)},
        'LISTING',
        'PUBLIC',
        false,
        ${'listings/' + listingId(i) + '/cover-' + i + '.webp'},
        ${coverUrl},
        'IMAGE',
        'COVER',
        'image/webp',
        250000,
        800,
        600,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        ${JSON.stringify(variants)},
        true,
        'READY',
        0,
        ${userId(1)}
      )
      ON CONFLICT (id) DO NOTHING
    `;
  }

  // 2 gallery images per listing cho 5 listings đầu tiên
  let gCount = 0;
  for (let i = 1; i <= 5; i++) {
    for (let j = 1; j <= 2; j++) {
      gCount++;
      const idx = (i * 2 + j) % UNSPLASH_COVERS.length;
      const galleryUrl = UNSPLASH_COVERS[idx]!;
      const thumbUrl = UNSPLASH_THUMBS[idx]!;
      const variants = {
        thumb: { cdnUrl: thumbUrl, width: 400, height: 300 },
        detail: { cdnUrl: galleryUrl, width: 800, height: 600 },
      };
      await sql`
        INSERT INTO media_assets (
          id, owner_id, owner_type, bucket, is_private, storage_key, cdn_url,
          kind, role, mime_type, size_bytes, width, height,
          checksum_sha256, variants, watermark_applied, status, sort_order, created_by
        ) VALUES (
          ${mediaId(15 + gCount)},
          ${listingId(i)},
          'LISTING',
          'PUBLIC',
          false,
          ${'listings/' + listingId(i) + '/gallery-' + j + '.webp'},
          ${galleryUrl},
          'IMAGE',
          'GALLERY',
          'image/webp',
          200000,
          800,
          600,
          'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
          ${JSON.stringify(variants)},
          true,
          'READY',
          ${j},
          ${userId(1)}
        )
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }
}

async function seedLeads(sql: SeedTx, secrets: PiiSecrets): Promise<void> {
  const listingById = new Map(LISTINGS.map((listing) => [listing.id, listing]));

  const leadRows = LEAD_PLANS.map((plan, index) => {
    const listing = LISTINGS[plan.listingIndex - 1];
    if (listing === undefined) {
      throw new Error(`Lead #${index + 1} trỏ tới listing index không tồn tại`);
    }
    const property = PROPERTIES.find((item) => item.id === listing.propertyId);
    if (property === undefined) {
      throw new Error(`Không tìm thấy property cho listing ${listing.code}`);
    }

    const phone = preparePhone(plan.phone, secrets.pepper, secrets.encryptionKey);
    const createdAt = daysAgo(plan.createdDaysAgo);
    const claimed = plan.status !== 'NEW';
    const closed = plan.status === 'CLOSED_WON' || plan.status === 'CLOSED_LOST';

    return {
      id: leadId(index + 1),
      code: `LD-261117-${String(index + 1).padStart(4, '0')}`,
      listing_id: listing.id,
      property_id: property.id,
      unit_id: listing.unitId,
      customer_name: plan.customerName,
      customer_phone_hash: phone.hash,
      customer_phone_encrypted: phone.encrypted,
      customer_phone_last4: phone.last4,
      customer_email_encrypted: null,
      preferred_contact_channel: 'PHONE' as const,
      message: 'Khách để lại số, mong được gọi tư vấn trong ngày.',
      desired_viewing_at: plan.status === 'VIEWING_SCHEDULED' ? daysAhead(2) : null,
      status: plan.status,
      source: 'WEBSITE' as const,
      province_id: PROVINCE_ID,
      district_id: property.districtId,
      claimed_by: claimed ? userId(5) : null,
      claimed_at: claimed ? new Date(createdAt.getTime() + 30 * 60 * 1000) : null,
      claim_expires_at: claimed ? new Date(createdAt.getTime() + 2 * 60 * 60 * 1000) : null,
      first_contacted_at:
        plan.status === 'CONTACTED' ||
        plan.status === 'VIEWING_SCHEDULED' ||
        plan.status === 'CLOSED_WON' ||
        plan.status === 'CLOSED_LOST'
          ? new Date(createdAt.getTime() + 2 * 60 * 60 * 1000)
          : null,
      viewing_scheduled_at:
        plan.status === 'VIEWING_SCHEDULED' ? new Date(createdAt.getTime() + DAY_MS) : null,
      viewing_completed_at:
        plan.status === 'CLOSED_WON' || plan.status === 'CLOSED_LOST'
          ? new Date(createdAt.getTime() + 2 * DAY_MS)
          : null,
      closed_at: closed ? new Date(createdAt.getTime() + 5 * DAY_MS) : null,
      closed_reason: closed ? 'Hoàn tất quy trình tư vấn demo' : null,
      lost_reason: plan.status === 'CLOSED_LOST' ? (plan.lostReason ?? 'NO_RESPONSE') : null,
      deal_value: plan.dealValue ?? null,
      expected_commission: plan.expectedCommission ?? null,
      actual_commission: plan.actualCommission ?? null,
      commission_basis: JSON.stringify({ rule: 'DEFAULT', source: 'defaultCommissionRule' }),
      duplicate_of_lead_id: null,
      utm: JSON.stringify({ source: 'seed', campaign: 'demo-2026' }),
      ip_hash: null,
      user_agent: 'seed-script/1.0',
      created_at: createdAt,
    };
  });

  // Bảo đảm không seed lead trỏ tới listing không tồn tại (lỗi lập trình).
  for (const row of leadRows) {
    if (!listingById.has(row.listing_id)) {
      throw new Error(`Lead ${row.code} trỏ tới listing ${row.listing_id} không tồn tại`);
    }
  }

  await sql`
    INSERT INTO leads ${sql(
      leadRows,
      'id',
      'code',
      'listing_id',
      'property_id',
      'unit_id',
      'customer_name',
      'customer_phone_hash',
      'customer_phone_encrypted',
      'customer_phone_last4',
      'customer_email_encrypted',
      'preferred_contact_channel',
      'message',
      'desired_viewing_at',
      'status',
      'source',
      'province_id',
      'district_id',
      'claimed_by',
      'claimed_at',
      'claim_expires_at',
      'first_contacted_at',
      'viewing_scheduled_at',
      'viewing_completed_at',
      'closed_at',
      'closed_reason',
      'lost_reason',
      'deal_value',
      'expected_commission',
      'actual_commission',
      'commission_basis',
      'duplicate_of_lead_id',
      'utm',
      'ip_hash',
      'user_agent',
      'created_at',
    )}
    ON CONFLICT (id) DO NOTHING
  `;

  // Hoạt động: mọi lead có CREATED; lead đã nhận có thêm CLAIMED.
  const activityRows: Array<Record<string, unknown>> = [];
  let activityCounter = 0;

  LEAD_PLANS.forEach((plan, index) => {
    const id = leadId(index + 1);
    const listing = LISTINGS[plan.listingIndex - 1];
    if (listing === undefined) return;

    activityCounter += 1;
    activityRows.push({
      id: activityId(activityCounter),
      lead_id: id,
      actor_id: null,
      actor_role: null,
      type: 'CREATED',
      content: `Lead được tạo từ tin ${listing.code}`,
      metadata: JSON.stringify({ listingCode: listing.code }),
      is_system: true,
      created_at: daysAgo(plan.createdDaysAgo),
    });

    if (plan.status !== 'NEW') {
      activityCounter += 1;
      activityRows.push({
        id: activityId(activityCounter),
        lead_id: id,
        actor_id: userId(5),
        actor_role: 'CONTACT_OPERATOR',
        type: 'CLAIMED',
        content: 'Nhận lead để tư vấn',
        metadata: JSON.stringify({ claimedBy: 'operator@taydo.local' }),
        is_system: false,
        created_at: new Date(daysAgo(plan.createdDaysAgo).getTime() + 30 * 60 * 1000),
      });
    }
  });

  await sql`
    INSERT INTO lead_activities ${sql(
      activityRows,
      'id',
      'lead_id',
      'actor_id',
      'actor_role',
      'type',
      'content',
      'metadata',
      'is_system',
      'created_at',
    )}
    ON CONFLICT (id) DO NOTHING
  `;
}

async function seedContactReveals(sql: SeedTx): Promise<void> {
  const rows = [
    {
      id: revealId(1),
      lead_id: leadId(15),
      actor_id: userId(5),
      partner_id: partnerId(2),
      fields: ['OWNER_PHONE', 'EXACT_ADDRESS'],
      reason: 'Cần liên hệ chủ nhà để xác nhận lịch xem phòng cho khách',
      created_at: daysAgo(5),
    },
    {
      id: revealId(2),
      lead_id: leadId(23),
      actor_id: userId(5),
      partner_id: partnerId(2),
      fields: ['OWNER_PHONE', 'COMMISSION'],
      reason: 'Thương lượng mức hoa hồng trước khi chốt hợp đồng thuê',
      created_at: daysAgo(19),
    },
  ];

  await sql`
    INSERT INTO contact_reveals ${sql(
      rows,
      'id',
      'lead_id',
      'actor_id',
      'partner_id',
      'fields',
      'reason',
      'created_at',
    )}
    ON CONFLICT (id) DO NOTHING
  `;
}

async function main(): Promise<void> {
  loadEnv();

  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('Seed demo bị chặn ở production — đặt NODE_ENV khác production');
  }
  if (process.env['ALLOW_DEMO_SEED'] !== 'true') {
    throw new Error('Đặt ALLOW_DEMO_SEED=true trong .env để cho phép seed dữ liệu demo');
  }

  const secrets: PiiSecrets = {
    pepper: requireEnv('PHONE_HASH_PEPPER'),
    encryptionKey: requireEnv('PII_ENCRYPTION_KEY'),
  };
  const obfuscationSalt = requireEnv('OBFUSCATION_SALT');
  const password = process.env['SEED_ADMIN_PASSWORD'] ?? 'TayDo@2026';

  const passwordHash = await argon2Hash(password, {
    algorithm: ARGON2ID,
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  });

  const sql = createScriptClient(databaseUrl());

  try {
    const count = await sql<{ total: number }[]>`SELECT count(*)::int AS total FROM roles`;
    if ((count[0]?.total ?? 0) === 0) {
      throw new Error(
        'Chưa có role hệ thống. Chạy `pnpm --filter @rental-taydo/db migrate` trước.',
      );
    }

    await sql.begin(async (tx) => {
      await seedUsers(tx, passwordHash);
      await seedPartners(tx, secrets);
      await seedProperties(tx, obfuscationSalt);
      await seedUnits(tx);
      await seedListings(tx);
      await seedMediaAssets(tx);
      await seedLeads(tx, secrets);
      await seedContactReveals(tx);
    });

    const summary = await sql<
      {
        users: number;
        partners: number;
        properties: number;
        units: number;
        listings: number;
        media: number;
        leads: number;
      }[]
    >`
      SELECT
        (SELECT count(*)::int FROM users) AS users,
        (SELECT count(*)::int FROM partners) AS partners,
        (SELECT count(*)::int FROM properties) AS properties,
        (SELECT count(*)::int FROM property_units) AS units,
        (SELECT count(*)::int FROM listings) AS listings,
        (SELECT count(*)::int FROM media_assets) AS media,
        (SELECT count(*)::int FROM leads) AS leads
    `;

    const row = summary[0];
    process.stdout.write(
      'Seed demo hoàn tất:\n' +
        `  users      ${row?.users ?? 0}\n` +
        `  partners   ${row?.partners ?? 0}\n` +
        `  properties ${row?.properties ?? 0}\n` +
        `  units      ${row?.units ?? 0}\n` +
        `  listings   ${row?.listings ?? 0}\n` +
        `  media      ${row?.media ?? 0}\n` +
        `  leads      ${row?.leads ?? 0}\n` +
        `Tài khoản dev: ${USERS[0]?.email ?? ''} / mật khẩu trong SEED_ADMIN_PASSWORD\n`,
    );
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Seed thất bại: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
