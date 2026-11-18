'use client';

import { useState } from 'react';
import Link from 'next/link';
import { lookupPublicLeadApi, type PublicLeadLookupResult } from '../../lib/api';
import { IconShieldCheck } from '../../components/icons';
import { CheckCircle2, Clock, FileSearch, ShieldAlert } from 'lucide-react';

const STATUS_TEXT: Record<string, { title: string; desc: string; badge: string; step: number }> = {
  NEW: {
    title: 'Đang xếp lịch tư vấn',
    desc: 'Hệ thống đã tiếp nhận yêu cầu. Chuyên viên khu vực Cần Thơ đang phân công nhân sự gọi lại hỗ trợ bạn.',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    step: 1,
  },
  CLAIMED: {
    title: 'Chuyên viên đã tiếp nhận',
    desc: 'Chuyên viên quản lý khu vực đã nhận thông tin và sẽ gọi điện/nhắn Zalo cho bạn trong ít phút.',
    badge: 'bg-blue-100 text-blue-900 border-blue-300',
    step: 2,
  },
  CONTACTED: {
    title: 'Đang trao đổi nhu cầu',
    desc: 'Chuyên viên đang trao đổi chi tiết về căn phòng và thống nhất thời gian xem phòng thuận tiện nhất cho bạn.',
    badge: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    step: 2,
  },
  VIEWING_SCHEDULED: {
    title: 'Đã xếp lịch xem thực địa',
    desc: 'Lịch hẹn xem phòng đã được xác nhận với chủ nhà. Chuyên viên sẽ đón bạn tại điểm hẹn Cần Thơ.',
    badge: 'bg-purple-100 text-purple-900 border-purple-300',
    step: 3,
  },
  VIEWING_DONE: {
    title: 'Đã hoàn thành xem phòng',
    desc: 'Buổi xem phòng đã hoàn tất. Bạn có thể chốt giữ phòng hoặc yêu cầu xem thêm các phòng khác quanh khu vực.',
    badge: 'bg-teal-100 text-teal-900 border-teal-300',
    step: 4,
  },
  CLOSED_WON: {
    title: 'Giao dịch thành công',
    desc: 'Chúc mừng bạn đã tìm được căn phòng ưng ý tại Tây Đô! Chúc bạn có thời gian lưu trú vui vẻ.',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    step: 4,
  },
  CLOSED_LOST: {
    title: 'Yêu cầu đã kết thúc',
    desc: 'Cảm ơn bạn đã quan tâm. Hãy liên hệ hotline nếu bạn cần tìm phòng trọ hoặc căn hộ khác.',
    badge: 'bg-slate-100 text-slate-700 border-slate-300',
    step: 4,
  },
};

