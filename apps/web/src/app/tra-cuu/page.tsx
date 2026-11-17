'use client';

import { useState } from 'react';
import Link from 'next/link';
import { lookupPublicLeadApi, type PublicLeadLookupResult } from '../../lib/api';
import { IconCheck, IconShieldCheck } from '../../components/icons';

const STATUS_TEXT: Record<string, { title: string; desc: string; badge: string }> = {
  NEW: {
    title: 'Đang xếp lịch tư vấn',
    desc: 'Hệ thống đã nhận yêu cầu. Chuyên viên khu vực Cần Thơ đang phân công người liên hệ hỗ trợ bạn.',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  CLAIMED: {
    title: 'Chuyên viên đã tiếp nhận',
    desc: 'Chuyên viên quản lý khu vực đã nhận thông tin và sẽ gọi điện/nhắn Zalo cho bạn trong ít phút.',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  CONTACTED: {
    title: 'Đang trao đổi nhu cầu',
    desc: 'Chuyên viên đang trao đổi chi tiết về căn phòng và thống nhất thời gian xem phòng thuận tiện nhất cho bạn.',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  VIEWING_SCHEDULED: {
    title: 'Đã xếp lịch xem thực địa',
    desc: 'Lịch hẹn xem phòng đã được xác nhận với chủ nhà. Chuyên viên sẽ đón bạn tại điểm hẹn.',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
  },
  VIEWING_DONE: {
    title: 'Đã hoàn thành xem phòng',
    desc: 'Buổi xem phòng đã hoàn tất. Bạn có thể chốt giữ phòng hoặc yêu cầu xem thêm các phòng khác quanh khu vực.',
    badge: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  },
  CLOSED_WON: {
    title: 'Giao dịch thành công',
    desc: 'Chúc mừng bạn đã tìm được căn phòng ưng ý tại Tây Đô! Chúc bạn có thời gian lưu trú vui vẻ.',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  CLOSED_LOST: {
    title: 'Yêu cầu đã kết thúc',
    desc: 'Cảm ơn bạn đã quan tâm. Hãy liên hệ hotline nếu bạn cần tìm phòng trọ hoặc căn hộ khác.',
    badge: 'bg-gray-100 text-gray-700 border-gray-200',
  },
};

export default function TraCuuLeadPage() {
  const [code, setCode] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [result, setResult] = useState<PublicLeadLookupResult | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !phoneLast4) return;

    setLoading(true);
    setSearched(true);
    const data = await lookupPublicLeadApi(code, phoneLast4);
    setResult(data);
    setLoading(false);
  };

  const statusInfo = result?.status ? STATUS_TEXT[result.status] : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <span className="inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          Minh bạch tiến độ phục vụ
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-ink-900">Tra cứu tiến độ yêu cầu xem phòng</h1>
        <p className="mt-2 text-sm text-ink-600">
          Nhập mã yêu cầu (dạng <strong>LD-YYMMDD-XXXX</strong>) được cấp khi bạn gửi form và 4 số cuối số điện thoại để kiểm tra trạng thái thực tế.
        </p>
      </div>

      {/* Form Tra Cứu */}
      <div className="mt-8 rounded-2xl border border-ink-200 bg-white p-6 shadow-card">
        <form onSubmit={handleLookup} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-700">
              Mã yêu cầu (Lead Code) *
            </label>
            <input
              type="text"
              required
              placeholder="Ví dụ: LD-261117-K8MN"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-4 py-2.5 font-mono text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-700">
              4 số cuối số điện thoại của bạn *
            </label>
            <input
              type="text"
              required
              maxLength={4}
              pattern="\d{4}"
              placeholder="Ví dụ: 4567"
              value={phoneLast4}
              onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, ''))}
              className="mt-1 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-4 py-2.5 font-mono text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 py-3 text-sm font-bold text-white shadow-md transition hover:from-brand-700 hover:to-brand-800 disabled:opacity-50"
          >
            {loading ? 'Đang tra cứu dữ liệu…' : 'Tra cứu tiến độ'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-ink-500">
          <IconShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Cam kết bảo mật: Hệ thống không hiển thị số điện thoại hoặc địa chỉ cá nhân</span>
        </div>
      </div>

      {/* Result Display */}
      {searched && (
        <div className="mt-6">
          {result ? (
            <div className="rounded-2xl border border-brand-200 bg-white p-6 shadow-card">
              <div className="flex items-start justify-between border-b border-ink-100 pb-4">
                <div>
                  <span className="font-mono text-xs font-bold text-brand-700">{result.code}</span>
                  <h3 className="mt-1 text-lg font-bold text-ink-900">
                    {statusInfo?.title ?? 'Đang xử lý'}
                  </h3>
                  <p className="mt-1 text-xs text-ink-500">
                    Thời gian gửi: {new Date(result.createdAt).toLocaleString('vi-VN')}
                  </p>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${
                    statusInfo?.badge ?? 'bg-ink-100 text-ink-700 border-ink-200'
                  }`}
                >
                  {result.status}
                </span>
              </div>

              <p className="mt-4 text-sm text-ink-700">
                {statusInfo?.desc ?? 'Chuyên viên đang tiếp tục xử lý yêu cầu của bạn.'}
              </p>

              {result.listingTitle && (
                <div className="mt-4 rounded-xl bg-ink-50 p-4">
                  <p className="text-xs font-semibold text-ink-500">Căn phòng quan tâm:</p>
                  <p className="mt-1 font-semibold text-ink-900">{result.listingTitle}</p>
                  {result.listingSlug && (
                    <Link
                      href={`/phong-tro/${result.listingSlug}`}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
                    >
                      Xem lại chi tiết căn phòng →
                    </Link>
                  )}
                </div>
              )}

              {result.desiredViewingAt && (
                <div className="mt-3 flex items-center gap-2 text-xs text-purple-700">
                  <IconCheck className="h-4 w-4 text-purple-600" />
                  <span>
                    Lịch hẹn dự kiến: {new Date(result.desiredViewingAt).toLocaleString('vi-VN')}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-800">
              <p className="font-bold">Không tìm thấy yêu cầu phù hợp</p>
              <p className="mt-1 text-xs text-rose-700">
                Vui lòng kiểm tra lại chính xác Mã yêu cầu và 4 số cuối số điện thoại bạn đã đăng ký.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
