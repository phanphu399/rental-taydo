'use client';

import { useState } from 'react';
import { submitPublicLead } from '../lib/api';
import { IconCalendar, IconCheck, IconShieldCheck } from './icons';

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
  const [preferredTime, setPreferredTime] = useState('');
  const [note, setNote] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone) return;

    setLoading(true);
    await submitPublicLead({
      listingId,
      fullName,
      phone,
      preferredTime,
      note: `${note}${listingTitle ? ` [Quan tâm tin: ${listingTitle}]` : ''}`,
      honeypot,
    });
    setLoading(false);
    setSubmitted(true);
  };

  return (
    <div className="rounded-2xl border border-brand-200 bg-white p-5 shadow-card">
      <div className="border-b border-ink-100 pb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Hỗ trợ xem phòng miễn phí
        </span>
        <div className="mt-1 flex items-baseline justify-between">
          <h3 className="text-lg font-bold text-ink-900">Đặt lịch hẹn thực địa</h3>
          {priceFormatted && (
            <span className="text-base font-bold text-accent-600">{priceFormatted}</span>
          )}
        </div>
        <p className="mt-1 text-xs text-ink-500">
          Chuyên viên Tây Đô Rental sẽ dẫn bạn đến tận nơi xem phòng, không thu bất kỳ khoản phí nào.
        </p>
      </div>

      {submitted ? (
        <div className="my-6 rounded-xl bg-emerald-50 p-4 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-600 text-white">
            <IconCheck className="h-6 w-6" />
          </div>
          <h4 className="mt-3 font-bold text-emerald-800">Đặt lịch thành công!</h4>
          <p className="mt-1 text-xs text-emerald-700">
            Chuyên viên khu vực Cần Thơ sẽ gọi lại cho bạn qua SĐT <strong>{phone}</strong> trong vòng 15 phút.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          {/* Honeypot chống bot ẩn */}
          <input
            type="text"
            name="website_url"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
          />

          <div>
            <label className="text-xs font-semibold text-ink-700">Họ và tên của bạn *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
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

          <div>
            <label className="text-xs font-semibold text-ink-700">Thời gian thuận tiện xem phòng</label>
            <select
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">Xem ngay hôm nay (sớm nhất)</option>
              <option value="Sáng mai (8h - 11h)">Sáng mai (8h - 11h)</option>
              <option value="Chiều mai (14h - 17h)">Chiều mai (14h - 17h)</option>
              <option value="Tối nay sau giờ làm (18h - 20h)">Tối nay (18h - 20h)</option>
              <option value="Cuối tuần thứ 7 / Chủ nhật">Cuối tuần thứ 7 / Chủ nhật</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-700">Ghi chú thêm (tùy chọn)</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Mình ở 2 người, có mang theo xe máy..."
              className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 py-3 text-sm font-bold text-white shadow-md transition hover:from-brand-700 hover:to-brand-800 disabled:opacity-50"
          >
            <IconCalendar className="h-4 w-4" />
            <span>{loading ? 'Đang gửi thông tin…' : 'Gửi yêu cầu xem phòng'}</span>
          </button>
        </form>
      )}

      {/* Cam kết & Hotline */}
      <div className="mt-4 flex flex-col gap-2 border-t border-ink-100 pt-3 text-xs text-ink-500">
        <div className="flex items-center gap-1.5 text-brand-700 font-medium">
          <IconShieldCheck className="h-4 w-4" />
          <span>Cam kết bảo mật thông tin cá nhân khách thuê</span>
        </div>
        <div className="flex items-center justify-between text-ink-700">
          <span>Hoặc gọi trực tiếp:</span>
          <a href="tel:0939123456" className="font-bold text-brand-700 hover:underline">
            📞 0939 123 456
          </a>
        </div>
      </div>
    </div>
  );
}
