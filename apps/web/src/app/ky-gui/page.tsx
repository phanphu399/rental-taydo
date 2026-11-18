'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  IconCheck,
  IconPhone,
  IconShieldCheck,
} from '@/components/icons';
import { submitPublicLead } from '@/lib/api';
import { Building2, Camera, Home, MapPin, Sparkles, Store, UserCheck } from 'lucide-react';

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

const CATEGORIES = [
  {
    id: 'BOARDING_ROOM',
    label: 'Dãy phòng trọ / KTX',
    desc: 'Phòng trọ sinh viên, người đi làm Cần Thơ',
    icon: Building2,
    badge: 'Phổ biến nhất',
  },
  {
    id: 'APARTMENT_HOUSE',
    label: 'Căn hộ mini / Studio',
    desc: 'Full nội thất, thang máy, máy giặt, bếp riêng',
    icon: Home,
    badge: 'Nhu cầu cao',
  },
  {
    id: 'COMMERCIAL_SPACE',
    label: 'Mặt bằng kinh doanh',
    desc: 'Mặt tiền buôn bán, mở quán cà phê, tiệm tóc...',
    icon: Store,
    badge: 'Kinh doanh',
  },
  {
    id: 'SALE_TRANSFER',
    label: 'Nhà bán / Chuyển nhượng',
    desc: 'Nhà nguyên căn, đất nền thổ cư Cần Thơ',
    icon: Sparkles,
    badge: 'Giao dịch lớn',
  },
];

