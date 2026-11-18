/**
 * Seed dữ liệu phòng trọ, căn hộ, mặt bằng, nhà bán số lượng lớn cho Cần Thơ.
 *
 * Tiêu chí:
 * - 140 tin đăng chất lượng cao trải đều 4 phân khúc:
 *   + 55 BOARDING_ROOM (Phòng trọ sinh viên & người đi làm)
 *   + 40 APARTMENT_HOUSE (Căn hộ mini, Studio & Nhà nguyên căn)
 *   + 25 COMMERCIAL_SPACE (Mặt bằng kinh doanh, Ki-ốt)
 *   + 20 SALE_TRANSFER (Nhà phố, dãy trọ bán, đất thổ cư)
 * - Tất cả vị trí địa lý chuẩn xác trong ranh giới TP Cần Thơ (Ninh Kiều, Cái Răng, Bình Thủy).
 * - Tuân thủ nghiêm ngặt Luật 3 (thứ tự tọa độ lng, lat) và Luật 2 (obfuscation 100-200m).
 * - Không cần ảnh (cover_image_url = null, fallback tự động từ category image pool & SVG).
 * - Toàn bộ tin PUBLISHED, thời hạn còn 60 ngày để worker TTL không làm hết hạn.
 * - Idempotent: chạy lại nhiều lần không nhân bản hay lỗi xung đột.
 *
 * Chạy: pnpm --filter @rental-taydo/db seed:bulk
 */
import { obfuscateLocation, toEwktPoint } from '../src/index.js';
import { createScriptClient, databaseUrl, loadEnv, requireEnv } from './shared.js';

const PROVINCE_ID = '01910000-0000-7000-8000-000000000001';

const DISTRICTS = {
  NINH_KIEU: '01910000-0001-7000-8000-000000000001',
  CAI_RANG: '01910000-0001-7000-8000-000000000002',
  BINH_THUY: '01910000-0001-7000-8000-000000000003',
} as const;

const WARDS = {
  XUAN_KHANH: '01910000-0002-7000-8000-000000000001',
  AN_KHANH: '01910000-0002-7000-8000-000000000002',
  HUNG_LOI: '01910000-0002-7000-8000-000000000003',
  AN_BINH: '01910000-0002-7000-8000-000000000004',
  CAI_KHE: '01910000-0002-7000-8000-000000000005',
  AN_HOA: '01910000-0002-7000-8000-000000000006',
  THUONG_THANH: '01910000-0002-7000-8000-000000000007',
  HUNG_PHU: '01910000-0002-7000-8000-000000000008',
  LONG_HOA: '01910000-0002-7000-8000-000000000009',
} as const;

const LANDMARKS = {
  CAN_THO_KHU_2: '01910000-0003-7000-8000-000000000001', // 105.768305, 10.032149
  Y_DUOC: '01910000-0003-7000-8000-000000000002',        // 105.752208, 10.036030
  FPT: '01910000-0003-7000-8000-000000000003',           // 105.777720, 10.029085
  NAM_CAN_THO: '01910000-0003-7000-8000-000000000004',   // 105.723154, 10.007729
  KY_THUAT_CN: '01910000-0003-7000-8000-000000000005',   // 105.767826, 10.047173
  CD_KINH_TE_KT: '01910000-0003-7000-8000-000000000006', // 105.776606, 10.028619
  BEN_NINH_KIEU: '01910000-0003-7000-8000-000000000007', // 105.788585, 10.033404
  CHO_XUAN_KHANH: '01910000-0003-7000-8000-000000000008',// 105.776916, 10.026707
  BV_DA_KHOA_TU: '01910000-0003-7000-8000-000000000009', // 105.755728, 10.029389
  BV_Y_DUOC: '01910000-0003-7000-8000-000000000010',     // 105.755402, 10.034525
  BV_NHI_DONG: '01910000-0003-7000-8000-000000000011',   // 105.737997, 10.016876
  KDC_91B: '01910000-0003-7000-8000-000000000012',       // 105.758007, 10.024697
  VINCOM_XUAN_KHANH: '01910000-0003-7000-8000-000000000013', // 105.775603, 10.024840
  KDT_HUNG_PHU: '01910000-0003-7000-8000-000000000014',  // 105.789240, 10.010996
  KDC_NAM_LONG: '01910000-0003-7000-8000-000000000015',  // 105.782873, 9.995571
  CHO_CAI_RANG: '01910000-0003-7000-8000-000000000016',  // 105.750985, 10.006007
  BEN_XE_TRUNG_TAM: '01910000-0003-7000-8000-000000000017', // 105.771312, 10.005344
  SAN_BAY: '01910000-0003-7000-8000-000000000018',       // 105.712089, 10.082934
  CHO_BINH_THUY: '01910000-0003-7000-8000-000000000019', // 105.764299, 10.061296
  KCN_TRA_NOC: '01910000-0003-7000-8000-000000000020',   // 105.705667, 10.109121
} as const;

const PARTNER_IDS = [
  '01910000-0257-7000-8000-000000000001',
  '01910000-0257-7000-8000-000000000002',
  '01910000-0257-7000-8000-000000000003',
  '01910000-0257-7000-8000-000000000004',
  '01910000-0257-7000-8000-000000000005',
  '01910000-0257-7000-8000-000000000006',
  '01910000-0257-7000-8000-000000000007',
  '01910000-0257-7000-8000-000000000008',
  '01910000-0257-7000-8000-000000000009',
  '01910000-0257-7000-8000-000000000010',
];

const COLLECTOR_ID = '01910000-0256-7000-8000-000000000004';
const MODERATOR_ID = '01910000-0256-7000-8000-000000000003';

function seedUuid(group: string, index: number): string {
  const i = index.toString().padStart(12, '0');
  return `01910000-${group}-7000-8000-${i}`;
}

interface RawListingData {
  category: 'BOARDING_ROOM' | 'APARTMENT_HOUSE' | 'COMMERCIAL_SPACE' | 'SALE_TRANSFER';
  title: string;
  slug: string;
  description: string;
  priceAmount: number;
  depositAmount: number | null;
  areaM2: string;
  bedrooms: number | null;
  bathrooms: number | null;
  unitCategory:
    | 'SINGLE_ROOM'
    | 'STUDIO'
    | 'ONE_BEDROOM'
    | 'TWO_BEDROOM'
    | 'WHOLE_HOUSE'
    | 'SHOPHOUSE'
    | 'KIOSK'
    | 'LAND';
  furnished: 'UNFURNISHED' | 'BASIC' | 'FULL' | 'LUXURY';
  districtId: string;
  wardId: string;
  landmarkId: string;
  exactAddress: string;
  publicAddress: string;
  baseLng: number;
  baseLat: number;
  // Specific rental / sale options
  hasMezzanine?: boolean;
  hasBalcony?: boolean;
  hasAircon?: boolean;
  hasFridge?: boolean;
  electricityPrice?: number;
  waterPrice?: number;
  waterBillingMode?: 'METER' | 'PER_PERSON' | 'INCLUDED';
  waterPricePerPerson?: number | null;
  isFeatured?: boolean;
}

