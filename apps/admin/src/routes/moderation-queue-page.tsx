/**
 * Hàng đợi kiểm duyệt tin đăng (Moderation Queue).
 *
 * Phân quyền:
 *  - Chỉ hiển thị cho MODERATOR / ADMIN / SUPER_ADMIN.
 *
 * Luật cấm số 4 (AGENTS.md):
 *  - Nút APPROVE bị vô hiệu hoá nếu `actor.id === listing.createdByUserId`.
 *  - Tin bán (SALE_TRANSFER) giá ≥ 10 tỷ cần Dual-Approval.
 *  - Mọi logic này được cưỡng chế cứng ở tầng Service (backend); UI chỉ thể hiện trực quan để
 *    hỗ trợ người dùng, không là biện pháp bảo mật duy nhất.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuthContext } from '../contexts/auth-context';
import {
  type InternalListingDto,
  type ModerationDecisionInput,
  type ModerationLogDto,
  ApiError,
  getModerationLogs,
  getInternalListings,
  getInternalListing,
  submitModerationDecision,
} from '../lib/api';

// ─── Constants ────────────────────────────────────────────────────────────────

const DUAL_APPROVAL_THRESHOLD = 10_000_000_000; // 10 tỷ VND

const REJECTION_CODES: { code: string; label: string }[] = [
  { code: 'WRONG_CATEGORY', label: 'Sai danh mục' },
  { code: 'WRONG_PRICE', label: 'Giá không hợp lệ' },
  { code: 'WRONG_LOCATION', label: 'Địa chỉ không khớp' },
  { code: 'LOW_QUALITY_PHOTOS', label: 'Ảnh chất lượng thấp / thiếu ảnh' },
  { code: 'MISSING_DETAILS', label: 'Thiếu thông tin chi tiết' },
  { code: 'DUPLICATE', label: 'Tin trùng lặp' },
  { code: 'FRAUDULENT', label: 'Nghi ngờ gian lận' },
  { code: 'OTHER', label: 'Lý do khác' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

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
  return new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function statusLabel(s: string): { text: string; cls: string } {
  const map: Record<string, { text: string; cls: string }> = {
    DRAFT: { text: 'Nháp', cls: 'bg-ink-100 text-ink-700' },
    PENDING_REVIEW: { text: 'Chờ duyệt', cls: 'bg-amber-100 text-amber-800' },
    PUBLISHED: { text: 'Đã đăng', cls: 'bg-green-100 text-green-800' },
    REJECTED: { text: 'Từ chối', cls: 'bg-red-100 text-red-800' },
    NEEDS_VERIFICATION: { text: 'Cần xác minh', cls: 'bg-orange-100 text-orange-800' },
    PAUSED: { text: 'Tạm dừng', cls: 'bg-ink-100 text-ink-700' },
    RENTED_SOLD: { text: 'Đã cho thuê/bán', cls: 'bg-blue-100 text-blue-800' },
    ARCHIVED: { text: 'Đã lưu trữ', cls: 'bg-ink-200 text-ink-500' },
  };
  return map[s] ?? { text: s, cls: 'bg-ink-100 text-ink-700' };
}

function categoryLabel(c: string): string {
  const map: Record<string, string> = {
    BOARDING_ROOM: 'Phòng trọ',
    APARTMENT_HOUSE: 'Căn hộ / Nhà nguyên căn',
    COMMERCIAL_SPACE: 'Mặt bằng thương mại',
    SALE_TRANSFER: 'Mua bán BĐS',
  };
  return map[c] ?? c;
}

function isSaleHighValue(listing: InternalListingDto): boolean {
  return (
    listing.listingType === 'SALE' &&
    listing.propertyCategory === 'SALE_TRANSFER' &&
    listing.priceAmount !== null &&
    listing.priceAmount >= DUAL_APPROVAL_THRESHOLD
  );
}

// ─── Checklist Item ───────────────────────────────────────────────────────────

interface ChecklistItemProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (id: string, checked: boolean) => void;
}

function ChecklistItem({ id, label, checked, onChange }: ChecklistItemProps) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-card px-3 py-2 hover:bg-ink-50">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded border-ink-300 accent-brand-600"
        checked={checked}
        onChange={(e) => { onChange(id, e.target.checked); }}
      />
      <span className="text-sm text-ink-800">{label}</span>
    </label>
  );
}

// ─── Moderation Log Row ───────────────────────────────────────────────────────

function LogRow({ log }: { log: ModerationLogDto }) {
  const actionStyles: Record<string, string> = {
    APPROVE: 'text-green-700',
    REJECT: 'text-red-700',
    SUBMIT: 'text-blue-700',
    REQUEST_CHANGES: 'text-amber-700',
    UNPUBLISH: 'text-orange-700',
  };
  const cls = actionStyles[log.action] ?? 'text-ink-700';
  return (
    <div className="flex items-start gap-3 border-b border-ink-100 py-2 last:border-0">
      <span className={`mt-0.5 text-xs font-semibold uppercase tracking-wide ${cls}`}>
        {log.action}
      </span>
      <div className="min-w-0 flex-1">
        {log.note ? <p className="truncate text-sm text-ink-800">{log.note}</p> : null}
        {log.reasonCode ? (
          <p className="text-xs text-ink-500">Mã lý do: {log.reasonCode}</p>
        ) : null}
        <p className="text-xs text-ink-400">{formatDate(log.createdAt)}</p>
      </div>
      <span className="shrink-0 text-xs text-ink-400">
        {log.fromStatus ?? '—'} → {log.toStatus}
      </span>
    </div>
  );
}

// ─── Listing Detail Panel ─────────────────────────────────────────────────────

interface DetailPanelProps {
  listing: InternalListingDto;
  onClose: () => void;
  onDecisionSuccess: () => void;
}

function DetailPanel({ listing, onClose, onDecisionSuccess }: DetailPanelProps) {
  const { user } = useAuthContext();

  // Checklist state
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    photos: false,
    price: false,
    address: false,
    description: false,
    category: false,
  });
  const checklistItems = [
    { id: 'photos', label: 'Ảnh đủ chất lượng, không che mặt/biển số nhạy cảm, watermark đúng' },
    { id: 'price', label: 'Giá hợp lệ, không để số điện thoại trong mô tả giá' },
    { id: 'address', label: 'Địa chỉ hiển thị đúng cấp phường/đường (không có số nhà cụ thể)' },
    { id: 'description', label: 'Mô tả không chứa SĐT, link ngoài, nội dung vi phạm' },
    { id: 'category', label: 'Danh mục và loại hình giao dịch chính xác' },
  ];
  const allChecked = Object.values(checklist).every(Boolean);

  // Moderation logs
  const [logs, setLogs] = useState<ModerationLogDto[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  useEffect(() => {
    setLogsLoading(true);
    getModerationLogs(listing.id)
      .then(setLogs)
      .catch(() => { setLogs([]); })
      .finally(() => { setLogsLoading(false); });
  }, [listing.id]);

  // Decision form
  const [action, setAction] = useState<'APPROVE' | 'REJECT' | 'REQUEST_CHANGES' | null>(null);
  const [reasonCode, setReasonCode] = useState('');
  const [note, setNote] = useState('');
  const [secondApproverId, setSecondApproverId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  // Luật cấm số 4: người tạo tin không được tự duyệt
  const isSelfApproval = user !== null && listing.createdByUserId === user.id;
  const needsDualApproval = isSaleHighValue(listing);

  const canApprove = !isSelfApproval;

  const handleDecision = async () => {
    if (action === null) return;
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
          setDecisionError('Bạn là người tạo tin này — không thể tự duyệt (Luật 4).');
        } else if (err.code === 'DUAL_APPROVAL_REQUIRED') {
          setDecisionError('Tin bán ≥ 10 tỷ cần có người duyệt thứ hai khác bạn.');
        } else {
          setDecisionError(err.message);
        }
      } else {
        setDecisionError('Đã có lỗi xảy ra. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const { text: stText, cls: stCls } = statusLabel(listing.status);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-ink-900/40 backdrop-blur-sm">
      <div className="relative flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink-100 bg-white px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${stCls}`}>
                {stText}
              </span>
              <span className="text-xs text-ink-500">{listing.code}</span>
            </div>
            <h2 className="mt-1 truncate text-base font-semibold">{listing.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="ml-4 shrink-0 rounded-card p-1.5 hover:bg-ink-100"
            aria-label="Đóng"
          >
            <svg className="h-5 w-5 text-ink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-5 px-5 py-5">
          {/* Thông tin cơ bản */}
          <section>
            <h3 className="mb-3 text-sm font-semibold text-ink-700">Thông tin tin đăng</h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-ink-500">Danh mục</dt>
              <dd className="font-medium">{categoryLabel(listing.propertyCategory)}</dd>

              <dt className="text-ink-500">Loại hình</dt>
              <dd className="font-medium">{listing.listingType === 'RENT' ? 'Cho thuê' : 'Mua bán'}</dd>

              <dt className="text-ink-500">Giá</dt>
              <dd className="font-medium text-brand-700">
                {formatPrice(listing.priceAmount, listing.priceUnit)}
                {needsDualApproval && (
                  <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    ⚠ Dual-Approval
                  </span>
                )}
              </dd>

              <dt className="text-ink-500">Diện tích</dt>
              <dd className="font-medium">{listing.areaM2} m²</dd>

              <dt className="text-ink-500">Địa chỉ hiển thị</dt>
              <dd className="font-medium">{listing.publicAddress}</dd>

              <dt className="text-ink-500">Phường/Quận</dt>
              <dd className="font-medium">
                {listing.ward?.name ?? '—'} · {listing.district.name} · {listing.province.name}
              </dd>

              <dt className="text-ink-500">Tạo lúc</dt>
              <dd className="font-medium">{formatDate(listing.createdAt)}</dd>

              <dt className="text-ink-500">Người tạo</dt>
              <dd className="font-medium">
                {listing.createdByUserId ?? '—'}
                {isSelfApproval && (
                  <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                    Chính bạn
                  </span>
                )}
              </dd>
            </dl>
          </section>

          {/* Mô tả */}
          <section>
            <h3 className="mb-2 text-sm font-semibold text-ink-700">Mô tả</h3>
            <p className="whitespace-pre-wrap rounded-card bg-ink-50 px-4 py-3 text-sm text-ink-800 leading-relaxed">
              {listing.description}
            </p>
          </section>

          {/* Checklist kiểm duyệt */}
          <section>
            <h3 className="mb-2 text-sm font-semibold text-ink-700">Checklist kiểm duyệt</h3>
            <div className="rounded-card border border-ink-100 bg-white">
              {checklistItems.map((item) => (
                <ChecklistItem
                  key={item.id}
                  id={item.id}
                  label={item.label}
                  checked={checklist[item.id] ?? false}
                  onChange={(id, checked) => {
                    setChecklist((prev) => ({ ...prev, [id]: checked }));
                  }}
                />
              ))}
            </div>
            {!allChecked && (
              <p className="mt-2 text-xs text-amber-700">
                ⚠ Hãy đánh dấu tất cả mục checklist trước khi duyệt hoặc từ chối.
              </p>
            )}
          </section>

          {/* Cảnh báo tự duyệt */}
          {isSelfApproval && (
            <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <strong>Luật 4 — Cấm tự duyệt:</strong> Bạn là người tạo tin này. Nút Duyệt bị vô
              hiệu hoá. Yêu cầu kiểm duyệt viên khác xử lý.
            </div>
          )}

          {/* Cảnh báo Dual-Approval */}
          {needsDualApproval && (
            <div className="rounded-card border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <strong>Dual-Approval bắt buộc:</strong> Tin bán BĐS giá ≥ 10 tỷ VND cần hai người
              duyệt khác nhau. Nhập ID người duyệt thứ hai bên dưới.
            </div>
          )}

          {/* Form quyết định */}
          {listing.status === 'PENDING_REVIEW' || listing.status === 'NEEDS_VERIFICATION' ? (
            <section>
              <h3 className="mb-3 text-sm font-semibold text-ink-700">Quyết định kiểm duyệt</h3>

              {/* Action selector */}
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={!canApprove || !allChecked}
                  onClick={() => { setAction('APPROVE'); }}
                  className={`rounded-card border px-4 py-2 text-sm font-semibold transition ${
                    action === 'APPROVE'
                      ? 'border-green-600 bg-green-600 text-white'
                      : canApprove && allChecked
                        ? 'border-green-600 text-green-700 hover:bg-green-50'
                        : 'cursor-not-allowed border-ink-200 text-ink-400'
                  }`}
                >
                  ✓ Duyệt
                </button>
                <button
                  disabled={!allChecked}
                  onClick={() => { setAction('REJECT'); }}
                  className={`rounded-card border px-4 py-2 text-sm font-semibold transition ${
                    action === 'REJECT'
                      ? 'border-red-600 bg-red-600 text-white'
                      : allChecked
                        ? 'border-red-600 text-red-700 hover:bg-red-50'
                        : 'cursor-not-allowed border-ink-200 text-ink-400'
                  }`}
                >
                  ✗ Từ chối
                </button>
                <button
                  onClick={() => { setAction('REQUEST_CHANGES'); }}
                  className={`rounded-card border px-4 py-2 text-sm font-semibold transition ${
                    action === 'REQUEST_CHANGES'
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-amber-600 text-amber-700 hover:bg-amber-50'
                  }`}
                >
                  ↩ Yêu cầu chỉnh sửa
                </button>
              </div>

              {action !== null && (
                <div className="mt-4 space-y-3 rounded-card border border-ink-100 p-4">
                  {/* Dual approval ID input */}
                  {action === 'APPROVE' && needsDualApproval && (
                    <label className="block">
                      <span className="text-sm font-medium text-ink-800">
                        ID người duyệt thứ hai <span className="text-red-600">*</span>
                      </span>
                      <input
                        type="text"
                        value={secondApproverId}
                        onChange={(e) => { setSecondApproverId(e.target.value); }}
                        placeholder="UUID người duyệt thứ hai..."
                        className="mt-1 w-full rounded-card border border-ink-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                      />
                    </label>
                  )}

                  {/* Reject reason */}
                  {action === 'REJECT' && (
                    <label className="block">
                      <span className="text-sm font-medium text-ink-800">
                        Lý do từ chối <span className="text-red-600">*</span>
                      </span>
                      <select
                        value={reasonCode}
                        onChange={(e) => { setReasonCode(e.target.value); }}
                        className="mt-1 w-full rounded-card border border-ink-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                      >
                        <option value="">— Chọn lý do —</option>
                        {REJECTION_CODES.map((r) => (
                          <option key={r.code} value={r.code}>{r.label}</option>
                        ))}
                      </select>
                    </label>
                  )}

                  {/* Note */}
                  <label className="block">
                    <span className="text-sm font-medium text-ink-800">
                      Ghi chú thêm {action !== 'REJECT' ? '(tuỳ chọn)' : ''}
                    </span>
                    <textarea
                      rows={3}
                      value={note}
                      onChange={(e) => { setNote(e.target.value); }}
                      placeholder="Ghi chú cho người tạo tin hoặc ghi lại quan sát..."
                      className="mt-1 w-full resize-none rounded-card border border-ink-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                  </label>

                  {decisionError && (
                    <div className="rounded-card bg-red-50 px-3 py-2 text-sm text-red-800">
                      {decisionError}
                    </div>
                  )}

                  <button
                    onClick={() => { void handleDecision(); }}
                    disabled={
                      submitting ||
                      (action === 'REJECT' && !reasonCode) ||
                      (action === 'APPROVE' && needsDualApproval && !secondApproverId.trim())
                    }
                    className="w-full rounded-card bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? 'Đang xử lý…' : 'Xác nhận quyết định'}
                  </button>
                </div>
              )}
            </section>
          ) : null}

          {/* Lịch sử kiểm duyệt */}
          <section>
            <h3 className="mb-2 text-sm font-semibold text-ink-700">Lịch sử kiểm duyệt</h3>
            {logsLoading ? (
              <p className="text-sm text-ink-500">Đang tải…</p>
            ) : logs.length === 0 ? (
              <p className="text-sm text-ink-500">Chưa có lịch sử kiểm duyệt.</p>
            ) : (
              <div className="rounded-card border border-ink-100 px-4">
                {logs.map((log) => (
                  <LogRow key={log.id} log={log} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// ─── Queue Row ────────────────────────────────────────────────────────────────

interface QueueRowProps {
  listing: InternalListingDto;
  onClick: () => void;
}

function QueueRow({ listing, onClick }: QueueRowProps) {
  const { text: stText, cls: stCls } = statusLabel(listing.status);
  const dualApproval = isSaleHighValue(listing);

  return (
    <button
      onClick={onClick}
      className="w-full rounded-card border border-ink-100 bg-white p-4 text-left shadow-card transition hover:border-brand-400 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${stCls}`}>
              {stText}
            </span>
            {dualApproval && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                ⚠ Dual-Approval
              </span>
            )}
            <span className="text-xs text-ink-500">{listing.code}</span>
          </div>
          <p className="mt-1 truncate font-medium text-ink-900">{listing.title}</p>
          <p className="mt-0.5 text-sm text-ink-600">
            {categoryLabel(listing.propertyCategory)} · {listing.publicAddress}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-semibold text-brand-700">
            {formatPrice(listing.priceAmount, listing.priceUnit)}
          </p>
          <p className="mt-1 text-xs text-ink-400">{formatDate(listing.createdAt)}</p>
        </div>
      </div>
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type FilterStatus = 'PENDING_REVIEW' | 'NEEDS_VERIFICATION' | 'REJECTED' | 'PUBLISHED';

export function ModerationQueuePage() {
  const { user } = useAuthContext();
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('PENDING_REVIEW');
  const [listings, setListings] = useState<InternalListingDto[]>([]);
  const [meta, setMeta] = useState<{ total: number; totalPages: number; page: number } | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedListing, setSelectedListing] = useState<InternalListingDto | null>(null);
  const loadingDetailRef = useRef(false);

  const fetchListings = useCallback(async (status: FilterStatus, p: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getInternalListings({ status, page: p, pageSize: 20 });
      setListings(res.data);
      setMeta(res.meta);
    } catch {
      setError('Không thể tải danh sách. Kiểm tra kết nối và thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchListings(filterStatus, page);
  }, [filterStatus, page, fetchListings]);

  // Load detail when selectedId changes
  useEffect(() => {
    if (selectedId === null) {
      setSelectedListing(null);
      return;
    }
    if (loadingDetailRef.current) return;
    loadingDetailRef.current = true;
    getInternalListing(selectedId)
      .then(setSelectedListing)
      .catch(() => { setSelectedListing(null); setSelectedId(null); })
      .finally(() => { loadingDetailRef.current = false; });
  }, [selectedId]);

  const isModerator =
    user !== null &&
    (user.roles.includes('MODERATOR') ||
      user.roles.includes('ADMIN') ||
      user.roles.includes('SUPER_ADMIN'));

  if (!isModerator) {
    return (
      <div className="flex min-h-96 items-center justify-center rounded-card border border-red-200 bg-red-50">
        <p className="text-sm text-red-800">
          Bạn không có quyền truy cập hàng đợi kiểm duyệt. Yêu cầu vai trò Kiểm duyệt viên trở lên.
        </p>
      </div>
    );
  }

  const FILTER_TABS: { value: FilterStatus; label: string }[] = [
    { value: 'PENDING_REVIEW', label: 'Chờ duyệt' },
    { value: 'NEEDS_VERIFICATION', label: 'Cần xác minh' },
    { value: 'REJECTED', label: 'Đã từ chối' },
    { value: 'PUBLISHED', label: 'Đã đăng' },
  ];

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Hàng đợi kiểm duyệt</h1>
        {meta !== null && (
          <span className="rounded-pill bg-ink-100 px-3 py-1 text-xs text-ink-700">
            {meta.total} tin
          </span>
        )}
      </div>

      {/* Filter tabs */}
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-card border border-ink-100 bg-white p-1 shadow-card">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setFilterStatus(tab.value); setPage(1); }}
            className={`shrink-0 rounded-card px-4 py-2 text-sm font-medium transition ${
              filterStatus === tab.value
                ? 'bg-brand-600 text-white'
                : 'text-ink-700 hover:bg-ink-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading && (
        <div className="flex h-48 items-center justify-center">
          <span className="text-sm text-ink-500">Đang tải…</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
          <button
            onClick={() => { void fetchListings(filterStatus, page); }}
            className="ml-3 underline"
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && listings.length === 0 && (
        <div className="flex h-48 items-center justify-center rounded-card border border-ink-100 bg-white">
          <p className="text-sm text-ink-500">Không có tin nào trong hàng đợi này.</p>
        </div>
      )}

      {!loading && !error && listings.length > 0 && (
        <>
          <div className="space-y-3">
            {listings.map((listing) => (
              <QueueRow
                key={listing.id}
                listing={listing}
                onClick={() => { setSelectedId(listing.id); }}
              />
            ))}
          </div>

          {/* Pagination */}
          {meta !== null && meta.totalPages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => { setPage((p) => p - 1); }}
                className="rounded-card border border-ink-200 px-3 py-1.5 text-sm disabled:opacity-40"
              >
                ‹ Trước
              </button>
              <span className="text-sm text-ink-700">
                {page} / {meta.totalPages}
              </span>
              <button
                disabled={page >= meta.totalPages}
                onClick={() => { setPage((p) => p + 1); }}
                className="rounded-card border border-ink-200 px-3 py-1.5 text-sm disabled:opacity-40"
              >
                Sau ›
              </button>
            </div>
          )}
        </>
      )}

      {/* Detail panel */}
      {selectedId !== null && selectedListing !== null && (
        <DetailPanel
          listing={selectedListing}
          onClose={() => { setSelectedId(null); setSelectedListing(null); }}
          onDecisionSuccess={() => { void fetchListings(filterStatus, page); }}
        />
      )}
    </div>
  );
}
