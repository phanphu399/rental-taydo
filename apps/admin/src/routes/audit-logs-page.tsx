import { useEffect, useState } from 'react';

import {
  type AuditChainVerificationResult,
  type AuditLogDto,
  getAuditLogs,
  verifyAuditChain,
} from '../lib/api';

const ACTION_COLORS: Record<string, string> = {
  CONTACT_REVEAL: 'bg-amber-100 text-amber-800 border-amber-300',
  REVEAL_PRIVATE_DOC: 'bg-red-100 text-red-800 border-red-300',
  LOGIN: 'bg-blue-100 text-blue-800 border-blue-300',
  APPROVE_LISTING: 'bg-green-100 text-green-800 border-green-300',
  REJECT_LISTING: 'bg-rose-100 text-rose-800 border-rose-300',
  SUBMIT_LISTING: 'bg-purple-100 text-purple-800 border-purple-300',
  CREATE_PARTNER: 'bg-indigo-100 text-indigo-800 border-indigo-300',
};

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterAction, setFilterAction] = useState<string>('');
  const [filterActorId, setFilterActorId] = useState<string>('');
  const [filterResourceType, setFilterResourceType] = useState<string>('');

  // Hash Chain Verification
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<AuditChainVerificationResult | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const loadLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getAuditLogs({
        action: filterAction.trim() || undefined,
        actorId: filterActorId.trim() || undefined,
        resourceType: filterResourceType.trim() || undefined,
        pageSize: 50,
      });
      setLogs(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải nhật ký audit');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLogs();
  }, [filterAction]);

  const handleVerifyChain = async () => {
    try {
      setVerifying(true);
      setVerifyError(null);
      const res = await verifyAuditChain();
      setVerifyResult(res);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Lỗi khi kiểm tra chuỗi băm');
    } finally {
      setVerifying(false);
    }
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadLogs();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-ink-900">Nhật ký Hệ thống & Chuỗi Hash (Audit Logs)</h1>
          <p className="text-sm text-ink-600">
            Sổ cái bất biến (Append-only) ghi lại toàn bộ hành vi nhạy cảm: xem SĐT, truy cập tài liệu mật, duyệt tin.
          </p>
        </div>
        <button
          onClick={() => { void handleVerifyChain(); }}
          disabled={verifying}
          className="inline-flex items-center gap-2 rounded-card bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
        >
          {verifying ? 'Đang xác minh chuỗi…' : '🛡️ Kiểm tra Chuỗi Hash (Verify Chain)'}
        </button>
      </div>

      {/* Verification Result Banner */}
      {verifyResult && (
        <div
          className={`rounded-card border p-4 text-sm ${
            verifyResult.valid
              ? 'border-green-300 bg-green-50 text-green-900'
              : 'border-red-300 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <span className="text-2xl">{verifyResult.valid ? '✅' : '⛔'}</span>
            <div>
              <h3 className="font-bold">
                {verifyResult.valid
                  ? 'Chuỗi băm toàn vẹn 100% — Không phát hiện can thiệp!'
                  : 'Cảnh báo nghiêm trọng: Chuỗi băm bị đứt đoạn hoặc giả mạo!'}
              </h3>
              <p className="mt-1 text-xs">
                Tổng số bản ghi đã kiểm tra: <strong>{verifyResult.total}</strong> | Liên kết gãy: <strong>{verifyResult.brokenLinks}</strong> | Mã băm lỗi: <strong>{verifyResult.brokenHashes}</strong> | Thời điểm kiểm tra: {new Date(verifyResult.checkedAt).toLocaleString('vi-VN')}
              </p>
            </div>
          </div>
        </div>
      )}

      {verifyError && (
        <div className="rounded-card bg-red-50 p-4 text-sm text-red-700">
          {verifyError}
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-card border border-ink-100 bg-white p-4 shadow-card">
        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-ink-700">Hành động</label>
            <select
              value={filterAction}
              onChange={(e) => { setFilterAction(e.target.value); }}
              className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-xs"
            >
              <option value="">Tất cả hành động</option>
              <option value="CONTACT_REVEAL">Xem SĐT (CONTACT_REVEAL)</option>
              <option value="REVEAL_PRIVATE_DOC">Xem tài liệu mật (REVEAL_PRIVATE_DOC)</option>
              <option value="APPROVE_LISTING">Duyệt tin (APPROVE_LISTING)</option>
              <option value="REJECT_LISTING">Từ chối tin (REJECT_LISTING)</option>
              <option value="LOGIN">Đăng nhập (LOGIN)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-700">Mã nhân sự (Actor ID)</label>
            <input
              type="text"
              value={filterActorId}
              onChange={(e) => { setFilterActorId(e.target.value); }}
              placeholder="UUID nhân sự..."
              className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-700">Loại tài nguyên</label>
            <input
              type="text"
              value={filterResourceType}
              onChange={(e) => { setFilterResourceType(e.target.value); }}
              placeholder="LEAD, LISTING, MEDIA..."
              className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-xs uppercase"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-card bg-brand-600 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
            >
              Lọc nhật ký
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="rounded-card bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Logs Table */}
      <div className="overflow-hidden rounded-card border border-ink-100 bg-white shadow-card">
        {loading ? (
          <div className="py-12 text-center text-sm text-ink-500">Đang tải nhật ký audit…</div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-sm text-ink-500">
            Không tìm thấy bản ghi nhật ký nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-ink-100 text-left text-xs">
              <thead className="bg-ink-50 font-semibold text-ink-700">
                <tr>
                  <th className="px-3 py-2.5">Thời gian</th>
                  <th className="px-3 py-2.5">Hành động</th>
                  <th className="px-3 py-2.5">Nhân sự</th>
                  <th className="px-3 py-2.5">Tài nguyên</th>
                  <th className="px-3 py-2.5">Lý do truy cập</th>
                  <th className="px-3 py-2.5">IP</th>
                  <th className="px-3 py-2.5 font-mono">Entry Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {logs.map((log) => {
                  const actionStyle = ACTION_COLORS[log.action] ?? 'bg-ink-100 text-ink-800 border-ink-200';
                  return (
                    <tr key={log.id} className="hover:bg-ink-50/50">
                      <td className="whitespace-nowrap px-3 py-2 text-ink-500">
                        {new Date(log.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <span className={`inline-block rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${actionStyle}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <div className="font-mono text-ink-700">{log.actorId ? log.actorId.slice(0, 8) : 'SYSTEM'}</div>
                        <div className="text-[10px] text-ink-400">{log.actorRole ?? 'N/A'}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <span className="font-semibold text-ink-800">{log.resourceType}</span>
                        <span className="font-mono text-ink-400"> #{log.resourceId.slice(0, 6)}</span>
                      </td>
                      <td className="px-3 py-2 text-ink-600 max-w-xs truncate">
                        {log.reason ?? '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-ink-500">
                        {log.ip ?? '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-brand-700">
                        {log.entryHash ? `${log.entryHash.slice(0, 8)}…${log.entryHash.slice(-8)}` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
