import { useCallback, useEffect, useMemo, useState } from 'react';

import { useAuthContext } from '../contexts/auth-context';
import { useToast } from '../components/ui/toast';
import {
  type InternalListingDto,
  type ModerationDecisionInput,
  type ModerationLogDto,
  ApiError,
  getInternalListings,
  getModerationLogs,
  submitModerationDecision,
} from '../lib/api';
import {
  IconLock,
  IconSearch,
  IconSparkles,
} from '../components/ui/icons';

const DUAL_APPROVAL_THRESHOLD = 10_000_000_000; // 10 tỷ VND

const DUAL_APPROVER_CANDIDATES = [
  { id: '01910000-0256-7000-8000-000000000002', name: 'Trần Thị Quản Lý', role: 'Quản trị viên (Admin)', email: 'admin@taydo.local' },
  { id: '01910000-0256-7000-8000-000000000003', name: 'Lê Văn Kiểm Duyệt', role: 'Kiểm duyệt viên (Moderator)', email: 'moderator@taydo.local' },
  { id: '01910000-0256-7000-8000-000000000001', name: 'Nguyễn Hoàng Tổng Quản', role: 'Super Admin', email: 'superadmin@taydo.local' },
];

const REJECTION_CODES: { code: string; label: string }[] = [
  { code: 'WRONG_CATEGORY', label: 'Sai danh mục sản phẩm' },
  { code: 'WRONG_PRICE', label: 'Giá không hợp lệ / chứa SĐT trong giá' },
  { code: 'WRONG_LOCATION', label: 'Địa chỉ không khớp thực tế' },
  { code: 'LOW_QUALITY_PHOTOS', label: 'Ảnh mờ, dính watermark ngoài hoặc chứa SĐT' },
  { code: 'MISSING_DETAILS', label: 'Thiếu thông tin tiện ích, tiền cọc' },
  { code: 'SAFETY_VIOLATION', label: 'Không đạt tiêu chuẩn PCCC / Lối thoát hiểm' },
  { code: 'DUPLICATE', label: 'Tin trùng lặp tài sản' },
  { code: 'FRAUDULENT', label: 'Nghi ngờ gian lận / thông tin giả' },
  { code: 'OTHER', label: 'Lý do khác' },
];

