'use client';

import { useState } from 'react';
import { submitPublicLead } from '../lib/api';
import { IconCalendar, IconCheck, IconShieldCheck } from './icons';
import { Clock, Phone, Sparkles, User } from 'lucide-react';

const TIME_SLOTS = [
  { id: 'HOM_NAY', label: 'Hôm nay', time: 'Sớm nhất có thể', icon: '⚡' },
  { id: 'SANG_MAI', label: 'Sáng mai', time: '08:00 - 11:30', icon: '☀️' },
  { id: 'CHIEU_MAI', label: 'Chiều mai', time: '14:00 - 17:30', icon: '🌤️' },
  { id: 'TOI_NAY', label: 'Tối nay', time: '18:00 - 20:30', icon: '🌙' },
  { id: 'CUOI_TUAN', label: 'Cuối tuần', time: 'Thứ 7 & Chủ Nhật', icon: '📅' },
];

function detectCarrier(phone: string): string | null {
  const p = phone.replace(/\D/g, '');
  if (p.length < 3) return null;
  const prefix = p.startsWith('84') ? '0' + p.slice(2, 4) : p.slice(0, 3);
  if (['086', '096', '097', '098', '032', '033', '034', '035', '036', '037', '038', '039'].includes(prefix)) {
    return 'Viettel';
  }
  if (['088', '091', '094', '081', '082', '083', '084', '085'].includes(prefix)) {
    return 'Vinaphone';
  }
  if (['089', '090', '093', '070', '079', '077', '076', '078'].includes(prefix)) {
    return 'MobiFone';
  }
  return null;
}

