'use client';

import { useState } from 'react';
import {
  IconCheck,
  IconPhone,
} from '@/components/icons';
import { submitPublicLead } from '@/lib/api';

export default function ConsignmentPage() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [category, setCategory] = useState('BOARDING_ROOM');
  const [roomCount, setRoomCount] = useState('1');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [note, setNote] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone) return;

    setLoading(true);
    await submitPublicLead({
      fullName,
      phone,
      note: `[CHỦ NHÀ KÝ GỬI] Loại hình: ${category}, Địa chỉ: ${address}, Số phòng: ${roomCount}, Giá mong muốn: ${expectedPrice}. Ghi chú: ${note}`,
      honeypot,
    });
    setLoading(false);
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="text-center">
        <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-800">
          Dành riêng cho chủ nhà trọ & căn hộ Cần Thơ
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
          Ký gửi cho thuê phòng trọ & Bất động sản
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-ink-500">
          Kết nối trực tiếp với hơn 20.000 sinh viên và người đi làm đang tìm phòng tại Cần Thơ.
          Đội ngũ chuyên viên Tây Đô Rental hỗ trợ quay chụp và tư vấn miễn phí 100%.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-5">
        {/* Lợi ích */}
        <div className="flex flex-col gap-5 lg:col-span-2">
          <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-6">
            <h3 className="font-bold text-ink-900">Tại sao nên ký gửi qua Tây Đô Rental?</h3>
            <div className="mt-4 space-y-3.5 text-xs text-ink-700">
              <div className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-white font-bold">
                  ✓
                </span>
                <div>
                  <strong>Quay chụp chuyên nghiệp miễn phí:</strong> Chuyên viên đến tận nơi chụp ảnh góc rộng, quay video thực tế sắc nét.
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-white font-bold">
                  ✓
                </span>
                <div>
                  <strong>Bảo mật thông tin số nhà:</strong> Tuyệt đối không đăng số nhà và số điện thoại công khai để tránh bị môi giới tự do quấy rầy.
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-white font-bold">
                  ✓
                </span>
                <div>
                  <strong>Lọc khách thuê kỹ lưỡng:</strong> Khảo sát nhu cầu khách thuê (sinh viên, người đi làm), xếp lịch xem phòng chu đáo.
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-white font-bold">
                  ✓
                </span>
                <div>
                  <strong>Lấp phòng trống nhanh chóng:</strong> Giảm thiểu tối đa tình trạng phòng trống kéo dài gây thất thu.
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-xs text-xs text-ink-600">
            <h4 className="font-bold text-ink-900">Cần tư vấn trực tiếp ngay?</h4>
            <p className="mt-1">Liên hệ chuyên viên phụ trách nguồn hàng:</p>
            <div className="mt-3 flex items-center gap-2 text-sm font-bold text-brand-700">
              <IconPhone className="h-4 w-4" />
              <span>0939 123 456 (Zalo 24/7)</span>
            </div>
          </div>
        </div>

        {/* Form Ký gửi */}
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card lg:col-span-3">
          {submitted ? (
            <div className="my-8 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-600 text-white">
                <IconCheck className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-emerald-800">
                Gửi thông tin ký gửi thành công!
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs text-ink-600">
                Đội ngũ thu thập nguồn Tây Đô Rental tại Cần Thơ đã nhận thông tin và sẽ liên hệ lại với bạn qua SĐT <strong>{phone}</strong> trong vòng 30 phút để sắp xếp lịch hẹn khảo sát thực tế.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <input
                type="text"
                name="honeypot"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                tabIndex={-1}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-ink-700">Tên của bạn *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Cô/Chú/Anh/Chị..."
                    className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink-700">Số điện thoại / Zalo *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-700">Loại hình bất động sản</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                >
                  <option value="BOARDING_ROOM">Dãy phòng trọ / Nhà trọ sinh viên</option>
                  <option value="APARTMENT_HOUSE">Căn hộ mini / Căn hộ dịch vụ</option>
                  <option value="COMMERCIAL_SPACE">Mặt bằng kinh doanh / Cửa hàng</option>
                  <option value="SALE_TRANSFER">Nhà nguyên căn cần bán / chuyển nhượng</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-700">Địa chỉ khu vực tại Cần Thơ *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ví dụ: Hẻm 51 đường 3/2, Phường Xuân Khánh, Ninh Kiều"
                  className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-ink-700">Số phòng đang trống</label>
                  <input
                    type="number"
                    min="1"
                    value={roomCount}
                    onChange={(e) => setRoomCount(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink-700">Giá cho thuê mong muốn</label>
                  <input
                    type="text"
                    value={expectedPrice}
                    onChange={(e) => setExpectedPrice(e.target.value)}
                    placeholder="Ví dụ: 2.2 triệu/tháng"
                    className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-700">Ghi chú về tiện ích phòng trọ</label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: Có gác đúc, máy lạnh, khóa vân tay, không chung chủ..."
                  className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 py-3 text-sm font-bold text-white shadow-md transition hover:from-brand-700 hover:to-brand-800 disabled:opacity-50"
              >
                {loading ? 'Đang gửi thông tin...' : 'Gửi thông tin ký gửi miễn phí'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
