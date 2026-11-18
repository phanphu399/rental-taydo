import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  claimLead,
  getLead,
  getLeads,
  releaseLead,
  revealContact,
  scanListingTtl,
  updateLeadStatus,
  type ContactRevealResponseDto,
  type LeadActivityDto,
  type LeadDetailDto,
  type LeadDto,
  type LeadLostReason,
  type LeadStatus,
  type TtlScanResult,
} from '../lib/api';
import { useAuthContext } from '../contexts/auth-context';
import { useToast } from '../components/ui/toast';

function formatVnd(amount: number | null | undefined): string {
  if (amount == null) return '—';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getTimeRemaining(expiresAt: string | null | undefined): { text: string; isUrgent: boolean } {
  if (!expiresAt) return { text: 'Không giới hạn', isUrgent: false };
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return { text: 'Đã hết hạn', isUrgent: true };
  const hours = Math.floor(diffMs / (3600 * 1000));
  const mins = Math.floor((diffMs % (3600 * 1000)) / (60 * 1000));
  return {
    text: `Còn ${hours}h ${mins}p`,
    isUrgent: hours < 4,
  };
}

const STATUS_LABELS: Record<LeadStatus, { label: string; badgeClass: string }> = {
  NEW: { label: 'Mới (Chờ nhận)', badgeClass: 'bg-amber-100 text-amber-800 border-amber-200' },
  CLAIMED: { label: 'Đã nhận (24h)', badgeClass: 'bg-blue-100 text-blue-800 border-blue-200' },
  CONTACTED: { label: 'Đã liên hệ', badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  VIEWING_SCHEDULED: { label: 'Đã hẹn xem phòng', badgeClass: 'bg-purple-100 text-purple-800 border-purple-200' },
  VIEWING_DONE: { label: 'Đã dẫn xem', badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
  CLOSED_WON: { label: 'Chốt thành công', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  CLOSED_LOST: { label: 'Thất bại / Hủy', badgeClass: 'bg-rose-100 text-rose-800 border-rose-200' },
  DUPLICATE: { label: 'Trùng lặp', badgeClass: 'bg-gray-100 text-gray-700 border-gray-200' },
  SPAM: { label: 'Spam', badgeClass: 'bg-red-100 text-red-700 border-red-200' },
};

function getStatusBadge(status: LeadStatus) {
  return (
    STATUS_LABELS[status] ?? {
      label: status,
      badgeClass: 'bg-gray-100 text-gray-700 border-gray-200',
    }
  );
}

export function LeadsPage() {
  const { user } = useAuthContext();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'ALL' | 'NEW' | 'PROCESSING' | 'CLOSED_WON' | 'CLOSED_LOST') ?? 'ALL';

  const [allLeads, setAllLeads] = useState<LeadDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'ALL' | 'NEW' | 'PROCESSING' | 'CLOSED_WON' | 'CLOSED_LOST'>(initialTab);
  const [search, setSearch] = useState('');

  // Selected lead for detail modal
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [leadDetail, setLeadDetail] = useState<LeadDetailDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Reveal Contact Modal State (Luật 5)
  const [revealModalOpen, setRevealModalOpen] = useState(false);
  const [revealReason, setRevealReason] = useState('');
  const revealFields: Array<'OWNER_PHONE' | 'BROKER_PHONE' | 'EXACT_ADDRESS' | 'COMMISSION'> = [
    'OWNER_PHONE',
    'EXACT_ADDRESS',
    'COMMISSION',
  ];
  const [revealLoading, setRevealLoading] = useState(false);
  const [revealedData, setRevealedData] = useState<ContactRevealResponseDto | null>(null);
  const [revealError, setRevealError] = useState<string | null>(null);

  // Status update modal state
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<LeadStatus>('CONTACTED');
  const [dealValue, setDealValue] = useState<string>('');
  const [actualCommission, setActualCommission] = useState<string>('');
  const [lostReason, setLostReason] = useState<LeadLostReason>('NO_DEMAND');
  const [statusNote, setStatusNote] = useState('');
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  // TTL scan state
  const [_scanResult, setScanResult] = useState<TtlScanResult | null>(null);
  const [scanningTtl, setScanningTtl] = useState(false);

  const fetchLeads = async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      setError(null);

      const res = await getLeads({
        page: 1,
        pageSize: 100,
      });

      setAllLeads(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tải danh sách lead');
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLeads();
  }, []);

  // Chuyển tab & lọc tìm kiếm tức thì trên RAM (0ms delay)
  const displayLeads = useMemo(() => {
    let rows = allLeads;
    if (activeTab === 'NEW') {
      rows = rows.filter((r) => r.status === 'NEW');
    } else if (activeTab === 'PROCESSING') {
      rows = rows.filter((r) =>
        ['CLAIMED', 'CONTACTED', 'VIEWING_SCHEDULED', 'VIEWING_DONE'].includes(r.status),
      );
    } else if (activeTab === 'CLOSED_WON') {
      rows = rows.filter((r) => r.status === 'CLOSED_WON');
    } else if (activeTab === 'CLOSED_LOST') {
      rows = rows.filter((r) => r.status === 'CLOSED_LOST');
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.code.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          (r.customerPhoneMasked && r.customerPhoneMasked.includes(q)) ||
          (r.listingTitle && r.listingTitle.toLowerCase().includes(q)),
      );
    }
    return rows;
  }, [allLeads, activeTab, search]);

  const handleOpenDetail = async (leadId: string) => {
    try {
      setSelectedLeadId(leadId);
      setDetailLoading(true);
      setRevealedData(null);
      const detail = await getLead(leadId);
      setLeadDetail(detail);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi tải chi tiết lead');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleClaim = async (leadId: string) => {
    try {
      await claimLead(leadId);
      showToast({
        type: 'success',
        title: 'Nhận Lead thành công!',
        message: 'Bạn có 24 giờ độc quyền chăm sóc và đặt lịch cho khách.',
      });
      void fetchLeads();
      if (selectedLeadId === leadId) {
        void handleOpenDetail(leadId);
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Không thể nhận lead',
        message: err instanceof Error ? err.message : 'Lỗi hệ thống',
      });
    }
  };

  const handleRelease = async (leadId: string) => {
    if (!confirm('Bạn có chắc muốn nhả lead này về hàng đợi chung không?')) return;
    try {
      await releaseLead(leadId);
      showToast({
        type: 'info',
        title: 'Đã nhả lead',
        message: 'Lead đã được đưa trở lại hàng đợi chung cho chuyên viên khác.',
      });
      void fetchLeads();
      if (selectedLeadId === leadId) {
        setLeadDetail(null);
        setSelectedLeadId(null);
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Lỗi',
        message: err instanceof Error ? err.message : 'Không thể nhả lead',
      });
    }
  };

  const handleOpenRevealModal = () => {
    setRevealReason('');
    setRevealError(null);
    setRevealModalOpen(true);
  };

  const handleExecuteReveal = async () => {
    if (!selectedLeadId) return;
    if (revealReason.trim().length < 10) {
      setRevealError('Lý do xem số điện thoại phải từ 10 ký tự trở lên (Luật 5)');
      return;
    }

    try {
      setRevealLoading(true);
      setRevealError(null);
      const res = await revealContact(selectedLeadId, {
        reason: revealReason.trim(),
        fields: revealFields,
      });
      setRevealedData(res);
      setRevealModalOpen(false);
      showToast({
        type: 'success',
        title: 'Đã mở khóa thông tin liên hệ',
        message: 'Thao tác đã được ghi nhận vào chuỗi hash Audit Logs.',
      });
      void handleOpenDetail(selectedLeadId);
    } catch (err) {
      setRevealError(err instanceof Error ? err.message : 'Không thể mở khóa SĐT');
    } finally {
      setRevealLoading(false);
    }
  };

  const handleOpenStatusModal = (status: LeadStatus) => {
    setTargetStatus(status);
    setDealValue('');
    setActualCommission('');
    setStatusNote('');
    setStatusModalOpen(true);
  };

  const handleUpdateStatusSubmit = async () => {
    if (!selectedLeadId) return;
    try {
      setStatusSubmitting(true);
      await updateLeadStatus(selectedLeadId, {
        status: targetStatus,
        dealValue: dealValue ? Number(dealValue) : undefined,
        actualCommission: actualCommission ? Number(actualCommission) : undefined,
        lostReason: targetStatus === 'CLOSED_LOST' ? lostReason : undefined,
        note: statusNote.trim() || undefined,
      });

      showToast({
        type: 'success',
        title: 'Cập nhật tiến độ thành công',
        message: `Trạng thái mới: [${getStatusBadge(targetStatus).label}]`,
      });
      setStatusModalOpen(false);
      void fetchLeads();
      void handleOpenDetail(selectedLeadId);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Lỗi cập nhật',
        message: err instanceof Error ? err.message : 'Không thể cập nhật trạng thái',
      });
    } finally {
      setStatusSubmitting(false);
    }
  };

  const handleTriggerScanTtl = async () => {
    if (!confirm('Chạy quét kiểm tra thời hạn hiển thị (TTL) cho tất cả tin đăng ngay bây giờ?')) return;
    try {
      setScanningTtl(true);
      const res = await scanListingTtl();
      setScanResult(res);
      alert(`Quét TTL hoàn tất! Đã ẩn ${res.expiredCount} tin quá hạn và lưu trữ ${res.archivedCount} tin quá 72h.`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi chạy quét TTL');
    } finally {
      setScanningTtl(false);
    }
  };

  // KPIs tính trên allLeads
  const newCount = allLeads.filter((l) => l.status === 'NEW').length;
  const processingCount = allLeads.filter((l) =>
    ['CLAIMED', 'CONTACTED', 'VIEWING_SCHEDULED', 'VIEWING_DONE'].includes(l.status),
  ).length;
  const wonCount = allLeads.filter((l) => l.status === 'CLOSED_WON').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Quản trị Khách hàng & Lead CRM</h1>
          <p className="mt-1 text-sm text-ink-600">
            Luồng chốt khách chuyên nghiệp, Claim 24h & Mở khóa SĐT tuân thủ Luật 5 (Bắt buộc Audit).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {user?.roles.some((r) => ['ADMIN', 'SUPER_ADMIN', 'MODERATOR'].includes(r)) && (
            <button
              onClick={() => { void handleTriggerScanTtl(); }}
              disabled={scanningTtl}
              className="inline-flex items-center gap-1.5 rounded-card border border-ink-200 bg-white px-3 py-2 text-xs font-semibold text-ink-700 shadow-sm hover:bg-ink-50 disabled:opacity-50"
            >
              🔄 {scanningTtl ? 'Đang quét TTL…' : 'Quét TTL Tin đăng'}
            </button>
          )}
          <button
            onClick={() => { void fetchLeads(); }}
            className="rounded-card bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700"
          >
            Làm mới
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-card border border-ink-100 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-ink-500">Khách mới chờ nhận</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{newCount}</p>
          <p className="mt-1 text-[11px] text-ink-400">Cần nhận trong 15 phút</p>
        </div>
        <div className="rounded-card border border-ink-100 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-ink-500">Đang chăm sóc</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">{processingCount}</p>
          <p className="mt-1 text-[11px] text-ink-400">Đang giữ claim 24h</p>
        </div>
        <div className="rounded-card border border-ink-100 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-ink-500">Chốt thành công</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{wonCount}</p>
          <p className="mt-1 text-[11px] text-ink-400">Giao dịch đã hoàn tất</p>
        </div>
        <div className="rounded-card border border-ink-100 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-ink-500">Bảo mật thông tin</p>
          <p className="mt-1 text-base font-semibold text-ink-800">100% Audit Log</p>
          <p className="mt-1 text-[11px] text-emerald-600">Đạt chuẩn Luật 5</p>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { key: 'ALL', label: 'Tất cả' },
              { key: 'NEW', label: `Chờ nhận (${newCount})` },
              { key: 'PROCESSING', label: `Đang xử lý (${processingCount})` },
              { key: 'CLOSED_WON', label: 'Đã chốt' },
              { key: 'CLOSED_LOST', label: 'Đã hủy' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-card px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.key
                  ? 'bg-brand-600 text-white'
                  : 'bg-ink-50 text-ink-600 hover:bg-ink-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Tìm theo mã, tên khách, SĐT..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void fetchLeads();
            }}
            className="w-full rounded-card border border-ink-200 px-3 py-1.5 text-xs focus:border-brand-500 focus:outline-none sm:w-64"
          />
          <button
            onClick={() => { void fetchLeads(); }}
            className="rounded-card bg-ink-100 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-ink-200"
          >
            Tìm
          </button>
        </div>
      </div>

      {/* Leads Table */}
      <div className="overflow-hidden rounded-card border border-ink-100 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-ink-500">Đang tải danh sách lead…</div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-rose-600">{error}</div>
        ) : displayLeads.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-500">Không tìm thấy yêu cầu nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-ink-100 bg-ink-50 font-semibold text-ink-600">
                <tr>
                  <th className="px-4 py-3">Mã & Thời gian</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Phòng quan tâm</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Phụ trách & Hạn Claim</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {displayLeads.map((lead) => {
                  const statusInfo = getStatusBadge(lead.status);
                  const remaining = getTimeRemaining(lead.claimExpiresAt);
                  const isClaimedByMe = user?.id === lead.claimedBy;

                  return (
                    <tr key={lead.id} className="hover:bg-ink-50/50">
                      <td className="px-4 py-3">
                        <span className="font-mono font-semibold text-brand-700">{lead.code}</span>
                        <p className="mt-0.5 text-[11px] text-ink-400">{formatDate(lead.createdAt)}</p>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink-800">{lead.customerName}</p>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="font-mono text-ink-600">{lead.customerPhoneMasked}</span>
                          <span className="rounded bg-ink-100 px-1 py-0.2 text-[10px] font-medium text-ink-600">
                            {lead.preferredContactChannel}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <p className="max-w-xs truncate font-medium text-ink-800" title={lead.listingTitle ?? ''}>
                          {lead.listingTitle ?? 'Nhu cầu thuê chung'}
                        </p>
                        {lead.desiredViewingAt && (
                          <p className="mt-0.5 text-[11px] text-purple-700">
                            📅 Hẹn: {formatDate(lead.desiredViewingAt)}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        {lead.claimedByName ? (
                          <div>
                            <p className="font-medium text-ink-800">{lead.claimedByName}</p>
                            {lead.status === 'CLAIMED' && (
                              <p
                                className={`text-[11px] ${
                                  remaining.isUrgent ? 'font-bold text-rose-600' : 'text-blue-600'
                                }`}
                              >
                                ⏱ {remaining.text}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-amber-600">Chưa ai nhận</span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => { void handleOpenDetail(lead.id); }}
                            className="rounded-card border border-ink-200 bg-white px-2.5 py-1 text-xs font-semibold text-ink-700 hover:bg-ink-50"
                          >
                            Chi tiết
                          </button>

                          {lead.status === 'NEW' && (
                            <button
                              onClick={() => { void handleClaim(lead.id); }}
                              className="rounded-card bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                            >
                              Nhận Lead
                            </button>
                          )}

                          {isClaimedByMe && lead.status === 'CLAIMED' && (
                            <button
                              onClick={() => { void handleRelease(lead.id); }}
                              className="rounded-card border border-rose-200 bg-white px-2 py-1 text-xs text-rose-600 hover:bg-rose-50"
                            >
                              Nhả
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Drawer / Modal */}
      {selectedLeadId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-card bg-white p-6 shadow-xl">
            {detailLoading || !leadDetail ? (
              <div className="p-8 text-center text-sm text-ink-500">Đang tải chi tiết lead…</div>
            ) : (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-ink-100 pb-4">
                  <div>
                    <span className="font-mono text-sm font-bold text-brand-700">{leadDetail.code}</span>
                    <h2 className="mt-1 text-lg font-bold text-ink-900">{leadDetail.customerName}</h2>
                    <p className="text-xs text-ink-500">Tạo lúc: {formatDate(leadDetail.createdAt)}</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedLeadId(null);
                      setLeadDetail(null);
                    }}
                    className="rounded-card p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-600"
                  >
                    ✕
                  </button>
                </div>

                {/* Status & Claim Info */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-ink-50 p-3">
                  <div>
                    <p className="text-xs text-ink-500">Trạng thái hiện tại</p>
                    <span
                      className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        getStatusBadge(leadDetail.status).badgeClass
                      }`}
                    >
                      {getStatusBadge(leadDetail.status).label}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-ink-500">Người phụ trách</p>
                    <p className="mt-1 text-xs font-semibold text-ink-800">
                      {leadDetail.claimedByName ?? 'Chưa ai nhận'}
                    </p>
                  </div>

                  {leadDetail.claimExpiresAt && (
                    <div>
                      <p className="text-xs text-ink-500">Thời hạn giữ lead</p>
                      <p className="mt-1 text-xs font-bold text-rose-600">
                        {getTimeRemaining(leadDetail.claimExpiresAt).text}
                      </p>
                    </div>
                  )}
                </div>

                {/* Property & Listing Info */}
                <div className="rounded-card border border-ink-100 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                    Phòng trọ / Căn hộ quan tâm
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-ink-800">{leadDetail.listingTitle}</p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    Địa chỉ công khai: {leadDetail.propertySummary?.publicAddress ?? 'Cần Thơ'}
                  </p>
                  {leadDetail.message && (
                    <div className="mt-2.5 rounded bg-ink-50 p-2.5 text-xs text-ink-700">
                      <span className="font-semibold text-ink-800">Khách nhắn: </span>
                      {leadDetail.message}
                    </div>
                  )}
                </div>

                {/* Contact Reveal Section (LUẬT 5) */}
                <div className="rounded-card border border-brand-200 bg-brand-50/40 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-brand-900">
                        🔒 Thông tin liên hệ & Chủ nhà (Tuân thủ Luật 5)
                      </h3>
                      <p className="mt-0.5 text-[11px] text-ink-600">
                        Bảo vệ danh bạ đối tác Tây Đô: Mở khóa có lưu vết vào Audit Log append-only.
                      </p>
                    </div>

                    {!revealedData && leadDetail.claimedBy === user?.id && (
                      <button
                        onClick={handleOpenRevealModal}
                        className="rounded-card bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-700"
                      >
                        Mở khóa SĐT
                      </button>
                    )}
                  </div>

                  {revealedData ? (
                    <div className="mt-3 grid grid-cols-1 gap-3 rounded-card border border-emerald-200 bg-emerald-50 p-3 sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-semibold text-emerald-800">SĐT Khách hàng</p>
                        <a
                          href={`tel:${revealedData.customerPhone ?? ''}`}
                          className="font-mono text-sm font-bold text-emerald-700 underline"
                        >
                          {revealedData.customerPhone}
                        </a>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-emerald-800">SĐT Chủ nhà / Đối tác</p>
                        <a
                          href={`tel:${revealedData.ownerPhone ?? ''}`}
                          className="font-mono text-sm font-bold text-emerald-700 underline"
                        >
                          {revealedData.ownerPhone}
                        </a>
                      </div>

                      {revealedData.exactAddress && (
                        <div className="sm:col-span-2">
                          <p className="text-[11px] font-semibold text-emerald-800">Địa chỉ chính xác</p>
                          <p className="text-xs text-ink-800">{revealedData.exactAddress}</p>
                        </div>
                      )}

                      {revealedData.commission && (
                        <div className="sm:col-span-2">
                          <p className="text-[11px] font-semibold text-emerald-800">Chính sách hoa hồng</p>
                          <p className="text-xs text-ink-800">
                            {formatVnd(revealedData.commission.commissionValue)} —{' '}
                            {revealedData.commission.commissionNote ?? 'Thanh toán sau khi chốt'}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between text-xs text-ink-600">
                      <span>SĐT Khách: <strong className="font-mono">{leadDetail.customerPhoneMasked}</strong></span>
                      <span>SĐT Chủ nhà: <strong className="font-mono">09******••••</strong></span>
                    </div>
                  )}
                </div>

                {/* Workflow Actions */}
                {leadDetail.claimedBy === user?.id && (
                  <div className="flex flex-wrap gap-2 border-t border-ink-100 pt-4">
                    <button
                      onClick={() => handleOpenStatusModal('CONTACTED')}
                      className="rounded-card border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      Đã liên hệ
                    </button>
                    <button
                      onClick={() => handleOpenStatusModal('VIEWING_SCHEDULED')}
                      className="rounded-card border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100"
                    >
                      Hẹn xem phòng
                    </button>
                    <button
                      onClick={() => handleOpenStatusModal('VIEWING_DONE')}
                      className="rounded-card border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"
                    >
                      Đã dẫn xem xong
                    </button>
                    <button
                      onClick={() => handleOpenStatusModal('CLOSED_WON')}
                      className="rounded-card bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      🎉 Chốt thành công
                    </button>
                    <button
                      onClick={() => handleOpenStatusModal('CLOSED_LOST')}
                      className="rounded-card border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Hủy / Thất bại
                    </button>
                  </div>
                )}

                {/* Timeline Activities */}
                <div className="space-y-3 border-t border-ink-100 pt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                    Nhật ký hoạt động (Timeline)
                  </h3>
                  <div className="space-y-2">
                    {leadDetail.activities.map((act: LeadActivityDto) => (
                      <div key={act.id} className="flex items-start gap-2 text-xs">
                        <span className="mt-1 h-2 w-2 rounded-full bg-brand-500"></span>
                        <div className="flex-1">
                          <p className="text-ink-800">
                            <strong>{act.actorName ?? (act.isSystem ? 'Hệ thống' : 'Người dùng')}</strong>:{' '}
                            {act.content}
                          </p>
                          <p className="text-[10px] text-ink-400">{formatDate(act.createdAt)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reveal Contact Modal (LUẬT 5 ENFORCEMENT) */}
      {revealModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-card bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-ink-900">Mở khóa Số điện thoại Chủ nhà & Khách</h3>
            <div className="mt-2 rounded bg-amber-50 p-2.5 text-xs text-amber-800">
              ⚠️ <strong>Cảnh báo Luật 5:</strong> Hành động mở khóa số điện thoại sẽ được ghi vĩnh viễn vào
              nhật ký <strong>Audit Log</strong> có chữ ký băm toàn vẹn SHA-256. Mọi hành vi tuồn số ra ngoài sẽ
              bị xử lý kỷ luật.
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink-700">
                  Lý do mở khóa (Tối thiểu 10 ký tự) *
                </label>
                <textarea
                  rows={3}
                  value={revealReason}
                  onChange={(e) => setRevealReason(e.target.value)}
                  placeholder="Ví dụ: Đã hẹn khách xem phòng lúc 16h, cần liên hệ chủ nhà mở cửa..."
                  className="mt-1 w-full rounded-card border border-ink-200 p-2.5 text-xs focus:border-brand-500 focus:outline-none"
                />
                <span className="text-[11px] text-ink-400">
                  Đã nhập: {revealReason.trim().length}/10 ký tự
                </span>
              </div>

              {revealError && <p className="text-xs font-medium text-rose-600">{revealError}</p>}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setRevealModalOpen(false)}
                className="rounded-card border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-50"
              >
                Hủy
              </button>
              <button
                onClick={() => { void handleExecuteReveal(); }}
                disabled={revealLoading || revealReason.trim().length < 10}
                className="rounded-card bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {revealLoading ? 'Đang mở khóa…' : 'Xác nhận mở khóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {statusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-card bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-ink-900">
              Cập nhật tiến độ: {getStatusBadge(targetStatus).label}
            </h3>

            <div className="mt-4 space-y-3 text-xs">
              {targetStatus === 'CLOSED_WON' && (
                <>
                  <div>
                    <label className="block font-semibold text-ink-700">Giá trị hợp đồng (VND) *</label>
                    <input
                      type="number"
                      value={dealValue}
                      onChange={(e) => setDealValue(e.target.value)}
                      placeholder="Ví dụ: 3000000"
                      className="mt-1 w-full rounded-card border border-ink-200 p-2 focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink-700">Hoa hồng thực nhận (VND) *</label>
                    <input
                      type="number"
                      value={actualCommission}
                      onChange={(e) => setActualCommission(e.target.value)}
                      placeholder="Ví dụ: 1500000"
                      className="mt-1 w-full rounded-card border border-ink-200 p-2 focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </>
              )}

              {targetStatus === 'CLOSED_LOST' && (
                <div>
                  <label className="block font-semibold text-ink-700">Lý do thất bại / Hủy *</label>
                  <select
                    value={lostReason}
                    onChange={(e) => setLostReason(e.target.value as LeadLostReason)}
                    className="mt-1 w-full rounded-card border border-ink-200 p-2 focus:border-brand-500 focus:outline-none"
                  >
                    <option value="NO_RESPONSE">Không nghe máy / Không liên hệ được</option>
                    <option value="NO_DEMAND">Khách hết nhu cầu</option>
                    <option value="PRICE_TOO_HIGH">Giá phòng quá cao</option>
                    <option value="LOCATION_UNSUITABLE">Vị trí không phù hợp</option>
                    <option value="RENTED_BY_OTHER">Phòng đã được thuê trước</option>
                    <option value="OTHER">Lý do khác</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-ink-700">Ghi chú chi tiết</label>
                <textarea
                  rows={2}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Ghi chú thêm về buổi làm việc..."
                  className="mt-1 w-full rounded-card border border-ink-200 p-2 focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setStatusModalOpen(false)}
                className="rounded-card border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-50"
              >
                Hủy
              </button>
              <button
                onClick={() => { void handleUpdateStatusSubmit(); }}
                disabled={statusSubmitting}
                className="rounded-card bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {statusSubmitting ? 'Đang lưu…' : 'Cập nhật'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