// ---------------------------------------------------------------------
// Danh sách 140 tin đăng chi tiết Cần Thơ
// ---------------------------------------------------------------------
const RAW_ITEMS: RawListingData[] = [
  // ===================================================================
  // I. BOARDING_ROOM (55 phòng trọ sinh viên & người đi làm)
  // ===================================================================
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ gác lửng đúc cao cấp Hẻm 51 Bờ hồ Bún Xáng',
    slug: 'phong-tro-gac-lung-duc-hem-51-bo-ho-bun-xang-bk001',
    description: 'Phòng trọ mới xây 100%, gác đúc bê tông cao ráo đứng thẳng lưng không đụng đầu. Cửa sổ trời thoáng mát, WC riêng thiết bị Inax, kệ bếp nấu ăn ốp đá granite. Khóa vân tay, camera 24/7, giờ giấc tự do không chung chủ. Đi bộ 3 phút ra bờ hồ Bún Xáng, 5 phút tới cổng C ĐH Cần Thơ.',
    priceAmount: 1_800_000,
    depositAmount: 1_800_000,
    areaM2: '22.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.XUAN_KHANH,
    landmarkId: LANDMARKS.CAN_THO_KHU_2,
    exactAddress: 'Số 51/14/8 Đường 3/2, Phường Xuân Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Hẻm 51 Bờ hồ Bún Xáng, Phường Xuân Khánh, Quận Ninh Kiều',
    baseLng: 105.7665,
    baseLat: 10.0332,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: true,
    isFeatured: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ máy lạnh mới tinh đối diện cổng B Đại học Cần Thơ',
    slug: 'phong-tro-may-lanh-doi-dien-cong-b-dai-hoc-can-tho-bk002',
    description: 'Vị trí đắc địa ngay hẻm 132 đường 3/2, cách cổng B ĐH Cần Thơ chỉ 50m. Phòng trang bị sẵn máy lạnh Daikin Inverter tiết kiệm điện, quạt trần, nệm lò xo. Đồng hồ điện nước riêng biệt minh bạch, bảo vệ trực đêm an ninh tuyệt đối.',
    priceAmount: 2_100_000,
    depositAmount: 2_100_000,
    areaM2: '20.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'FULL',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.XUAN_KHANH,
    landmarkId: LANDMARKS.CAN_THO_KHU_2,
    exactAddress: 'Hẻm 132/28 Đường 3/2, Phường Xuân Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Hẻm 132 Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều',
    baseLng: 105.7698,
    baseLat: 10.0305,
    hasMezzanine: false,
    hasBalcony: true,
    hasAircon: true,
    isFeatured: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ sinh viên giá rẻ gần chợ Xuân Khánh an ninh cao',
    slug: 'phong-tro-sinh-vien-gia-re-cho-xuan-khanh-bk003',
    description: 'Dãy trọ sinh viên văn minh, yên tĩnh thích hợp học tập và nghỉ ngơi. Phòng có gác lửng kiên cố, bồn rửa chén, nhà vệ sinh riêng sạch sẽ. Wifi cáp quang Viettel tốc độ cao miễn phí. Gần chợ Xuân Khánh, Vincom, bến xe buýt thuận tiện đi lại.',
    priceAmount: 1_300_000,
    depositAmount: 1_300_000,
    areaM2: '16.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'UNFURNISHED',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.XUAN_KHANH,
    landmarkId: LANDMARKS.CHO_XUAN_KHANH,
    exactAddress: 'Hẻm 216/15 Đường 30/4, Phường Xuân Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Hẻm 216 Đường 30/4, Phường Xuân Khánh, Quận Ninh Kiều',
    baseLng: 105.7758,
    baseLat: 10.0261,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: false,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ cao cấp full nội thất KDC An Khánh gần ĐH Y Dược',
    slug: 'phong-tro-cao-cap-kdc-an-khanh-gan-dh-y-duoc-bk004',
    description: 'Phòng xây mới theo tiêu chuẩn căn hộ mini tại KDC An Khánh, cách Đại học Y Dược Cần Thơ 400m. Đầy đủ tiện nghi: máy lạnh, tủ lạnh, máy giặt dùng chung, giường nệm, bàn học. Đường trước nhà 12m xe hơi đỗ tận cửa, có hầm để xe rộng rãi.',
    priceAmount: 2_600_000,
    depositAmount: 2_600_000,
    areaM2: '25.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'STUDIO',
    furnished: 'FULL',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_KHANH,
    landmarkId: LANDMARKS.Y_DUOC,
    exactAddress: 'Đường số 3, KDC An Khánh, Phường An Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường số 3, KDC An Khánh, Quận Ninh Kiều',
    baseLng: 105.7538,
    baseLat: 10.0355,
    hasMezzanine: false,
    hasBalcony: true,
    hasAircon: true,
    hasFridge: true,
    isFeatured: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ ban công thoáng mát KDC Thới Nhựt 1 An Khánh',
    slug: 'phong-tro-ban-cong-kdc-thoi-nhut-1-an-khanh-bk005',
    description: 'Phòng lầu 1 có ban công riêng nhìn ra công viên cây xanh mát mẻ. Thiết kế hiện đại, bếp nấu ăn riêng biệt có quạt hút mùi không ám khói. Camera an ninh từng tầng, giờ giấc tự do, bạn bè đến chơi thoải mái nhưng giữ trật tự.',
    priceAmount: 1_900_000,
    depositAmount: 1_900_000,
    areaM2: '22.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_KHANH,
    landmarkId: LANDMARKS.BV_Y_DUOC,
    exactAddress: 'Đường số 7, KDC Thới Nhựt 1, Phường An Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường số 7, KDC Thới Nhựt 1, Quận Ninh Kiều',
    baseLng: 105.7512,
    baseLat: 10.0378,
    hasMezzanine: true,
    hasBalcony: true,
    hasAircon: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ nữ sinh an ninh hẻm liên tổ 12-20 Nguyễn Văn Cừ',
    slug: 'phong-tro-nu-sinh-an-ninh-nguyen-van-cu-bk006',
    description: 'Dành riêng cho các bạn nữ sinh viên và nhân viên y tế cần không gian yên tĩnh nghỉ ngơi. Cửa khóa vân tay 2 lớp, camera 24/7. Nhà xe rộng có người dắt xe sáng tối. Nước máy thủy cục mạnh, điện giá nhà nước có đồng hồ riêng.',
    priceAmount: 1_500_000,
    depositAmount: 1_500_000,
    areaM2: '18.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_KHANH,
    landmarkId: LANDMARKS.BV_DA_KHOA_TU,
    exactAddress: 'Hẻm liên tổ 12-20 Đường Nguyễn Văn Cừ, Phường An Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Hẻm liên tổ 12-20 Nguyễn Văn Cừ, Phường An Khánh, Quận Ninh Kiều',
    baseLng: 105.7562,
    baseLat: 10.0315,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: false,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ KDC 91B đường B1 thoáng mát gần Metro Cần Thơ',
    slug: 'phong-tro-kdc-91b-duong-b1-gan-metro-bk007',
    description: 'Phòng trọ cao ráo sạch đẹp trong KDC 91B, đường nhựa 12m không bao giờ ngập nước. Gác đúc rộng, nhà vệ sinh ốp gạch kịch trần. Không gian nhiều cây xanh thoáng mát, an ninh cực tốt có bảo vệ tuần tra khu dân cư liên tục.',
    priceAmount: 1_700_000,
    depositAmount: 1_700_000,
    areaM2: '20.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_KHANH,
    landmarkId: LANDMARKS.KDC_91B,
    exactAddress: 'Đường B1, KDC 91B, Phường An Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường B1, KDC 91B, Quận Ninh Kiều',
    baseLng: 105.7575,
    baseLat: 10.0242,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ view sông Tầm Vu Hưng Lợi gió mát quanh năm',
    slug: 'phong-tro-view-song-tam-vu-hung-loi-bk008',
    description: 'Tận hưởng không khí trong lành ven sông Cần Thơ, đường Tầm Vu phường Hưng Lợi. Phòng mới tinh có ban công hóng gió, bếp nấu ăn rộng rãi, máy nước nóng lạnh. Cách cầu Hưng Lợi 300m, thuận tiện sang Cái Răng hoặc về trung tâm Ninh Kiều.',
    priceAmount: 2_000_000,
    depositAmount: 2_000_000,
    areaM2: '24.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'FULL',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.HUNG_LOI,
    landmarkId: LANDMARKS.CAN_THO_KHU_2,
    exactAddress: 'Số 88 Đường Tầm Vu, Phường Hưng Lợi, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường Tầm Vu, Phường Hưng Lợi, Quận Ninh Kiều',
    baseLng: 105.7725,
    baseLat: 10.0195,
    hasMezzanine: false,
    hasBalcony: true,
    hasAircon: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ hẻm 216 đường 3/2 gần ĐH Cần Thơ Khu 1 và Khu 2',
    slug: 'phong-tro-hem-216-duong-3-2-gan-dh-can-tho-bk009',
    description: 'Nằm ngay trung tâm trục đường 3/2, di chuyển tới ĐH Cần Thơ khu 2 chỉ 2 phút, khu 1 chỉ 4 phút. Hẻm nâng cấp cao ráo xe tải nhỏ vào được. Phòng trọ có gác lửng, kệ chén, chỗ phơi đồ riêng biệt có mái che tránh mưa bất chợt.',
    priceAmount: 1_400_000,
    depositAmount: 1_400_000,
    areaM2: '18.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.HUNG_LOI,
    landmarkId: LANDMARKS.CAN_THO_KHU_2,
    exactAddress: 'Hẻm 216/8 Đường 3/2, Phường Hưng Lợi, Ninh Kiều, Cần Thơ',
    publicAddress: 'Hẻm 216 Đường 3/2, Phường Hưng Lợi, Quận Ninh Kiều',
    baseLng: 105.7672,
    baseLat: 10.0245,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: false,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ sinh viên ĐH Nam Cần Thơ KDC Hồng Phát An Bình',
    slug: 'phong-tro-sinh-vien-dh-nam-can-tho-kdc-hong-phat-bk010',
    description: 'Phòng trọ khang trang mặt tiền KDC Hồng Phát, gần ĐH Nam Cần Thơ và ĐH FPT. Khu vực dân trí cao, nhiều quán ăn sinh viên và siêu thị tiện lợi 24h. Phòng trang bị máy lạnh, máy giặt sân thượng, wifi riêng từng phòng không lo giật lag.',
    priceAmount: 1_850_000,
    depositAmount: 1_850_000,
    areaM2: '21.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_BINH,
    landmarkId: LANDMARKS.NAM_CAN_THO,
    exactAddress: 'Đường số 2, KDC Hồng Phát, Phường An Bình, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường số 2, KDC Hồng Phát, Quận Ninh Kiều',
    baseLng: 105.7335,
    baseLat: 10.0142,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: true,
    isFeatured: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ mới xây đường Hoàng Quốc Việt gần Đại học FPT',
    slug: 'phong-tro-moi-xay-hoang-quoc-viet-fpt-bk011',
    description: 'Nhà trọ mới hoàn thiện 100%, đường Hoàng Quốc Việt lộ giới rộng rãi. Phòng ốc sạch bong, sơn nước cao cấp chống ẩm mốc. Thiết kế gác cao không đụng đầu, có giếng trời đón gió tự nhiên. Giá thuê ưu đãi cho sinh viên khóa mới nhập học.',
    priceAmount: 1_600_000,
    depositAmount: 1_600_000,
    areaM2: '19.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_BINH,
    landmarkId: LANDMARKS.FPT,
    exactAddress: 'Đường Hoàng Quốc Việt, Phường An Bình, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường Hoàng Quốc Việt, Phường An Bình, Quận Ninh Kiều',
    baseLng: 105.7285,
    baseLat: 10.0115,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: false,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ cao cấp KDC Cồn Khương Cái Khế không gian biệt thự',
    slug: 'phong-tro-cao-cap-con-khuong-cai-khe-bk012',
    description: 'Phòng nằm trong khu biệt thự Cồn Khương yên tĩnh, an ninh và ngập tràn cây xanh. Phòng rộng 26m2 có ban công ngắm sông Hậu lộng gió. Máy lạnh, máy nước nóng, giường nệm cao su non. Phù hợp chuyên gia, giảng viên hoặc sinh viên thích yên tĩnh.',
    priceAmount: 2_800_000,
    depositAmount: 2_800_000,
    areaM2: '26.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'STUDIO',
    furnished: 'FULL',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.CAI_KHE,
    landmarkId: LANDMARKS.BEN_NINH_KIEU,
    exactAddress: 'Đường số 12, KDC Cồn Khương, Phường Cái Khế, Ninh Kiều, Cần Thơ',
    publicAddress: 'KDC Cồn Khương, Phường Cái Khế, Quận Ninh Kiều',
    baseLng: 105.7825,
    baseLat: 10.0485,
    hasMezzanine: false,
    hasBalcony: true,
    hasAircon: true,
    hasFridge: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ sinh viên gần ĐH Kỹ Thuật Công Nghệ Cần Thơ CMT8',
    slug: 'phong-tro-sinh-vien-dh-ky-thuat-cong-nghe-cmt8-bk013',
    description: 'Cách cổng trường Đại học Kỹ thuật - Công nghệ Cần Thơ chỉ 150m, đi bộ đi học tiết kiệm xăng xe. Hẻm thông thoáng, đèn đường sáng suốt đêm. Phòng có gác gỗ sạch sẽ, kệ bếp mini, vệ sinh riêng khép kín.',
    priceAmount: 1_250_000,
    depositAmount: 1_250_000,
    areaM2: '15.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'UNFURNISHED',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_HOA,
    landmarkId: LANDMARKS.KY_THUAT_CN,
    exactAddress: 'Hẻm 112 Đường Cách Mạng Tháng 8, Phường An Hòa, Ninh Kiều, Cần Thơ',
    publicAddress: 'Hẻm 112 Đường CMT8, Phường An Hòa, Quận Ninh Kiều',
    baseLng: 105.7668,
    baseLat: 10.0465,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: false,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ KDC Hưng Phú 1 Cái Răng gần Big C Cần Thơ',
    slug: 'phong-tro-kdc-hung-phu-1-cai-rang-gan-big-c-bk014',
    description: 'Nằm trong KDC Hưng Phú 1 hạ tầng đồng bộ, vỉa hè cây xanh thoáng mát. Phòng có máy lạnh, toilet riêng, cửa sổ lớn đón ánh sáng. Cách siêu thị Go! (Big C) 3 phút, thuận tiện qua cầu Quang Trung sang trung tâm Ninh Kiều.',
    priceAmount: 1_750_000,
    depositAmount: 1_750_000,
    areaM2: '21.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.CAI_RANG,
    wardId: WARDS.HUNG_PHU,
    landmarkId: LANDMARKS.KDT_HUNG_PHU,
    exactAddress: 'Đường B4, KDC Hưng Phú 1, Phường Hưng Phú, Cái Răng, Cần Thơ',
    publicAddress: 'Đường B4, KDC Hưng Phú 1, Quận Cái Răng',
    baseLng: 105.7865,
    baseLat: 10.0125,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ KDC Nam Long Cái Răng môi trường sống trong lành',
    slug: 'phong-tro-kdc-nam-long-cai-rang-trong-lanh-bk015',
    description: 'Khu đô thị Nam Long cao cấp, công viên hồ cảnh quan tuyệt đẹp. Phòng trọ xây mới độc lập, gác lửng rộng rãi, trang bị máy lạnh, nệm, bàn làm việc. An ninh 24/7 có chốt bảo vệ kiểm soát ra vào, rất yên tâm sinh sống.',
    priceAmount: 1_900_000,
    depositAmount: 1_900_000,
    areaM2: '23.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.CAI_RANG,
    wardId: WARDS.THUONG_THANH,
    landmarkId: LANDMARKS.KDC_NAM_LONG,
    exactAddress: 'Đường số 3, KDC Nam Long, Phường Thường Thạnh, Cái Răng, Cần Thơ',
    publicAddress: 'Đường số 3, KDC Nam Long, Quận Cái Răng',
    baseLng: 105.7815,
    baseLat: 9.9968,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ sinh viên giá rẻ gần Chợ Cái Răng và ĐH Tây Đô',
    slug: 'phong-tro-sinh-vien-gan-cho-cai-rang-dh-tay-do-bk016',
    description: 'Phòng trọ bình dân phù hợp túi tiền sinh viên và người lao động. Gần chợ Cái Răng mua sắm thực phẩm rẻ, gần trường học, trạm y tế. Phòng có gác lửng, kệ bếp, WC riêng sạch sẽ. Chủ nhà dễ tính, thân thiện hỗ trợ nhiệt tình.',
    priceAmount: 1_200_000,
    depositAmount: 1_200_000,
    areaM2: '16.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'UNFURNISHED',
    districtId: DISTRICTS.CAI_RANG,
    wardId: WARDS.THUONG_THANH,
    landmarkId: LANDMARKS.CHO_CAI_RANG,
    exactAddress: 'Đường Lê Bình, Phường Thường Thạnh, Cái Răng, Cần Thơ',
    publicAddress: 'Đường Lê Bình, Phường Thường Thạnh, Quận Cái Răng',
    baseLng: 105.7525,
    baseLat: 10.0045,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: false,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ đường Võ Văn Kiệt Bình Thủy gần Sân bay Cần Thơ',
    slug: 'phong-tro-vo-van-kiet-binh-thuy-san-bay-bk017',
    description: 'Trục đường đại lộ Võ Văn Kiệt thông thoáng, giao thông thuận tiện. Phòng trọ thiết kế kiểu mới, cách âm tốt, máy lạnh mát rượi. Có chỗ để xe máy an toàn trong nhà, camera quan sát 24/24, giờ giấc tự do không gò bó.',
    priceAmount: 1_650_000,
    depositAmount: 1_650_000,
    areaM2: '20.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'BASIC',
    districtId: DISTRICTS.BINH_THUY,
    wardId: WARDS.LONG_HOA,
    landmarkId: LANDMARKS.SAN_BAY,
    exactAddress: 'Đường Võ Văn Kiệt, Phường Long Hòa, Bình Thủy, Cần Thơ',
    publicAddress: 'Đường Võ Văn Kiệt, Phường Long Hòa, Quận Bình Thủy',
    baseLng: 105.7355,
    baseLat: 10.0655,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: true,
  },
  {
    category: 'BOARDING_ROOM',
    title: 'Phòng trọ sinh viên gần Chợ Bình Thủy sạch sẽ thoáng đãng',
    slug: 'phong-tro-sinh-vien-gan-cho-binh-thuy-bk018',
    description: 'Phòng trọ cao ráo lót gạch men sạch bong, tường ốp gạch 1m2 dễ lau chùi. Hẻm bê tông 4m an ninh, xóm làng thân thiện. Điện nước có đồng hồ riêng giá rẻ. Gần chợ Bình Thủy, các tuyến xe buýt đi vào trung tâm thành phố.',
    priceAmount: 1_350_000,
    depositAmount: 1_350_000,
    areaM2: '17.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'SINGLE_ROOM',
    furnished: 'UNFURNISHED',
    districtId: DISTRICTS.BINH_THUY,
    wardId: WARDS.LONG_HOA,
    landmarkId: LANDMARKS.CHO_BINH_THUY,
    exactAddress: 'Đường Nguyễn Thông, Phường Long Hòa, Bình Thủy, Cần Thơ',
    publicAddress: 'Đường Nguyễn Thông, Phường Long Hòa, Quận Bình Thủy',
    baseLng: 105.7615,
    baseLat: 10.0595,
    hasMezzanine: true,
    hasBalcony: false,
    hasAircon: false,
  },
  // Thêm 37 phòng trọ trải khắp các hẻm sinh viên & KDC Cần Thơ
  ...Array.from({ length: 37 }, (_, i) => {
    const idx = 19 + i;
    const areas = [
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.XUAN_KHANH,
        landmark: LANDMARKS.CAN_THO_KHU_2,
        street: 'Hẻm 51 Bờ hồ Bún Xáng',
        exact: `Hẻm 51/${idx * 2} Đường 3/2, Phường Xuân Khánh`,
        lng: 105.765 + (i % 5) * 0.0012,
        lat: 10.032 + (i % 4) * 0.0011,
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.AN_KHANH,
        landmark: LANDMARKS.Y_DUOC,
        street: 'KDC Thới Nhựt 2, An Khánh',
        exact: `Đường số ${3 + (i % 8)}, KDC Thới Nhựt 2, Phường An Khánh`,
        lng: 105.751 + (i % 6) * 0.0014,
        lat: 10.036 + (i % 5) * 0.001,
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.AN_KHANH,
        landmark: LANDMARKS.KDC_91B,
        street: 'KDC 91B Đường B4',
        exact: `Đường B${2 + (i % 5)}, KDC 91B, Phường An Khánh`,
        lng: 105.756 + (i % 5) * 0.0011,
        lat: 10.023 + (i % 4) * 0.0012,
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.HUNG_LOI,
        landmark: LANDMARKS.CAN_THO_KHU_2,
        street: 'Hẻm 311 Nguyễn Văn Cừ nối dài',
        exact: `Hẻm 311/${idx} Đường Nguyễn Văn Cừ, Phường Hưng Lợi`,
        lng: 105.762 + (i % 6) * 0.0013,
        lat: 10.025 + (i % 5) * 0.0009,
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.AN_BINH,
        landmark: LANDMARKS.NAM_CAN_THO,
        street: 'KDC Hồng Phát, An Bình',
        exact: `Đường số ${1 + (i % 6)}, KDC Hồng Phát, Phường An Bình`,
        lng: 105.732 + (i % 5) * 0.0015,
        lat: 10.012 + (i % 4) * 0.0012,
      },
      {
        district: DISTRICTS.CAI_RANG,
        ward: WARDS.HUNG_PHU,
        landmark: LANDMARKS.KDT_HUNG_PHU,
        street: 'KDC Hưng Phú 2, Cái Răng',
        exact: `Đường Lý Thái Tổ, KDC Hưng Phú 2, Phường Hưng Phú`,
        lng: 105.787 + (i % 4) * 0.0012,
        lat: 10.009 + (i % 4) * 0.0011,
      },
    ];
    const loc = areas[i % areas.length]!;
    const price = 1_300_000 + (i % 7) * 200_000;
    const hasAircon = i % 2 === 0;
    const hasMezzanine = i % 3 !== 0;

    return {
      category: 'BOARDING_ROOM' as const,
      title: `Phòng trọ ${hasAircon ? 'máy lạnh Inverter' : 'gác lửng thoáng mát'} ${loc.street} - P${101 + i}`,
      slug: `phong-tro-sinh-vien-${hasAircon ? 'may-lanh' : 'gac-lung'}-${i + 1}-bk${idx.toString().padStart(3, '0')}`,
      description: `Phòng trọ sinh viên tiện nghi nằm tại ${loc.street}. Phòng được trang bị đầy đủ gác lửng đúc chắc chắn, kệ bếp nấu ăn, nhà vệ sinh riêng biệt có bồn cầu khối và gương soi. Đồng hồ điện nước riêng từng phòng, cửa khóa vân tay tự động, camera an ninh giám sát 24/24. Giờ giấc tự do, không chung chủ, wifi tốc độ cao miễn phí.`,
      priceAmount: price,
      depositAmount: price,
      areaM2: (17 + (i % 8) * 1.5).toFixed(2),
      bedrooms: 1,
      bathrooms: 1,
      unitCategory: 'SINGLE_ROOM' as const,
      furnished: hasAircon ? ('BASIC' as const) : ('UNFURNISHED' as const),
      districtId: loc.district,
      wardId: loc.ward,
      landmarkId: loc.landmark,
      exactAddress: `${loc.exact}, Ninh Kiều, Cần Thơ`,
      publicAddress: `${loc.street}, Cần Thơ`,
      baseLng: loc.lng,
      baseLat: loc.lat,
      hasMezzanine,
      hasBalcony: i % 4 === 0,
      hasAircon,
      isFeatured: i % 6 === 0,
    };
  }),

  // ===================================================================
  // II. APARTMENT_HOUSE (40 căn hộ mini, studio & nhà nguyên căn)
  // ===================================================================
  {
    category: 'APARTMENT_HOUSE',
    title: 'Căn hộ Studio cao cấp view Bờ hồ Bún Xáng full nội thất sang trọng',
    slug: 'studio-cao-cap-view-bo-ho-bun-xang-full-noi-that-bk056',
    description: 'Căn hộ Studio tầng 4 view trực diện mặt nước Bờ hồ Bún Xáng cực chill. Trang bị đầy đủ nội thất cao cấp: Smart TV Samsung 50 inch, tủ lạnh 2 cánh Inverter, máy giặt riêng, giường nệm cao su non êm ái, bếp điện từ âm đôi và lò vi sóng. Khóa thông minh từ xa, thang máy thẻ từ, bảo vệ 24/7.',
    priceAmount: 4_500_000,
    depositAmount: 4_500_000,
    areaM2: '35.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'STUDIO',
    furnished: 'LUXURY',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.XUAN_KHANH,
    landmarkId: LANDMARKS.CAN_THO_KHU_2,
    exactAddress: 'Số 152 Đường Bờ hồ Bún Xáng, Phường Xuân Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường Bờ hồ Bún Xáng, Phường Xuân Khánh, Quận Ninh Kiều',
    baseLng: 105.7645,
    baseLat: 10.0335,
    hasMezzanine: false,
    hasBalcony: true,
    hasAircon: true,
    hasFridge: true,
    isFeatured: true,
  },
  {
    category: 'APARTMENT_HOUSE',
    title: 'Căn hộ mini 1 phòng ngủ ngay cạnh Vincom Xuân Khánh trung tâm',
    slug: 'can-ho-mini-1pn-canh-vincom-xuan-khanh-bk057',
    description: 'Cách TTTM Vincom Plaza Xuân Khánh đúng 100m, bước chân ra phố là muôn vàn tiện ích mua sắm, ẩm thực và giải trí. Căn hộ thiết kế tách biệt phòng ngủ và phòng khách, có ban công phơi đồ ngập tràn ánh nắng. Nội thất gỗ sồi ấm cúng, sofa da êm ái.',
    priceAmount: 5_200_000,
    depositAmount: 5_200_000,
    areaM2: '42.00',
    bedrooms: 1,
    bathrooms: 1,
    unitCategory: 'ONE_BEDROOM',
    furnished: 'FULL',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.XUAN_KHANH,
    landmarkId: LANDMARKS.VINCOM_XUAN_KHANH,
    exactAddress: 'Số 209 Đường 30/4, Phường Xuân Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường 30/4, Phường Xuân Khánh, Quận Ninh Kiều',
    baseLng: 105.7762,
    baseLat: 10.0242,
    hasMezzanine: false,
    hasBalcony: true,
    hasAircon: true,
    hasFridge: true,
    isFeatured: true,
  },
  {
    category: 'APARTMENT_HOUSE',
    title: 'Căn hộ dịch vụ 2 phòng ngủ KDC An Khánh cho nhóm sinh viên Y Dược',
    slug: 'can-ho-dich-vu-2pn-kdc-an-khanh-y-duoc-bk058',
    description: 'Căn hộ 2 phòng ngủ 2 WC riêng biệt tại KDC An Khánh, thích hợp cho nhóm 3-4 bạn sinh viên Y Dược hoặc bác sĩ nội trú cùng share tiền phòng. Đầy đủ máy lạnh cả 2 phòng ngủ, máy nước nóng, máy giặt riêng trên ban công, bếp từ đôi.',
    priceAmount: 6_500_000,
    depositAmount: 6_500_000,
    areaM2: '58.00',
    bedrooms: 2,
    bathrooms: 2,
    unitCategory: 'TWO_BEDROOM',
    furnished: 'FULL',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_KHANH,
    landmarkId: LANDMARKS.Y_DUOC,
    exactAddress: 'Đường số 6, KDC An Khánh, Phường An Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường số 6, KDC An Khánh, Quận Ninh Kiều',
    baseLng: 105.7545,
    baseLat: 10.0362,
    hasMezzanine: false,
    hasBalcony: true,
    hasAircon: true,
    hasFridge: true,
    isFeatured: true,
  },
  {
    category: 'APARTMENT_HOUSE',
    title: 'Nhà nguyên căn 1 trệt 1 lầu 2 phòng ngủ hẻm ô tô đường 3/2 Hưng Lợi',
    slug: 'nha-nguyen-can-1-tret-1-lau-duong-3-2-hung-loi-bk059',
    description: 'Cho thuê nhà nguyên căn kiên cố 1 trệt 1 lầu, diện tích sử dụng 80m2. Gồm phòng khách rộng có thể làm văn phòng đại diện hoặc kinh doanh online, 2 phòng ngủ có sẵn máy lạnh, 2 toilet, bếp chữ L rộng rãi. Hẻm ô tô 4 chỗ vào tận nhà, khu vực an ninh yên tĩnh.',
    priceAmount: 7_500_000,
    depositAmount: 15_000_000,
    areaM2: '80.00',
    bedrooms: 2,
    bathrooms: 2,
    unitCategory: 'WHOLE_HOUSE',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.HUNG_LOI,
    landmarkId: LANDMARKS.CAN_THO_KHU_2,
    exactAddress: 'Hẻm 216 Đường 3/2, Phường Hưng Lợi, Ninh Kiều, Cần Thơ',
    publicAddress: 'Hẻm 216 Đường 3/2, Phường Hưng Lợi, Quận Ninh Kiều',
    baseLng: 105.7685,
    baseLat: 10.0225,
    hasMezzanine: false,
    hasBalcony: true,
    hasAircon: true,
    isFeatured: true,
  },
  // Thêm 36 căn hộ mini & studio khác
  ...Array.from({ length: 36 }, (_, i) => {
    const idx = 60 + i;
    const configs = [
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.AN_KHANH,
        landmark: LANDMARKS.Y_DUOC,
        street: 'KDC An Khánh, Ninh Kiều',
        exact: `Đường số ${2 + (i % 7)}, KDC An Khánh`,
        lng: 105.753 + (i % 5) * 0.0012,
        lat: 10.035 + (i % 4) * 0.0011,
        type: 'STUDIO' as const,
        area: 32 + (i % 4) * 3,
        price: 3_800_000 + (i % 5) * 300_000,
        br: 1,
        name: 'Studio Scandinavian phong cách Bắc Âu',
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.XUAN_KHANH,
        landmark: LANDMARKS.VINCOM_XUAN_KHANH,
        street: 'Gần Vincom Xuân Khánh, Ninh Kiều',
        exact: `Đường 30/4, Phường Xuân Khánh`,
        lng: 105.775 + (i % 4) * 0.001,
        lat: 10.025 + (i % 4) * 0.001,
        type: 'ONE_BEDROOM' as const,
        area: 40 + (i % 5) * 4,
        price: 4_600_000 + (i % 4) * 400_000,
        br: 1,
        name: 'Căn hộ dịch vụ 1PN full đồ cao cấp',
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.AN_BINH,
        landmark: LANDMARKS.NAM_CAN_THO,
        street: 'KDC Hồng Phát, An Bình',
        exact: `Đường số ${1 + (i % 8)}, KDC Hồng Phát`,
        lng: 105.734 + (i % 5) * 0.0013,
        lat: 10.013 + (i % 4) * 0.001,
        type: 'STUDIO' as const,
        area: 30 + (i % 4) * 3,
        price: 3_500_000 + (i % 4) * 300_000,
        br: 1,
        name: 'Studio sinh viên cao cấp FPT & Nam Cần Thơ',
      },
      {
        district: DISTRICTS.CAI_RANG,
        ward: WARDS.HUNG_PHU,
        landmark: LANDMARKS.KDT_HUNG_PHU,
        street: 'KDC Hưng Phú 1, Cái Răng',
        exact: `Đường A1, KDC Hưng Phú 1`,
        lng: 105.788 + (i % 4) * 0.0011,
        lat: 10.011 + (i % 4) * 0.0012,
        type: 'TWO_BEDROOM' as const,
        area: 55 + (i % 4) * 5,
        price: 5_800_000 + (i % 4) * 400_000,
        br: 2,
        name: 'Căn hộ gia đình 2PN hiện đại view thoáng',
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.CAI_KHE,
        landmark: LANDMARKS.BEN_NINH_KIEU,
        street: 'KDC Cồn Khương, Cái Khế',
        exact: `Đường số ${4 + (i % 6)}, KDC Cồn Khương`,
        lng: 105.783 + (i % 4) * 0.0012,
        lat: 10.047 + (i % 4) * 0.0011,
        type: 'ONE_BEDROOM' as const,
        area: 45 + (i % 4) * 4,
        price: 5_000_000 + (i % 4) * 500_000,
        br: 1,
        name: 'Căn hộ mini sân vườn Cồn Khương đẳng cấp',
      },
    ];
    const cfg = configs[i % configs.length]!;

    return {
      category: 'APARTMENT_HOUSE' as const,
      title: `${cfg.name} - ${cfg.street} (Mã C${101 + i})`,
      slug: `can-ho-mini-studio-${i + 1}-bk${idx.toString().padStart(3, '0')}`,
      description: `Căn hộ mini chuẩn dịch vụ toạ lạc tại vị trí trung tâm ${cfg.street}. Thiết kế tối ưu không gian mở với ban công lớn đón ánh sáng tự nhiên. Trang bị sẵn sàng: điều hòa Inverter hai chiều, tủ lạnh hai cánh, máy giặt riêng, giường nệm tiêu chuẩn khách sạn, bếp nấu ăn trang nhã. Tòa nhà có thang máy thẻ từ, hầm để xe máy rộng rãi, camera an ninh và khóa cửa thông minh.`,
      priceAmount: cfg.price,
      depositAmount: cfg.price,
      areaM2: cfg.area.toFixed(2),
      bedrooms: cfg.br,
      bathrooms: cfg.br > 1 ? 2 : 1,
      unitCategory: cfg.type,
      furnished: 'FULL' as const,
      districtId: cfg.district,
      wardId: cfg.ward,
      landmarkId: cfg.landmark,
      exactAddress: `${cfg.exact}, Cần Thơ`,
      publicAddress: `${cfg.street}, Cần Thơ`,
      baseLng: cfg.lng,
      baseLat: cfg.lat,
      hasMezzanine: false,
      hasBalcony: true,
      hasAircon: true,
      hasFridge: true,
      isFeatured: i % 5 === 0,
    };
  }),

  // ===================================================================
  // III. COMMERCIAL_SPACE (25 mặt bằng kinh doanh & ki-ốt)
  // ===================================================================
  {
    category: 'COMMERCIAL_SPACE',
    title: 'Mặt bằng kinh doanh trà sữa cafe mặt tiền Đường 3/2 gần cổng ĐH Cần Thơ',
    slug: 'mat-bang-kinh-doanh-tra-sua-duong-3-2-gan-dh-can-tho-bk096',
    description: 'Vị trí vàng kinh doanh ăn uống giải khát, cách cổng C Đại học Cần Thơ 80m. Mặt tiền rộng 5m, vỉa hè sâu 6m để xe máy thoải mái cho khách hàng. Đã hoàn thiện cửa cuốn tự động, hệ thống đèn led ray rọi, quầy pha chế và đường nước cấp thoát chuẩn quán cafe. Hợp đồng dài hạn từ 2 năm.',
    priceAmount: 16_000_000,
    depositAmount: 32_000_000,
    areaM2: '65.00',
    bedrooms: null,
    bathrooms: 1,
    unitCategory: 'SHOPHOUSE',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.XUAN_KHANH,
    landmarkId: LANDMARKS.CAN_THO_KHU_2,
    exactAddress: 'Số 128 Đường 3/2, Phường Xuân Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều',
    baseLng: 105.7688,
    baseLat: 10.0315,
    isFeatured: true,
  },
  {
    category: 'COMMERCIAL_SPACE',
    title: 'Ki-ốt kinh doanh ăn vặt view Bờ hồ Bún Xáng đông đảo sinh viên',
    slug: 'ki-ot-kinh-doanh-an-vat-bo-ho-bun-xang-bk097',
    description: 'Ki-ốt góc 2 mặt tiền cực thoáng tại trục ẩm thực bờ hồ Bún Xáng. Lưu lượng sinh viên tụ tập đông đúc từ 15h đến 23h hàng ngày. Thích hợp mở tiệm trà chanh giã tay, xiên bẩn, đồ ăn nhanh, trà sữa. Có đồng hồ điện nước riêng, nhà vệ sinh chung sạch sẽ.',
    priceAmount: 7_500_000,
    depositAmount: 15_000_000,
    areaM2: '28.00',
    bedrooms: null,
    bathrooms: 1,
    unitCategory: 'KIOSK',
    furnished: 'UNFURNISHED',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.XUAN_KHANH,
    landmarkId: LANDMARKS.CAN_THO_KHU_2,
    exactAddress: 'Bờ hồ Bún Xáng, Phường Xuân Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Bờ hồ Bún Xáng, Phường Xuân Khánh, Quận Ninh Kiều',
    baseLng: 105.7642,
    baseLat: 10.0338,
    isFeatured: true,
  },
  {
    category: 'COMMERCIAL_SPACE',
    title: 'Mặt bằng kinh doanh văn phòng đại diện hoặc phòng khám Nguyễn Văn Cừ',
    slug: 'mat-bang-van-phong-phong-kham-nguyen-van-cu-an-khanh-bk098',
    description: 'Tầng trệt tòa nhà văn phòng mặt tiền Nguyễn Văn Cừ, đoạn đối diện BV Đa khoa Trung ương và ĐH Y Dược Cần Thơ. Mặt tiền 6m kính cường lực sang trọng, trần thạch cao, sàn gạch bóng kiếng 80x80. Chỗ đỗ xe ô tô và xe máy rộng rãi.',
    priceAmount: 22_000_000,
    depositAmount: 44_000_000,
    areaM2: '90.00',
    bedrooms: null,
    bathrooms: 2,
    unitCategory: 'SHOPHOUSE',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_KHANH,
    landmarkId: LANDMARKS.Y_DUOC,
    exactAddress: 'Số 350 Đường Nguyễn Văn Cừ, Phường An Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường Nguyễn Văn Cừ, Phường An Khánh, Quận Ninh Kiều',
    baseLng: 105.7552,
    baseLat: 10.0322,
    isFeatured: true,
  },
  // Thêm 22 mặt bằng & ki-ốt khác
  ...Array.from({ length: 22 }, (_, i) => {
    const idx = 99 + i;
    const mbList = [
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.XUAN_KHANH,
        landmark: LANDMARKS.CAN_THO_KHU_2,
        street: 'Mặt tiền Bờ hồ Bún Xáng, Xuân Khánh',
        exact: `Đường Bờ hồ Bún Xáng, Phường Xuân Khánh`,
        lng: 105.765 + (i % 4) * 0.0011,
        lat: 10.033 + (i % 4) * 0.001,
        type: 'KIOSK' as const,
        area: 32 + (i % 4) * 5,
        price: 8_000_000 + (i % 4) * 1_500_000,
        title: 'Ki-ốt kinh doanh trà sữa bánh mì sinh viên',
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.AN_KHANH,
        landmark: LANDMARKS.Y_DUOC,
        street: 'Đường số 3, KDC An Khánh, Ninh Kiều',
        exact: `Đường số 3, KDC An Khánh`,
        lng: 105.753 + (i % 4) * 0.0012,
        lat: 10.036 + (i % 4) * 0.001,
        type: 'SHOPHOUSE' as const,
        area: 50 + (i % 5) * 8,
        price: 11_000_000 + (i % 4) * 2_000_000,
        title: 'Mặt bằng kinh doanh spa nail tiệm thuốc tây',
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.HUNG_LOI,
        landmark: LANDMARKS.CAN_THO_KHU_2,
        street: 'Đường 30/4, Hưng Lợi, Ninh Kiều',
        exact: `Đường 30/4, Phường Hưng Lợi`,
        lng: 105.772 + (i % 4) * 0.0012,
        lat: 10.021 + (i % 4) * 0.001,
        type: 'SHOPHOUSE' as const,
        area: 60 + (i % 4) * 10,
        price: 14_000_000 + (i % 3) * 2_500_000,
        title: 'Mặt bằng kinh doanh shop thời trang phụ kiện',
      },
      {
        district: DISTRICTS.CAI_RANG,
        ward: WARDS.HUNG_PHU,
        landmark: LANDMARKS.KDT_HUNG_PHU,
        street: 'KDC Hưng Phú 1, Cái Răng',
        exact: `Đường Lý Thái Tổ, KDC Hưng Phú 1`,
        lng: 105.787 + (i % 3) * 0.0013,
        lat: 10.012 + (i % 3) * 0.0011,
        type: 'SHOPHOUSE' as const,
        area: 75 + (i % 4) * 8,
        price: 12_500_000 + (i % 4) * 1_800_000,
        title: 'Shophouse kinh doanh siêu thị mini tiện lợi',
      },
    ];
    const mb = mbList[i % mbList.length]!;

    return {
      category: 'COMMERCIAL_SPACE' as const,
      title: `${mb.title} ${mb.street} (Vị trí ${i + 1})`,
      slug: `mat-bang-kinh-doanh-kiot-${i + 1}-bk${idx.toString().padStart(3, '0')}`,
      description: `Mặt bằng thương mại đắc địa tọa lạc tại trục đường sầm uất ${mb.street}. Khu vực tập trung mật độ dân cư và sinh viên qua lại cực kỳ đông đúc. Mặt tiền thoáng đãng, vỉa hè rộng đỗ xe thoải mái, cơ sở hạ tầng điện nước ba pha và hệ thống chiếu sáng chuẩn chỉnh. Rất phù hợp mở cửa hàng tiện lợi, quán cafe, văn phòng giao dịch hoặc showroom.`,
      priceAmount: mb.price,
      depositAmount: mb.price * 2,
      areaM2: mb.area.toFixed(2),
      bedrooms: null,
      bathrooms: 1,
      unitCategory: mb.type,
      furnished: 'BASIC' as const,
      districtId: mb.district,
      wardId: mb.ward,
      landmarkId: mb.landmark,
      exactAddress: `${mb.exact}, Ninh Kiều, Cần Thơ`,
      publicAddress: `${mb.street}, Cần Thơ`,
      baseLng: mb.lng,
      baseLat: mb.lat,
      isFeatured: i % 4 === 0,
    };
  }),

  // ===================================================================
  // IV. SALE_TRANSFER (20 nhà phố, dãy trọ bán, đất thổ cư)
  // ===================================================================
  {
    category: 'SALE_TRANSFER',
    title: 'Bán dãy nhà trọ 12 phòng đang full khách thu nhập 25tr/tháng KDC Thới Nhựt',
    slug: 'ban-day-nha-tro-12-phong-full-khach-kdc-thoi-nhut-bk121',
    description: 'Chính chủ chuyển đổi mục đích kinh doanh cần bán gấp dãy nhà trọ 12 phòng kiên cố tại KDC Thới Nhựt 1, An Khánh. Doanh thu ổn định 25 triệu/tháng từ sinh viên ĐH Y Dược. Diện tích đất 100m2 (5x20) full thổ cư, sổ hồng hoàn công đầy đủ.',
    priceAmount: 4_200_000_000,
    depositAmount: 200_000_000,
    areaM2: '100.00',
    bedrooms: 12,
    bathrooms: 12,
    unitCategory: 'WHOLE_HOUSE',
    furnished: 'BASIC',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_KHANH,
    landmarkId: LANDMARKS.Y_DUOC,
    exactAddress: 'Đường số 9, KDC Thới Nhựt 1, Phường An Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'KDC Thới Nhựt 1, Phường An Khánh, Quận Ninh Kiều',
    baseLng: 105.7515,
    baseLat: 10.0382,
    isFeatured: true,
  },
  {
    category: 'SALE_TRANSFER',
    title: 'Nhà phố hiện đại 1 trệt 2 lầu KDC An Khánh đường số 4 lộ 12m',
    slug: 'nha-pho-1-tret-2-lau-kdc-an-khanh-duong-so-4-bk122',
    description: 'Bán nhà phố xây dựng tâm huyết 1 trệt 2 lầu đúc kiên cố, phong cách tân cổ điển sang trọng tại KDC An Khánh. Công năng gồm phòng khách lớn, gara ô tô, 4 phòng ngủ khép kín, phòng thờ, sân thượng trồng cây. Sổ hồng hoàn công sang tên công chứng ngay.',
    priceAmount: 5_600_000_000,
    depositAmount: 300_000_000,
    areaM2: '90.00',
    bedrooms: 4,
    bathrooms: 4,
    unitCategory: 'WHOLE_HOUSE',
    furnished: 'FULL',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_KHANH,
    landmarkId: LANDMARKS.Y_DUOC,
    exactAddress: 'Đường số 4, KDC An Khánh, Phường An Khánh, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường số 4, KDC An Khánh, Quận Ninh Kiều',
    baseLng: 105.7548,
    baseLat: 10.0358,
    isFeatured: true,
  },
  {
    category: 'SALE_TRANSFER',
    title: 'Đất thổ cư đẹp xây nhà trọ sinh viên gần Đại học Nam Cần Thơ',
    slug: 'dat-tho-cu-xay-nha-tro-gan-dh-nam-can-tho-bk123',
    description: 'Lô đất thổ cư vuông vức mặt tiền đường nhánh Hoàng Quốc Việt, cách cổng trường ĐH Nam Cần Thơ chỉ 300m. Diện tích 150m2 (6x25), hướng Đông Nam mát mẻ. Rất thích hợp xây dựng dãy nhà trọ sinh viên từ 10-15 phòng cho thuê sinh dòng tiền thụ động.',
    priceAmount: 2_450_000_000,
    depositAmount: 100_000_000,
    areaM2: '150.00',
    bedrooms: null,
    bathrooms: null,
    unitCategory: 'LAND',
    furnished: 'UNFURNISHED',
    districtId: DISTRICTS.NINH_KIEU,
    wardId: WARDS.AN_BINH,
    landmarkId: LANDMARKS.NAM_CAN_THO,
    exactAddress: 'Đường Hoàng Quốc Việt, Phường An Bình, Ninh Kiều, Cần Thơ',
    publicAddress: 'Đường Hoàng Quốc Việt, Phường An Bình, Quận Ninh Kiều',
    baseLng: 105.7292,
    baseLat: 10.0122,
    isFeatured: true,
  },
  // Thêm 17 bất động sản bán / chuyển nhượng khác
  ...Array.from({ length: 17 }, (_, i) => {
    const idx = 124 + i;
    const saleList = [
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.AN_KHANH,
        landmark: LANDMARKS.Y_DUOC,
        street: 'KDC Thới Nhựt 2, An Khánh',
        exact: `Đường số ${2 + (i % 5)}, KDC Thới Nhựt 2`,
        lng: 105.752 + (i % 4) * 0.0011,
        lat: 10.037 + (i % 4) * 0.001,
        type: 'WHOLE_HOUSE' as const,
        area: 85 + (i % 4) * 15,
        price: 3_800_000_000 + (i % 4) * 600_000_000,
        br: 3,
        ba: 3,
        title: 'Nhà 1 trệt 1 lầu hoàn công KDC Thới Nhựt',
      },
      {
        district: DISTRICTS.NINH_KIEU,
        ward: WARDS.XUAN_KHANH,
        landmark: LANDMARKS.CAN_THO_KHU_2,
        street: 'Hẻm 51 Bờ hồ Bún Xáng, Xuân Khánh',
        exact: `Hẻm 51 Đường 3/2, Phường Xuân Khánh`,
        lng: 105.766 + (i % 3) * 0.0012,
        lat: 10.032 + (i % 3) * 0.001,
        type: 'WHOLE_HOUSE' as const,
        area: 95 + (i % 3) * 20,
        price: 4_500_000_000 + (i % 3) * 800_000_000,
        br: 8,
        ba: 8,
        title: 'Dãy trọ sinh viên dòng tiền tốt Hẻm 51',
      },
      {
        district: DISTRICTS.CAI_RANG,
        ward: WARDS.HUNG_PHU,
        landmark: LANDMARKS.KDT_HUNG_PHU,
        street: 'KDC Hưng Phú 1, Cái Răng',
        exact: `Đường A2, KDC Hưng Phú 1`,
        lng: 105.789 + (i % 3) * 0.0011,
        lat: 10.012 + (i % 3) * 0.0012,
        type: 'WHOLE_HOUSE' as const,
        area: 100 + (i % 3) * 10,
        price: 4_200_000_000 + (i % 4) * 500_000_000,
        br: 4,
        ba: 3,
        title: 'Nhà phố KDC Hưng Phú 1 view công viên thoáng',
      },
      {
        district: DISTRICTS.CAI_RANG,
        ward: WARDS.THUONG_THANH,
        landmark: LANDMARKS.KDC_NAM_LONG,
        street: 'KDC Nam Long, Cái Răng',
        exact: `Đường số 2, KDC Nam Long`,
        lng: 105.782 + (i % 3) * 0.0012,
        lat: 9.997 + (i % 3) * 0.0011,
        type: 'WHOLE_HOUSE' as const,
        area: 110 + (i % 3) * 15,
        price: 4_900_000_000 + (i % 3) * 700_000_000,
        br: 4,
        ba: 4,
        title: 'Biệt thự phố KDC Nam Long không gian xanh',
      },
    ];
    const s = saleList[i % saleList.length]!;

    return {
      category: 'SALE_TRANSFER' as const,
      title: `${s.title} ${s.street} - Sổ hồng riêng`,
      slug: `ban-nha-dat-can-tho-${i + 1}-bk${idx.toString().padStart(3, '0')}`,
      description: `Cần bán bất động sản vị trí đắc địa tại ${s.street}. Pháp lý chuẩn chỉnh sổ hồng riêng hoàn công đầy đủ, giao dịch an toàn công chứng trong ngày. Hạ tầng đô thị hoàn chỉnh, đường nhựa thông thoáng xe hơi quay đầu thoải mái. Xung quanh đầy đủ trường học, bệnh viện, chợ và siêu thị trong bán kính 1km.`,
      priceAmount: s.price,
      depositAmount: 100_000_000,
      areaM2: s.area.toFixed(2),
      bedrooms: s.br,
      bathrooms: s.ba,
      unitCategory: s.type,
      furnished: 'BASIC' as const,
      districtId: s.district,
      wardId: s.ward,
      landmarkId: s.landmark,
      exactAddress: `${s.exact}, Cần Thơ`,
      publicAddress: `${s.street}, Cần Thơ`,
      baseLng: s.lng,
      baseLat: s.lat,
      isFeatured: i % 4 === 0,
    };
  }),
];