const TIMELINE_STEPS = [
  { step: 1, label: 'Tiếp nhận yêu cầu', desc: 'Đã vào hàng đợi hệ thống' },
  { step: 2, label: 'Chuyên viên liên hệ', desc: 'Tư vấn nhu cầu & xếp lịch' },
  { step: 3, label: 'Khảo sát thực địa', desc: 'Đón xem phòng trực tiếp' },
  { step: 4, label: 'Hoàn tất & Ký HĐ', desc: 'Nhận phòng & kiểm tra PCCC' },
];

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
  const currentStep = statusInfo?.step ?? 1;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 border border-emerald-300/60 px-3.5 py-1 text-xs font-extrabold text-emerald-900 uppercase tracking-wider">
          <FileSearch className="h-3.5 w-3.5 text-emerald-700" />
          Minh bạch tiến độ phục vụ
        </span>
        <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          Tra cứu tiến độ lịch hẹn xem phòng & Ký gửi
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-500 max-w-xl mx-auto leading-relaxed">
          Nhập <strong>Mã yêu cầu</strong> (dạng <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold text-slate-800">LD-YYMMDD-XXXX</code>) và <strong>4 số cuối số điện thoại</strong> bạn đã đăng ký để kiểm tra trạng thái xử lý thực tế.
        </p>
      </div>

      {/* Form Tra Cứu */}
      <div className="mt-8 rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm">
        <form onSubmit={handleLookup} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mã yêu cầu (Lead Code) *
              </label>
              <input
                type="text"
                required
                placeholder="Ví dụ: LD-261117-K8MN"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs font-bold text-slate-900 uppercase placeholder:normal-case placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                4 số cuối số điện thoại *
              </label>
              <input
                type="text"
                required
                maxLength={4}
                pattern="\d{4}"
                placeholder="Ví dụ: 4567"
                value={phoneLast4}
                onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-emerald-800/20 hover:from-emerald-800 hover:to-teal-900 transition disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            <Clock className="h-4 w-4" />
            <span>{loading ? 'Đang tra cứu dữ liệu…' : 'Kiểm tra trạng thái hồ sơ ngay'}</span>
          </button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-slate-400 border-t border-slate-100 pt-3">
          <IconShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>Cam kết bảo mật: Hệ thống tuyệt đối không hiển thị SĐT hoặc địa chỉ đầy đủ (Luật 5)</span>
        </div>
      </div>

      {/* Result Display with Visual Stepper */}
      {searched && (
        <div className="mt-8 animate-in fade-in-50 duration-200">
          {result ? (
            <div className="rounded-3xl border border-emerald-200/90 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                      {result.code}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Gửi lúc: {new Date(result.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-black text-slate-900">
                    {statusInfo?.title ?? 'Đang xử lý'}
                  </h3>
                </div>

                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-extrabold self-start sm:self-center ${
                    statusInfo?.badge ?? 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {result.status}
                </span>
              </div>

              {/* Progress Stepper Timeline */}
              <div className="py-6 border-b border-slate-100">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-4">
                  Tiến độ quy trình phục vụ:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {TIMELINE_STEPS.map((s) => {
                    const isPassed = s.step < currentStep;
                    const isCurrent = s.step === currentStep;
                    return (
                      <div
                        key={s.step}
                        className={`rounded-2xl p-3 border transition ${
                          isCurrent
                            ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-600/20'
                            : isPassed
                            ? 'border-emerald-200 bg-emerald-50/30'
                            : 'border-slate-100 bg-slate-50/50 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          {isPassed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          ) : isCurrent ? (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-700 text-[10px] font-bold text-white shrink-0 animate-pulse">
                              {s.step}
                            </span>
                          ) : (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-500 shrink-0">
                              {s.step}
                            </span>
                          )}
                          <span className={`text-xs font-bold truncate ${isCurrent ? 'text-emerald-950' : 'text-slate-800'}`}>
                            {s.label}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 line-clamp-1">{s.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                  {statusInfo?.desc ?? 'Chuyên viên đang tiếp tục xử lý yêu cầu của bạn.'}
                </p>

                {result.listingTitle && (
                  <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Căn phòng bạn đang quan tâm:
                    </p>
                    <p className="mt-1 font-bold text-slate-900 text-xs sm:text-sm">
                      {result.listingTitle}
                    </p>
                    {result.listingSlug && (
                      <Link
                        href={`/phong-tro/${result.listingSlug}`}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900 hover:underline"
                      >
                        Xem lại hình ảnh & thông số căn phòng →
                      </Link>
                    )}
                  </div>
                )}

                {result.desiredViewingAt && (
                  <div className="flex items-center gap-2 rounded-xl bg-purple-50 p-3 text-xs text-purple-900 border border-purple-200/60 font-semibold">
                    <Clock className="h-4 w-4 text-purple-700 shrink-0" />
                    <span>
                      Lịch hẹn dự kiến đã chốt: <strong>{new Date(result.desiredViewingAt).toLocaleString('vi-VN')}</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-rose-200 bg-rose-50/80 p-6 sm:p-8 text-center text-rose-900">
              <ShieldAlert className="h-8 w-8 text-rose-600 mx-auto mb-2" />
              <p className="font-extrabold text-sm sm:text-base">Không tìm thấy yêu cầu nào trùng khớp</p>
              <p className="mt-1 text-xs text-rose-700 max-w-md mx-auto">
                Vui lòng kiểm tra lại chính xác <strong>Mã yêu cầu (LD-...)</strong> và <strong>4 số cuối số điện thoại</strong> bạn đã cung cấp khi đặt lịch hẹn.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