export function LeadBookingCard({
  listingId,
  listingTitle,
  priceFormatted,
}: {
  listingId?: string | undefined;
  listingTitle?: string | undefined;
  priceFormatted?: string | undefined;
}) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]?.id ?? 'HOM_NAY');
  const [note, setNote] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const carrier = detectCarrier(phone);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;

    const cleanPhone = phone.replace(/[\s.-]/g, '');
    if (!/^(0|\+84|84)?[35789]\d{8}$/.test(cleanPhone)) {
      setErrorMsg('Số điện thoại không hợp lệ. Vui lòng nhập đúng 10 số (VD: 0912 345 678).');
      return;
    }

    const slotObj = TIME_SLOTS.find((s) => s.id === selectedSlot);
    const preferredTimeStr = slotObj ? `${slotObj.label} (${slotObj.time})` : 'Xem ngay';

    setLoading(true);
    setErrorMsg(null);
    const res = await submitPublicLead({
      listingId,
      fullName: fullName.trim(),
      phone: phone.trim(),
      preferredTime: preferredTimeStr,
      note: `${note}${listingTitle ? ` [Quan tâm: ${listingTitle}]` : ''}`,
      honeypot,
    });
    setLoading(false);
    if (res.success) {
      setSubmitted(true);
    } else {
      setErrorMsg(res.message);
    }
  };

  return (
    <div className="rounded-3xl border border-emerald-200/90 bg-white p-5 sm:p-6 shadow-[0_10px_35px_rgba(0,0,0,0.06)]">
      {/* Header Form */}
      <div className="border-b border-slate-100 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800 uppercase tracking-wider w-fit">
            <Sparkles className="h-3 w-3 text-emerald-600 shrink-0" />
            Dẫn xem phòng 0đ
          </span>
          {priceFormatted && (
            <span className="text-base font-black text-emerald-700 truncate">{priceFormatted}</span>
          )}
        </div>
        <h3 className="mt-2 text-lg font-extrabold text-slate-900 tracking-tight">
          Hẹn lịch khảo sát thực địa
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Chuyên viên Tây Đô trực tiếp dẫn xem phòng, kiểm tra công tơ điện nước và hỗ trợ thương lượng.
        </p>
      </div>

      {submitted ? (
        <div className="my-6 rounded-2xl bg-gradient-to-b from-emerald-50 to-teal-50/40 p-5 text-center border border-emerald-200/80 animate-in fade-in-50 zoom-in-95 duration-200">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-600 text-white shadow-md shadow-emerald-600/30">
            <IconCheck className="h-6 w-6 stroke-[3]" />
          </div>
          <h4 className="mt-3 font-extrabold text-emerald-950 text-base">Đã xác nhận yêu cầu xem phòng!</h4>
          <p className="mt-1 text-xs text-emerald-800 leading-relaxed max-w-xs mx-auto">
            Chuyên viên phụ trách khu vực Cần Thơ sẽ liên hệ SĐT/Zalo <strong className="font-extrabold text-slate-900">{phone}</strong> trong vòng <strong>15 phút</strong>.
          </p>
          <div className="mt-4 rounded-xl bg-white/90 p-3 border border-emerald-200/60 text-[11px] text-slate-600 text-left space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <IconShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              Cam kết dịch vụ Tây Đô Rental:
            </div>
            <p>• Không thu bất kỳ khoản tiền môi giới nào từ khách thuê.</p>
            <p>• Đúng giá chủ nhà niêm yết, không chênh lệch.</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3.5">
          {/* Honeypot chống bot tự động */}
          <input
            type="text"
            name="website_url"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
          />

          {/* Trường 1: Họ tên */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <User className="h-3.5 w-3.5 text-slate-400" />
              <span>Họ và tên của bạn *</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Minh Luân"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 transition"
            />
          </div>

          {/* Trường 2: Số điện thoại + Nhận diện nhà mạng */}
          <div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                <span>Số điện thoại / Zalo nhận hẹn *</span>
              </label>
              {carrier && (
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                  {carrier}
                </span>
              )}
            </div>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09xx xxx xxx hoặc 03xx xxx xxx"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 transition"
            />
          </div>

          {/* Trường 3: Khung giờ thuận tiện (Interactive Chips - 2 Cột Rộng Rãi Chống Tràn) */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>Thời gian bạn muốn đi xem phòng</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TIME_SLOTS.map((slot, idx) => {
                const isSelected = selectedSlot === slot.id;
                const isFullWidth = idx === TIME_SLOTS.length - 1;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setSelectedSlot(slot.id)}
                    className={`flex items-center gap-2 rounded-xl p-2.5 text-left transition border cursor-pointer ${
                      isFullWidth ? 'col-span-2' : ''
                    } ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold ring-1 ring-emerald-600/30 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 text-slate-700'
                    }`}
                  >
                    <span className="text-base shrink-0 leading-none">{slot.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold leading-tight truncate text-slate-900">
                        {slot.label}
                      </div>
                      <div className="text-[10px] text-slate-500 leading-tight mt-0.5 truncate">
                        {slot.time}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Trường 4: Ghi chú thêm */}
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Ghi chú thêm cho chuyên viên (tùy chọn)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Mình ở 2 sinh viên ĐH Cần Thơ, có 1 xe máy, cần dọn vào đầu tháng tới..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 transition resize-none"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 py-3 px-3 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-emerald-800/20 transition hover:from-emerald-800 hover:to-teal-900 disabled:opacity-50 cursor-pointer"
          >
            <IconCalendar className="h-4 w-4 shrink-0" />
            <span className="truncate">{loading ? 'Đang xác nhận lịch hẹn…' : 'Gửi yêu cầu xem phòng miễn phí'}</span>
          </button>
        </form>
      )}

      {/* Cam kết & Hotline */}
      <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
          <IconShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>Bảo mật tuyệt đối SĐT theo tiêu chuẩn PostGIS Law 5</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Cần tư vấn nhanh trong 5 phút?</span>
          <a
            href="tel:0939123456"
            className="font-extrabold text-emerald-800 hover:text-emerald-950 hover:underline"
          >
            📞 0939 123 456
          </a>
        </div>
      </div>
    </div>
  );
}