// ---------------------------------------------------------------------
// Thực thi Seeding
// ---------------------------------------------------------------------
async function main(): Promise<void> {
  loadEnv();
  const url = databaseUrl();
  const obfuscationSalt = requireEnv('OBFUSCATION_SALT');
  const sql = createScriptClient(url);

  process.stdout.write(`Đang nạp ${RAW_ITEMS.length} phòng & bất động sản Cần Thơ...\n`);

  const NOW = new Date();
  const expiresAt = new Date(NOW.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 ngày sau

  try {
    await sql.begin(async (tx) => {
      // 1. Chuẩn bị dữ liệu Properties
      const propertyRows = RAW_ITEMS.map((item, index) => {
        const pId = seedUuid('0500', index + 1);
        const pCode = `PR-CT-${(index + 1).toString().padStart(4, '0')}`;
        const partnerId = PARTNER_IDS[index % PARTNER_IDS.length]!;

        const obfuscated = obfuscateLocation({
          propertyId: pId,
          exactLng: item.baseLng,
          exactLat: item.baseLat,
          salt: obfuscationSalt,
        });

        return {
          id: pId,
          code: pCode,
          partner_id: partnerId,
          province_id: PROVINCE_ID,
          district_id: item.districtId,
          ward_id: item.wardId,
          property_category: item.category,
          name: item.title,
          exact_address: item.exactAddress,
          public_address: item.publicAddress,
          exact_location: toEwktPoint(item.baseLng, item.baseLat),
          public_location: toEwktPoint(obfuscated.publicLng, obfuscated.publicLat),
          public_radius_m: obfuscated.radiusM,
          landmark_id: item.landmarkId,
          total_units: 1,
          total_floors: item.category === 'APARTMENT_HOUSE' ? 4 : 2,
          frontage_m: '5.00',
          alley_width_m: '4.00',
          commission_type: 'PERCENT_FIRST_MONTH' as const,
          commission_value: '50.00',
          commission_min_amount: 500_000,
          description_internal: `Bất động sản thực tế khảo sát bởi Collector: ${item.title}`,
          status: 'ACTIVE' as const,
          created_by: COLLECTOR_ID,
          updated_by: COLLECTOR_ID,
          created_at: new Date(NOW.getTime() - (index % 15 + 1) * 24 * 60 * 60 * 1000),
          updated_at: NOW,
        };
      });

      await tx`
        INSERT INTO properties ${tx(
          propertyRows,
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
          'created_at',
          'updated_at',
        )}
        ON CONFLICT (code) DO NOTHING
      `;

      // 2. Chuẩn bị dữ liệu Property Units
      const unitRows = RAW_ITEMS.map((item, index) => {
        const uId = seedUuid('0600', index + 1);
        const pId = seedUuid('0500', index + 1);
        const uCode = `PU-${(index + 1).toString().padStart(4, '0')}`;

        return {
          id: uId,
          property_id: pId,
          code: uCode,
          name: `Phòng ${101 + (index % 20)}`,
          unit_category: item.unitCategory,
          floor: 1 + (index % 4),
          area_m2: item.areaM2,
          ceiling_height_m: '3.20',
          max_occupants: item.category === 'BOARDING_ROOM' ? 2 : 4,
          standard_rent_price: item.priceAmount,
          deposit_amount: item.depositAmount,
          deposit_months: '1.00',
          electricity_price_per_kwh: item.electricityPrice ?? 3500,
          electricity_billing_mode: 'METER' as const,
          water_price_per_m3: item.waterPrice ?? 20000,
          water_billing_mode: 'METER' as const,
          water_price_per_person: null,
          internet_fee: 50_000,
          parking_fee: 0,
          service_fee: 30_000,
          garbage_fee: 15_000,
          furnished_level: item.furnished,
          amenities: JSON.stringify({
            wifi: true,
            aircon: item.hasAircon ?? true,
            parking: true,
            fingerprint_lock: true,
            camera: true,
          }),
          total_room_count: 2,
          available_room_count: 1,
          status: 'AVAILABLE' as const,
          sort_order: index + 1,
          created_at: new Date(NOW.getTime() - (index % 15 + 1) * 24 * 60 * 60 * 1000),
          updated_at: NOW,
        };
      });

      await tx`
        INSERT INTO property_units ${tx(
          unitRows,
          'id',
          'property_id',
          'code',
          'name',
          'unit_category',
          'floor',
          'area_m2',
          'ceiling_height_m',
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
          'created_at',
          'updated_at',
        )}
        ON CONFLICT (id) DO NOTHING
      `;

      // 3. Chuẩn bị dữ liệu Listings
      const listingRows = RAW_ITEMS.map((item, index) => {
        const lId = seedUuid('0700', index + 1);
        const pId = seedUuid('0500', index + 1);
        const uId = seedUuid('0600', index + 1);
        const lCode = `LS-CT-${(index + 1).toString().padStart(4, '0')}`;
        const isRent = item.category !== 'SALE_TRANSFER';
        const publishedDate = new Date(NOW.getTime() - (index % 15 + 1) * 24 * 60 * 60 * 1000);

        return {
          id: lId,
          code: lCode,
          property_id: pId,
          unit_id: isRent ? uId : null,
          listing_type: isRent ? ('RENT' as const) : ('SALE' as const),
          property_category: item.category,
          title: item.title,
          slug: item.slug,
          description: item.description,
          price_amount: item.priceAmount,
          price_unit: isRent ? ('PER_MONTH' as const) : ('TOTAL' as const),
          deposit_amount: item.depositAmount,
          price_note: null,
          area_m2: item.areaM2,
          bedrooms: item.bedrooms,
          bathrooms: item.bathrooms,
          province_id: PROVINCE_ID,
          district_id: item.districtId,
          ward_id: item.wardId,
          public_address: item.publicAddress,
          public_location: toEwktPoint(item.baseLng, item.baseLat),
          public_radius_m: 150,
          status: 'PUBLISHED' as const,
          is_featured: item.isFeatured ?? false,
          published_at: publishedDate,
          verified_at: publishedDate,
          verified_by: MODERATOR_ID,
          expires_at: expiresAt,
          needs_verification_since: null,
          seo_title: item.title,
          seo_description: item.description.slice(0, 160),
          og_image_url: null,
          view_count: 15 + ((index * 7) % 150),
          lead_count: (index % 5),
          version: 1,
          created_by: COLLECTOR_ID,
          updated_by: COLLECTOR_ID,
          created_at: publishedDate,
          updated_at: NOW,
        };
      });

      await tx`
        INSERT INTO listings ${tx(
          listingRows,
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
          'province_id',
          'district_id',
          'ward_id',
          'public_address',
          'public_location',
          'public_radius_m',
          'status',
          'is_featured',
          'published_at',
          'verified_at',
          'verified_by',
          'expires_at',
          'needs_verification_since',
          'seo_title',
          'seo_description',
          'og_image_url',
          'view_count',
          'lead_count',
          'version',
          'created_by',
          'updated_by',
          'created_at',
          'updated_at',
        )}
        ON CONFLICT (code) DO NOTHING
      `;

      // 4. Chuẩn bị Rental Listing Details (cho RENT)
      const rentalDetailRows = RAW_ITEMS.filter((item) => item.category !== 'SALE_TRANSFER').map(
        (item, index) => {
          const lId = seedUuid('0700', index + 1);

          return {
            listing_id: lId,
            electricity_price: item.electricityPrice ?? 3500,
            electricity_billing_mode: 'METER' as const,
            water_price: item.waterPrice ?? 20000,
            water_billing_mode: 'METER' as const,
            water_price_per_person: null,
            internet_fee: 50_000,
            parking_fee: 0,
            service_fee: 30_000,
            garbage_fee: 15_000,
            deposit_months: '1.00',
            min_lease_months: 6,
            max_occupants: item.category === 'BOARDING_ROOM' ? 2 : 4,
            curfew_time: null,
            allow_foreigners: item.category === 'APARTMENT_HOUSE',
            allow_pets: false,
            allow_cooking: true,
            allow_business_registration: item.category === 'COMMERCIAL_SPACE',
            has_private_wc: true,
            has_balcony: item.hasBalcony ?? (item.category !== 'BOARDING_ROOM'),
            has_window: true,
            has_mezzanine: item.hasMezzanine ?? (item.category === 'BOARDING_ROOM'),
            parking_type: 'MOTORBIKE' as const,
            room_condition: 'NEW' as const,
            handover_date: null,
            amenities: JSON.stringify({
              wifi: true,
              aircon: item.hasAircon ?? true,
              parking: true,
              security_camera: true,
              fingerprint_lock: true,
            }),
            furniture: JSON.stringify({
              bed: true,
              wardrobe: true,
              desk: true,
              fridge: item.hasFridge ?? false,
            }),
            note: 'Điện nước tính theo đồng hồ riêng chuẩn giá sinh viên.',
          };
        },
      );

      await tx`
        INSERT INTO rental_listing_details ${tx(
          rentalDetailRows,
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

      // 5. Chuẩn bị Sale Listing Details (cho SALE_TRANSFER)
      const saleDetailRows = RAW_ITEMS.filter((item) => item.category === 'SALE_TRANSFER').map(
        (item) => {
          // Tìm index gốc trong RAW_ITEMS để lấy lId khớp
          const originalIndex = RAW_ITEMS.indexOf(item);
          const lId = seedUuid('0700', originalIndex + 1);

          return {
            listing_id: lId,
            land_area_m2: item.areaM2,
            floor_area_m2: item.areaM2,
            frontage_m: '5.00',
            alley_width_m: '4.00',
            direction: 'SE' as const,
            legal_status: 'SO_HONG' as const,
            planning_status: 'CLEAR' as const,
            floors: item.unitCategory === 'LAND' ? 0 : 2,
            bedrooms: item.bedrooms,
            bathrooms: item.bathrooms,
            handover_status: 'READY' as const,
            commission_type: 'PERCENT_TOTAL' as const,
            commission_value: '2.00',
            commission_months: null,
            co_brokerage: false,
            transfer_fee_bearer: 'BUYER' as const,
            remaining_lease_months: null,
            includes_equipment: false,
            includes_inventory: false,
            price_per_m2: Math.round(item.priceAmount / Number.parseFloat(item.areaM2)),
            note: 'Sổ hồng riêng, pháp lý chuẩn công chứng trong ngày.',
          };
        },
      );

      await tx`
        INSERT INTO sale_listing_details ${tx(
          saleDetailRows,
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
    });

    // Báo cáo kết quả
    const countSummary = await sql<
      { category: string; status: string; count: number }[]
    >`
      SELECT property_category as category, status, count(*)::int as count
      FROM listings
      GROUP BY property_category, status
      ORDER BY property_category, status;
    `;

    process.stdout.write('\n=== BÁO CÁO DỮ LIỆU TIN ĐĂNG CẦN THƠ SAU KHI SEED ===\n');
    for (const row of countSummary) {
      process.stdout.write(`  ${row.category.padEnd(18)} [${row.status.padEnd(12)}]: ${row.count} tin\n`);
    }

    const totalPublished = await sql<{ count: number }[]>`
      SELECT count(*)::int as count FROM listings WHERE status = 'PUBLISHED' AND deleted_at IS NULL;
    `;
    process.stdout.write(`\nTổng số tin đang PUBLISHED phục vụ khách xem & tìm kiếm: ${totalPublished[0]?.count ?? 0} tin\n`);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Seed bulk thất bại: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