const AMENITY_GROUPS = [
  {
    title: 'Nội thất & Không gian',
    items: ['Máy lạnh', 'Gác lửng đúc', 'Tủ lạnh', 'Giường nệm', 'Bàn học/làm việc', 'Ban công thoáng mát'],
  },
  {
    title: 'An ninh & Dịch vụ',
    items: ['Khóa cổng vân tay', 'WC riêng khép kín', 'Camera 24/7', 'Trang bị PCCC chuẩn', 'Bãi giữ xe rộng', 'Không chung chủ'],
  },
  {
    title: 'Tiện ích sinh hoạt',
    items: ['Giờ giấc tự do', 'Wifi tốc độ cao', 'Máy giặt chung', 'Đồng hồ điện riêng', 'Nước máy thủy cục'],
  },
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
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    'WC riêng khép kín',
    'Khóa cổng vân tay',
    'Đồng hồ điện riêng',
  ]);
  const [note, setNote] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

    const cleanPhone = phone.replace(/[\s.-]/g, '');
    if (!/^(0|\+84|84)?[35789]\d{8}$/.test(cleanPhone)) {
      setErrorMessage('Số điện thoại không hợp lệ. Vui lòng nhập đúng 10 số (VD: 0912 345 678).');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    const fullAddr = `${streetAddress ? `${streetAddress}, ` : ''}${selectedWard}, ${selectedDistrict}, Cần Thơ`;
    const amenitiesText = selectedAmenities.length > 0 ? selectedAmenities.join(', ') : 'Cơ bản';

    const res = await submitPublicLead({
      fullName: fullName.trim(),
      phone: phone.trim(),
      note: `[CHỦ NHÀ KÝ GỬI] Loại: ${category} | ĐC: ${fullAddr} | Số phòng: ${roomCount} | Giá: ${expectedPrice || 'Thương lượng'} | Tiện ích: ${amenitiesText} | Ghi chú: ${note.trim()}`,
      honeypot,
    });

    setLoading(false);
    if (res.success) {
      setSubmittedCode(res.leadCode ?? `KG-${Date.now().toString().slice(-6)}`);
    } else {
      setErrorMessage(res.message);
    }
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
        {/* CỘT TRÁI: Quy trình & Cam kết bảo vệ quyền riêng tư */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Box Quy Trình 3 Bước */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Camera className="h-4 w-4 text-emerald-700" />
              Quy trình ký gửi chuyên nghiệp
            </h3>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-700 text-xs font-black text-white shadow-sm">
                  1
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Gửi thông tin phòng trọ</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Điền biểu mẫu với khu vực và số phòng trống đang cần tìm người thuê.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-700 text-xs font-black text-white shadow-sm">
                  2
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Khảo sát & Quay chụp miễn phí 100%</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Chuyên viên Tây Đô đến tận nơi chụp ảnh góc rộng, quay video sắc nét và đo kiểm tiện ích.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-700 text-xs font-black text-white shadow-sm">
                  3
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Tiếp cận khách thuê chất lượng</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Tin đăng được duyệt lên hệ thống; chuyên viên trực tiếp đưa đón khách xem phòng và làm thủ tục hợp đồng.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Cam kết bảo mật số nhà theo Luật 2 */}
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-5 text-xs text-emerald-950 space-y-2.5">
            <div className="flex items-center gap-2 font-extrabold text-emerald-900">
              <IconShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Cam kết bảo mật tuyệt đối cho Chủ nhà</span>
            </div>
            <p className="text-[11px] leading-relaxed text-emerald-800">
              • <strong>Bán kính bảo mật 150m:</strong> Số nhà chính xác và số điện thoại của bạn không bao giờ hiển thị công khai trên web (tuân thủ nghiêm ngặt Luật 2 & Luật 5).
            </p>
            <p className="text-[11px] leading-relaxed text-emerald-800">
              • <strong>0đ Phí Ký Gửi:</strong> Toàn bộ chi phí chụp ảnh, đo kiểm và đăng tin đều do Tây Đô Rental đài thọ miễn phí.
            </p>
          </div>

          {/* Hotline hỗ trợ */}
          <div className="rounded-3xl border border-slate-200 bg-white p-4 text-xs text-slate-600 flex items-center justify-between shadow-sm">
            <div>
              <p className="font-bold text-slate-900">Cần tư vấn trực tiếp?</p>
              <p className="text-[11px] text-slate-400">Liên hệ chuyên viên nguồn hàng Tây Đô</p>
            </div>
            <a
              href="tel:0939123456"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 font-bold text-emerald-800 hover:bg-emerald-100 transition"
            >
              <IconPhone className="h-4 w-4" />
              0939 123 456
            </a>
          </div>
        </div>

        {/* CỘT PHẢI: Form Ký Gửi Chuyên Nghiệp */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          {submittedCode ? (
            <div className="py-12 text-center animate-in fade-in">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700 mb-4">
                <IconCheck className="h-8 w-8 stroke-[3]" />
              </div>
              <span className="rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-extrabold text-emerald-800">
                Mã hồ sơ: {submittedCode}
              </span>
              <h3 className="mt-3 text-xl font-extrabold text-slate-900">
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
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">Thông tin phòng trọ / BĐS ký gửi</h3>
                <p className="text-xs text-slate-400 mt-0.5">Điền thông tin để chuyên viên chuẩn bị lịch khảo sát thực địa</p>
              </div>

              {/* Phân loại BĐS bằng Card Trực Quan */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  1. Chọn loại hình bất động sản *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CATEGORIES.map((cat) => {
                    const isSelected = category === cat.id;
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`flex items-start gap-3 rounded-2xl p-3 text-left transition border ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-600/20'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isSelected ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900">{cat.label}</span>
                            <span className="text-[10px] font-semibold text-emerald-700">{cat.badge}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{cat.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tên & Số điện thoại */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  2. Thông tin liên hệ của Chủ nhà / Quản lý *
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Chú Ba, Cô Mai, Anh Tuấn..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-600 focus:bg-white focus:ring-1 focus:ring-emerald-600 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Số điện thoại / Zalo *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="09xx xxx xxx"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 outline-none focus:border-emerald-600 focus:bg-white focus:ring-1 focus:ring-emerald-600 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Khu vực Cần Thơ: Quận & Phường */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                  3. Vị trí bất động sản tại Cần Thơ *
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Quận / Huyện</label>
                    <select
                      value={selectedDistrict}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      {Object.keys(DISTRICTS_CANTHO).map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Phường / Xã</label>
                    <select
                      value={selectedWard}
                      onChange={(e) => setSelectedWard(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      {(DISTRICTS_CANTHO[selectedDistrict] ?? []).map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-2.5">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Tên đường / Hẻm (Không cần ghi rõ số nhà)
                  </label>
                  <input
                    type="text"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="Ví dụ: Hẻm 51 đường 3/2, Phường Xuân Khánh (gần ĐH Cần Thơ)..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-600 focus:bg-white transition"
                  />
                </div>
              </div>

              {/* Số phòng trống & Giá mong muốn */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  4. Quy mô & Mức giá mong muốn
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Số phòng đang còn trống
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={roomCount}
                      onChange={(e) => setRoomCount(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-600 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Giá thuê mong muốn (₫/tháng)
                    </label>
                    <input
                      type="text"
                      value={expectedPrice}
                      onChange={(e) => setExpectedPrice(e.target.value)}
                      placeholder="Ví dụ: 2.500.000 hoặc Thỏa thuận"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-600 focus:bg-white transition"
                    />
                  </div>
                </div>
              </div>

              {/* Tiện ích chọn nhanh phân nhóm */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  5. Tiện ích hiện có tại khu trọ
                </label>
                <div className="space-y-2.5">
                  {AMENITY_GROUPS.map((group) => (
                    <div key={group.title} className="rounded-2xl border border-slate-100 bg-slate-50/50 p-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                        {group.title}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {group.items.map((item) => {
                          const active = selectedAmenities.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleAmenity(item)}
                              className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold border transition ${
                                active
                                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {active ? '✓ ' : '+ '}
                              {item}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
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
                  placeholder="Thời gian thuận tiện ghé khảo sát, đồng hồ điện nước riêng, quy định trọ..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 outline-none focus:border-emerald-600 focus:bg-white transition resize-none"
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

              {errorMessage && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-medium">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 py-3.5 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-emerald-800/20 hover:from-emerald-800 hover:to-teal-900 transition disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                <UserCheck className="h-4 w-4" />
                <span>{loading ? 'Đang gửi thông tin ký gửi…' : 'Gửi yêu cầu Ký gửi Miễn phí 100%'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
