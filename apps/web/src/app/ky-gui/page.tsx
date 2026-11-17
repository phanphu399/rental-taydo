'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  IconCheck,
  IconPhone,
  IconShieldCheck,
} from '@/components/icons';
import { submitPublicLead } from '@/lib/api';

const DISTRICTS_CANTHO: Record<string, string[]> = {
  'Quận Ninh Kiều': [
    'Phường Xuân Khánh',
    'Phường An Khánh',
    'Phường Hưng Lợi',
    'Phường An Hòa',
    'Phường Cái Khế',
    'Phường Tân An',
    'Phường Thới Bình',
  ],
  'Quận Cái Răng': [
    'Phường Hưng Phú',
    'Phường Lê Bình',
    'Phường Ba Láng',
    'Phường Hưng Thạnh',
    'Phường Phú Thứ',
  ],
  'Quận Bình Thủy': [
    'Phường Bình Thủy',
    'Phường An Thới',
    'Phường Trà Nóc',
    'Phường Long Hòa',
  ],
  'Quận Ô Môn': ['Phường Châu Văn Liêm', 'Phường Thới Hòa'],
  'Huyện Phong Điền': ['Thị trấn Phong Điền', 'Xã Mỹ Khánh'],
};

const AMENITY_PILLS = [
  'Máy lạnh',
  'Gác lửng đúc',
  'WC riêng khép kín',
  'Khóa cổng vân tay',
  'Tủ lạnh',
  'Máy giặt riêng',
  'Không chung chủ',
  'Giờ giấc tự do',
  'Bãi giữ xe rộng',
  'Trang bị PCCC chuẩn',
  'Wifi tốc độ cao',
  'Ban công thoáng mát',
];