function formatPrice(amount: number | null, unit: string): string {
  if (amount === null) return 'Thương lượng';
  const formatted = new Intl.NumberFormat('vi-VN').format(amount);
  const unitLabel: Record<string, string> = {
    PER_MONTH: '/tháng',
    PER_MONTH_PER_PERSON: '/người/tháng',
    TOTAL: 'VND',
    PER_M2: '/m²',
  };
  return `${formatted} đ${unitLabel[unit] ?? ''}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function categoryLabel(c: string): string {
  const map: Record<string, string> = {
    BOARDING_ROOM: 'Phòng trọ / KTX',
    APARTMENT_HOUSE: 'Căn hộ / Nhà nguyên căn',
    COMMERCIAL_SPACE: 'Mặt bằng kinh doanh',
    SALE_TRANSFER: 'Bán / Sang nhượng BĐS',
  };
  return map[c] ?? c;
}

function isSaleHighValue(listing: InternalListingDto): boolean {
  return (
    listing.listingType === 'SALE' &&
    listing.priceAmount !== null &&
    listing.priceAmount >= DUAL_APPROVAL_THRESHOLD
  );
}

// ─── Split-view Review Modal ──────────────────────────────────────────────────

interface SplitReviewModalProps {
  listing: InternalListingDto;
  onClose: () => void;
  onDecisionSuccess: () => void;
}

function SplitReviewModal({ listing, onClose, onDecisionSuccess }: SplitReviewModalProps) {
  const { user } = useAuthContext();

  // 5 Tiêu chuẩn kiểm duyệt thực địa
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    waterPressure: false,
    wifiSignal: false,
    fireSafety: false,
    priceVerified: false,
    locationSecured: false,
  });

  const checklistItems = [
    {
      id: 'waterPressure',
      title: '1. Áp lực nước & Thiết bị vệ sinh',
      desc: 'Nước máy sinh hoạt mạnh, vòi sen, lavabo, bồn cầu hoạt động tốt.',
    },
    {
      id: 'wifiSignal',
      title: '2. Sóng Wifi & Đường truyền mạng',
      desc: 'Tốc độ tối thiểu 30-50 Mbps, sóng ổn định tận trong phòng.',
    },
    {
      id: 'fireSafety',
      title: '3. An toàn PCCC & Lối thoát hiểm',
      desc: 'Có bình chữa cháy trang bị, chuông báo cháy, lối thoát nạn thông thoáng.',
    },
    {
      id: 'priceVerified',
      title: '4. Giá chuẩn chủ nhà & Tiền cọc',
      desc: 'Khớp đúng giá thỏa thuận chủ nhà, không thu phí môi giới vô lý.',
    },
    {
      id: 'locationSecured',
      title: '5. Tọa độ gốc vs Bán kính 150m (Luật 2)',
      desc: 'Tọa độ thật lưu PostGIS an toàn; tọa độ công khai đã làm lệch tâm 100-200m.',
    },
  ];

  const allChecked = Object.values(checklist).every(Boolean);

  const [logs, setLogs] = useState<ModerationLogDto[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  useEffect(() => {
    setLogsLoading(true);
    getModerationLogs(listing.id)
      .then(setLogs)
      .catch(() => { setLogs([]); })
      .finally(() => { setLogsLoading(false); });
  }, [listing.id]);

  // Decision state
  const [action, setAction] = useState<'APPROVE' | 'REJECT' | 'REQUEST_CHANGES'>('APPROVE');
  const [reasonCode, setReasonCode] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  // Luật cấm số 4: người thu thập nguồn không được tự duyệt tin của mình
  const isSelfApproval = user !== null && listing.createdByUserId === user.id;
  const needsDualApproval = isSaleHighValue(listing);
  const canApprove = !isSelfApproval;

  // Tự động tìm ứng viên duyệt thứ hai hợp lệ (khác user hiện tại và khác người tạo)
  const defaultSecondApprover = useMemo(() => {
    if (!needsDualApproval) return '';
    const candidate = DUAL_APPROVER_CANDIDATES.find(
      (c) => c.id !== user?.id && c.id !== listing.createdByUserId,
    );
    return candidate?.id ?? '';
  }, [needsDualApproval, user?.id, listing.createdByUserId]);

  const [secondApproverId, setSecondApproverId] = useState(defaultSecondApprover);

  useEffect(() => {
    if (defaultSecondApprover && !secondApproverId) {
      setSecondApproverId(defaultSecondApprover);
    }
  }, [defaultSecondApprover, secondApproverId]);

  const handleDecision = async () => {
    if (action === 'APPROVE') {
      if (!allChecked) {
        setDecisionError('Vui lòng tích chọn đủ 5 tiêu chuẩn thực địa (hoặc bấm "Đạt chuẩn tất cả") trước khi duyệt tin!');
        return;
      }
      if (needsDualApproval && !secondApproverId.trim()) {
        setDecisionError('BĐS chuyển nhượng ≥ 10 tỷ yêu cầu người duyệt thứ hai độc lập. Vui lòng chọn tài khoản kiểm duyệt!');
        return;
      }
    }
    if (action === 'REJECT' && !reasonCode) {
      setDecisionError('Vui lòng chọn lý do từ chối tin đăng!');
      return;
    }

    setSubmitting(true);
    setDecisionError(null);
    try {
      const payload: ModerationDecisionInput = {
        action,
        ...(note.trim() ? { note: note.trim() } : {}),
        ...(action === 'REJECT' && reasonCode ? { reasonCode } : {}),
        ...(action === 'APPROVE' && needsDualApproval && secondApproverId.trim()
          ? { secondApproverId: secondApproverId.trim() }
          : {}),
      };
      await submitModerationDecision(listing.id, payload);
      onDecisionSuccess();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'SELF_APPROVAL_FORBIDDEN') {
          setDecisionError('Vi phạm Luật 4: Bạn là người tạo tin này, không được phép tự duyệt!');
        } else if (err.code === 'DUAL_APPROVAL_REQUIRED') {
          setDecisionError('BĐS bán ≥ 10 tỷ yêu cầu Dual-Approval: Cần chọn người duyệt thứ hai hợp lệ!');
        } else {
          setDecisionError(err.message);
        }
      } else {
        setDecisionError('Đã có lỗi xảy ra khi gửi quyết định kiểm duyệt.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="relative flex h-[92vh] w-full max-w-6xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        {/* Modal Top Bar */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50 px-6">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold text-slate-500 bg-white border px-2 py-0.5 rounded">
              {listing.code}
            </span>
            <h2 className="text-sm font-bold text-slate-900 truncate max-w-md">
              {listing.title}
            </h2>
            {needsDualApproval && (
              <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                ⭐ Dual-Approval BĐS $\ge 10$ Tỷ
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Modal Body: Split-View 2 Cột */}
        <div className="grid flex-1 grid-cols-1 md:grid-cols-12 overflow-y-auto md:overflow-hidden">
          {/* CỘT TRÁI (7 Cột): Thông tin chi tiết, Ảnh, Tọa độ, Giá */}
          <div className="md:col-span-7 overflow-y-auto p-6 space-y-6 border-r border-slate-200 bg-slate-50/40">
            {/* Gallery Media Thực Địa */}
            <section className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Hình ảnh & Video thực địa khảo sát
                </h3>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  Đã strip EXIF GPS & Đóng dấu watermark
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((num) => (
                  <div key={num} className="relative aspect-video rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex flex-col items-center justify-center p-2 text-center">
                    <span className="text-slate-500 text-xs font-semibold">Ảnh khảo sát phòng {num}</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Xóa GPS • 1200x800 WebP</span>
                    <span className="absolute bottom-1 right-1 bg-black/60 text-[9px] text-white px-1.5 py-0.2 rounded font-mono">
                      TayDo Rental
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Thông số Bất Động Sản */}
            <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Hồ sơ Bất Động Sản
              </h3>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400">Danh mục:</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{categoryLabel(listing.propertyCategory)}</p>
                </div>
                <div>
                  <span className="text-slate-400">Giá niêm yết:</span>
                  <p className="text-sm font-bold text-emerald-700 mt-0.5">
                    {formatPrice(listing.priceAmount, listing.priceUnit)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Diện tích sử dụng:</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{listing.areaM2} m²</p>
                </div>
                <div>
                  <span className="text-slate-400">Tiền đặt cọc:</span>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {listing.depositAmount ? formatPrice(listing.depositAmount, 'TOTAL') : '1 tháng tiền phòng'}
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400">Địa chỉ công khai (Lệch tâm bảo mật 150m):</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{listing.publicAddress}</p>
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-400">Mô tả bài đăng:</span>
                <p className="mt-1 text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border leading-relaxed whitespace-pre-wrap">
                  {listing.description}
                </p>
              </div>
            </section>

            {/* Lịch sử Kiểm duyệt */}
            <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Nhật ký xét duyệt trước đó
              </h3>
              {logsLoading ? (
                <p className="text-xs text-slate-400">Đang tải nhật ký…</p>
              ) : logs.length === 0 ? (
                <p className="text-xs text-slate-400">Chưa có quyết định nào cho tin này.</p>
              ) : (
                <div className="space-y-2">
                  {logs.map((log) => (
                    <div key={log.id} className="text-xs border-b pb-2 last:border-0">
                      <div className="flex justify-between">
                        <span className="font-bold text-slate-800">{log.action}</span>
                        <span className="text-slate-400 text-[11px]">{formatDate(log.createdAt)}</span>
                      </div>
                      {log.note && <p className="text-slate-600 mt-0.5">{log.note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* CỘT PHẢI (5 Cột): Checklist Thực Địa & Dual-Approval & Form Quyết Định */}
          <div className="md:col-span-5 overflow-y-auto p-6 space-y-6 bg-white">
            {/* Dual-Approval 2-Step Progress (Nếu tin >= 10 tỷ) */}
            {needsDualApproval && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs mb-3">
                  <IconSparkles />
                  Quy trình Dual-Approval BĐS $\ge 10$ Tỷ (Bắt buộc 2 người duyệt)
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 text-center bg-emerald-600 text-white py-1.5 px-2 rounded-lg text-xs font-semibold">
                    1. Duyệt cấp 1 (Bạn)
                  </div>
                  <span className="text-amber-600 font-bold">→</span>
                  <div className="flex-1 text-center bg-white border border-amber-300 text-amber-900 py-1.5 px-2 rounded-lg text-xs font-semibold">
                    2. Duyệt cấp 2 (Admin)
                  </div>
                </div>
                <p className="text-[11px] text-amber-800 mt-2">
                  Tin này sẽ không xuất hiện công khai trên trang web nếu chưa có chữ ký xác nhận của người duyệt thứ hai.
                </p>
              </div>
            )}

            {/* Cảnh báo Luật 4 nếu người dùng tự duyệt */}
            {isSelfApproval && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-4">
                <div className="flex items-center gap-2 text-rose-900 font-bold text-xs">
                  <IconLock />
                  Chặn Tự Duyệt (Tuân thủ Hiến pháp Luật 4)
                </div>
                <p className="text-xs text-rose-800 mt-1">
                  Bạn là người đã nhập tin này. Hệ thống cấm tuyệt đối người thu thập tự duyệt tin của chính mình để tránh gian lận nguồn hàng. Vui lòng chuyển cho Kiểm duyệt viên khác.
                </p>
              </div>
            )}

            {/* Checklist 5 Tiêu chuẩn Xác Minh Thực Địa */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Checklist thẩm định thực địa (5/5)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const allTrue: Record<string, boolean> = {};
                    checklistItems.forEach((item) => { allTrue[item.id] = true; });
                    setChecklist(allTrue);
                  }}
                  className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 transition cursor-pointer"
                >
                  ✓ Đạt chuẩn tất cả (1-Click)
                </button>
              </div>

              <div className="space-y-2">
                {checklistItems.map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border transition cursor-pointer ${
                      checklist[item.id]
                        ? 'border-emerald-300 bg-emerald-50/40 text-emerald-950'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checklist[item.id] ?? false}
                      onChange={(e) => {
                        setChecklist((prev) => ({ ...prev, [item.id]: e.target.checked }));
                      }}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold">{item.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </section>

            {/* Form Hành Động */}
            <section className="space-y-4 border-t pt-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Quyết định xử lý
              </h3>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => { setAction('APPROVE'); }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    action === 'APPROVE'
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  ✓ Duyệt tin
                </button>
                <button
                  type="button"
                  onClick={() => { setAction('REJECT'); }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    action === 'REJECT'
                      ? 'bg-rose-700 text-white border-rose-700 shadow-sm'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  ✕ Từ chối
                </button>
                <button
                  type="button"
                  onClick={() => { setAction('REQUEST_CHANGES'); }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    action === 'REQUEST_CHANGES'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  ↩ Sửa lại
                </button>
              </div>

              {action === 'REJECT' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lý do từ chối (*)
                  </label>
                  <select
                    value={reasonCode}
                    onChange={(e) => { setReasonCode(e.target.value); }}
                    className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-emerald-600 cursor-pointer"
                  >
                    <option value="">— Chọn lý do từ chối —</option>
                    {REJECTION_CODES.map((r) => (
                      <option key={r.code} value={r.code}>{r.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {action === 'APPROVE' && needsDualApproval && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <span>⭐ Yêu cầu Dual-Approval (BĐS bán ≥ 10 tỷ)</span>
                  </div>
                  <p className="text-[11px] text-amber-700 leading-relaxed">
                    Theo Luật 4, giao dịch chuyển nhượng lớn bắt buộc phải có chữ ký duyệt của người thứ hai độc lập.
                  </p>
                  <label className="block text-xs font-semibold text-slate-700">
                    Chọn Người Duyệt Thứ Hai (*)
                  </label>
                  <select
                    value={secondApproverId}
                    onChange={(e) => setSecondApproverId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-medium outline-none focus:border-emerald-600 cursor-pointer"
                  >
                    <option value="">— Chọn tài khoản duyệt chéo độc lập —</option>
                    {DUAL_APPROVER_CANDIDATES
                      .filter((c) => c.id !== user?.id && c.id !== listing.createdByUserId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.role} - {c.email})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ghi chú thẩm định nội bộ
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => { setNote(e.target.value); }}
                  placeholder="Ghi nhận tình trạng nhà trọ, lưu ý cho telesale…"
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-emerald-600"
                />
              </div>

              {decisionError && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                  {decisionError}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={submitting || !canApprove}
                  onClick={() => { void handleDecision(); }}
                  className="flex-1 py-2.5 rounded-lg bg-emerald-700 text-xs font-bold text-white shadow hover:bg-emerald-800 disabled:opacity-40 transition cursor-pointer"
                >
                  {submitting ? 'Đang lưu…' : 'Xác nhận Quyết Định'}
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Moderation Queue Page ───────────────────────────────────────────────

export function ModerationQueuePage() {
  const { showToast } = useToast();
  const [allListings, setAllListings] = useState<InternalListingDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'PENDING_REVIEW' | 'ALL' | 'PUBLISHED' | 'REJECTED'>('PENDING_REVIEW');
  const [search, setSearch] = useState('');
  const [selectedListing, setSelectedListing] = useState<InternalListingDto | null>(null);

  const loadListings = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      setError(null);
      const res = await getInternalListings({
        pageSize: 100,
      });
      setAllListings(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách kiểm duyệt');
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  // Lọc tức thì trên RAM khi click tab (0ms delay)
  const filtered = useMemo(() => {
    let rows = allListings;
    if (statusFilter !== 'ALL') {
      rows = rows.filter((l) => l.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.code.toLowerCase().includes(q) ||
          l.publicAddress.toLowerCase().includes(q),
      );
    }
    return rows;
  }, [allListings, statusFilter, search]);

  const pendingCount = allListings.filter((l) => l.status === 'PENDING_REVIEW').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Hàng đợi Kiểm duyệt Tin đăng (Moderation Queue)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Quy trình thẩm định 5 tiêu chuẩn thực địa, bảo vệ thông tin chủ nhà và quy tắc 2 người duyệt với BĐS $\ge 10$ Tỷ.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-bold text-amber-900">
            {pendingCount} tin đang chờ duyệt
          </span>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex gap-1 bg-slate-100 p-1 rounded-lg w-full sm:w-auto">
          {[
            { id: 'PENDING_REVIEW', label: 'Chờ duyệt' },
            { id: 'ALL', label: 'Tất cả tin' },
            { id: 'PUBLISHED', label: 'Đã xuất bản' },
            { id: 'REJECTED', label: 'Từ chối' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setStatusFilter(tab.id as typeof statusFilter); }}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <IconSearch />
          </span>
          <input
            type="text"
            placeholder="Tìm theo tiêu đề, mã tin..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); }}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>
      </div>

      {/* Table List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500">Đang tải danh sách tin...</div>
        ) : error ? (
          <div className="p-12 text-center text-xs text-rose-600">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">Không tìm thấy tin đăng nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Mã / Tiêu đề tin đăng</th>
                  <th className="px-4 py-3 font-semibold">Danh mục</th>
                  <th className="px-4 py-3 font-semibold">Giá niêm yết</th>
                  <th className="px-4 py-3 font-semibold">Khu vực Cần Thơ</th>
                  <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filtered.map((item) => {
                  const isHighVal = isSaleHighValue(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-4 py-3 max-w-sm">
                        <div className="font-semibold text-slate-900 truncate">{item.title}</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-[10px] text-slate-400">{item.code}</span>
                          {isHighVal && (
                            <span className="rounded bg-amber-100 text-amber-800 text-[9px] font-bold px-1.5 py-0.2">
                              Dual-Approval
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {categoryLabel(item.propertyCategory)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700">
                        {formatPrice(item.priceAmount, item.priceUnit)}
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-slate-600">
                        {item.publicAddress}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            item.status === 'PENDING_REVIEW'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : item.status === 'PUBLISHED'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {item.status === 'PENDING_REVIEW'
                            ? 'Chờ duyệt'
                            : item.status === 'PUBLISHED'
                              ? 'Đã đăng'
                              : 'Từ chối'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => { setSelectedListing(item); }}
                          className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
                        >
                          Thẩm định (Split-view)
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Split-View khi bấm thẩm định */}
      {selectedListing && (
        <SplitReviewModal
          listing={selectedListing}
          onClose={() => { setSelectedListing(null); }}
          onDecisionSuccess={() => {
            showToast({
              type: 'success',
              title: 'Cập nhật thành công',
              message: 'Hồ sơ kiểm duyệt đã được lưu và cập nhật trạng thái.',
            });
            void loadListings(true);
          }}
        />
      )}
    </div>
  );
}