export default function ConsignmentPage() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('Quận Ninh Kiều');
  const [selectedWard, setSelectedWard] = useState('Phường Xuân Khánh');
  const [streetAddress, setStreetAddress] = useState('');
  const [category, setCategory] = useState('BOARDING_ROOM');
  const [roomCount, setRoomCount] = useState('1');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(['WC riêng khép kín', 'Khóa cổng vân tay']);
  const [note, setNote] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity],
    );
  };

  const handleDistrictChange = (dist: string) => {
    setSelectedDistrict(dist);
    const wards = DISTRICTS_CANTHO[dist];
    if (wards && wards.length > 0 && wards[0]) {
      setSelectedWard(wards[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;

    setLoading(true);
    const fullAddr = `${streetAddress ? `${streetAddress}, ` : ''}${selectedWard}, ${selectedDistrict}, Cần Thơ`;
    const amenitiesText = selectedAmenities.length > 0 ? selectedAmenities.join(', ') : 'Cơ bản';

    const res = await submitPublicLead({
      fullName: fullName.trim(),
      phone: phone.trim(),
      note: `[CHỦ NHÀ KÝ GỬI] Loại: ${category} | ĐC: ${fullAddr} | Số phòng: ${roomCount} | Giá: ${expectedPrice || 'Thương lượng'} | Tiện ích: ${amenitiesText} | Ghi chú: ${note.trim()}`,
      honeypot,
    });

    setLoading(false);
    setSubmittedCode(res.leadCode ?? `KG-${Date.now().toString().slice(-6)}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto">
        <span className="rounded-full bg-emerald-100 border border-emerald-300 px-3.5 py-1 text-xs font-bold text-emerald-900 uppercase tracking-wider">
          Dành riêng cho Chủ Nhà Trọ & Bất Động Sản Cần Thơ
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
          Đăng tin ký gửi cho thuê phòng trọ & Bất động sản
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
          Tiếp cận hơn <strong>20.000+ sinh viên</strong> và người đi làm đang tìm phòng tại Cần Thơ.
          Chuyên viên Tây Đô Rental hỗ trợ đến tận nơi quay chụp, đăng tin và dẫn khách xem phòng hoàn toàn miễn phí.
        </p>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-12">
        {/* CỘT TRÁI: Quy trình 3 bước & Cam kết bảo vệ số nhà */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Box Quy Trình 3 Bước */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              Quy trình ký gửi phòng nhanh chóng
            </h3>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-700 text-xs font-black text-white shadow-sm">
                  1
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Gửi thông tin phòng trọ</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Điền biểu mẫu bên cạnh với địa chỉ khu vực và số phòng trống đang cần cho thuê.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-700 text-xs font-black text-white shadow-sm">
                  2
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Khảo sát & Quay chụp miễn phí</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Chuyên viên địa phương liên hệ hẹn lịch đến tận nơi chụp ảnh góc rộng, quay video sắc nét và xác nhận tiện ích.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-700 text-xs font-black text-white shadow-sm">
                  3
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Đưa khách đến xem & Lấp phòng</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Tin đăng được quảng bá tới sinh viên ĐH Cần Thơ, Y Dược, FPT... Chuyên viên đón và hướng dẫn khách xem phòng trực tiếp.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Box Cam Kết Bảo Mật Bán Kính 150m */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-xs text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-900 mb-2">
              <IconShieldCheck className="h-5 w-5 text-emerald-700" />
              Cam kết bảo mật thông tin Chủ trọ
            </div>
            <ul className="space-y-2 text-[11px] text-emerald-900/90 leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-700 font-bold">✓</span>
                <span><strong>Tuyệt đối không hiển thị số nhà cụ thể:</strong> Bản đồ chỉ vẽ bán kính an toàn 150m, tránh tình trạng môi giới tự do quấy rầy.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-700 font-bold">✓</span>
                <span><strong>Không rò rỉ số điện thoại:</strong> SĐT của bạn chỉ được cấp cho chuyên viên phụ trách khi có lịch hẹn xem phòng thật.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-700 font-bold">✓</span>
                <span><strong>Miễn phí 100%:</strong> Không thu bất kỳ khoản phí nào khi chưa chốt được khách thuê ưng ý.</span>
              </li>
            </ul>
          </div>

          {/* Hotline hỗ trợ */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600 flex items-center justify-between">
            <div>
              <p className="font-bold text-slate-900">Cần tư vấn trực tiếp?</p>
              <p className="text-[11px] text-slate-400">Liên hệ chuyên viên nguồn hàng Tây Đô</p>
            </div>
            <a
              href="tel:0939123456"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 font-bold text-emerald-800 hover:bg-emerald-100 transition"
            >
              <IconPhone className="h-4 w-4" />
              0939 123 456
            </a>
          </div>
        </div>

        {/* CỘT PHẢI: Form Ký Gửi Hiện Đại */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          {submittedCode ? (
            <div className="py-12 text-center animate-in fade-in">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700 mb-4">
                <IconCheck className="h-8 w-8" />
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                Mã hồ sơ: {submittedCode}
              </span>
              <h3 className="mt-3 text-xl font-bold text-slate-900">
                Gửi thông tin ký gửi thành công!
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs text-slate-500 leading-relaxed">
                Chuyên viên thu thập nguồn hàng Tây Đô Rental tại Cần Thơ đã nhận thông tin và sẽ gọi lại cho bạn qua SĐT <strong>{phone}</strong> trong vòng <strong>30 phút</strong> để sắp xếp lịch hẹn khảo sát thực tế.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href={`/tra-cuu`}
                  className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-emerald-800 transition"
                >
                  Kiểm tra tiến độ hồ sơ
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedCode(null);
                    setFullName('');
                    setPhone('');
                    setStreetAddress('');
                    setExpectedPrice('');
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Ký gửi thêm tài sản khác
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">Thông tin phòng trọ / BĐS ký gửi</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Điền thông tin để chuyên viên chuẩn bị lịch khảo sát</p>
              </div>

              {/* Tên & Số điện thoại */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Họ tên chủ nhà / Quản lý *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Chú Ba, Cô Mai, Anh Tuấn..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số điện thoại / Zalo *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Loại hình BĐS */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Loại hình bất động sản
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600 bg-white cursor-pointer"
                >
                  <option value="BOARDING_ROOM">Dãy phòng trọ / KTX sinh viên Cần Thơ</option>
                  <option value="APARTMENT_HOUSE">Căn hộ mini / Căn hộ dịch vụ full đồ</option>
                  <option value="COMMERCIAL_SPACE">Mặt bằng kinh doanh F&B / Cửa hàng</option>
                  <option value="SALE_TRANSFER">Nhà nguyên căn cần bán / chuyển nhượng</option>
                </select>
              </div>

              {/* Khu vực Cần Thơ: Quận & Phường */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Quận / Huyện tại Cần Thơ *
                  </label>
                  <select
                    value={selectedDistrict}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600 bg-white cursor-pointer"
                  >
                    {Object.keys(DISTRICTS_CANTHO).map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phường / Xã *
                  </label>
                  <select
                    value={selectedWard}
                    onChange={(e) => setSelectedWard(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600 bg-white cursor-pointer"
                  >
                    {(DISTRICTS_CANTHO[selectedDistrict] ?? []).map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Tên đường / Hẻm */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Đường / Hẻm (Không cần ghi rõ số nhà)
                </label>
                <input
                  type="text"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="Ví dụ: Hẻm 51 đường 3/2, hoặc Đường Nguyễn Văn Cừ nối dài..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                />
              </div>

              {/* Số phòng trống & Giá mong muốn */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số phòng đang trống
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={roomCount}
                    onChange={(e) => setRoomCount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Giá thuê mong muốn (₫/tháng)
                  </label>
                  <input
                    type="text"
                    value={expectedPrice}
                    onChange={(e) => setExpectedPrice(e.target.value)}
                    placeholder="Ví dụ: 2.200.000"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {/* Tiện ích chọn nhanh dạng Checkbox Pill */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tiện ích hiện có (Bấm chọn nhanh)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {AMENITY_PILLS.map((pill) => {
                    const active = selectedAmenities.includes(pill);
                    return (
                      <button
                        key={pill}
                        type="button"
                        onClick={() => toggleAmenity(pill)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition ${
                          active
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {pill}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ghi chú thêm */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ghi chú thêm cho chuyên viên khảo sát
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Thời gian thuận tiện ghé xem nhà, đồng hồ điện nước riêng, quy định trọ..."
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs outline-none focus:border-emerald-600"
                />
              </div>

              <input
                type="text"
                name="honeypot"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                tabIndex={-1}
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-700 py-3 text-xs font-bold text-white shadow-md hover:bg-emerald-800 transition disabled:opacity-50"
              >
                {loading ? 'Đang gửi thông tin ký gửi…' : 'Gửi yêu cầu Ký gửi Miễn phí'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
