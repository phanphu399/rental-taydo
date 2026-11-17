import { useEffect, useState } from 'react';

import {
  type AuditChainVerificationResult,
  type AuditLogDto,
  getAuditLogs,
  verifyAuditChain,
} from '../lib/api';
import { useToast } from '../components/ui/toast';
import { IconAudit, IconCopy } from '../components/ui/icons';

const ACTION_COLORS: Record<string, string> = {
  CONTACT_REVEAL: 'bg-amber-100 text-amber-900 border-amber-300',
  REVEAL_PRIVATE_DOC: 'bg-rose-100 text-rose-900 border-rose-300',
  LOGIN: 'bg-blue-100 text-blue-900 border-blue-200',
  APPROVE_LISTING: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  REJECT_LISTING: 'bg-red-100 text-red-900 border-red-300',
  SUBMIT_LISTING: 'bg-purple-100 text-purple-900 border-purple-300',
  CREATE_PARTNER: 'bg-indigo-100 text-indigo-900 border-indigo-300',
};

export function AuditLogsPage() {
  const { showToast } = useToast();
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
      if (res.valid) {
        showToast({
          type: 'success',
          title: 'Chuỗi Hash Toàn Vẹn!',
          message: `Đã xác thực ${res.total} block liên tiếp. Không có dấu hiệu can thiệp dữ liệu.`,
        });
      } else {
        showToast({
          type: 'error',
          title: 'Cảnh báo Chuỗi Hash!',
          message: 'Phát hiện liên kết bị đứt đoạn hoặc dữ liệu đã bị sửa đổi trái phép.',
        });
      }
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Lỗi khi kiểm tra chuỗi băm');
    } finally {
      setVerifying(false);
    }
  };

  const handleCopyHash = (hash: string) => {
    void navigator.clipboard.writeText(hash);
    showToast({
      type: 'info',
      title: 'Đã sao chép mã Hash',
      message: `${hash.slice(0, 12)}...`,
    });
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadLogs();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Nhật ký Hệ thống & Sổ cái Bất biến (Audit Logs)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Ghi vết mật mã SHA-256 (Append-only) mọi hành động xem SĐT chủ nhà (Luật 5), truy cập tài liệu và quyết định kiểm duyệt.
          </p>
        </div>
        <button
          onClick={() => { void handleVerifyChain(); }}
          disabled={verifying}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-800 disabled:opacity-50 transition"
        >
          <IconAudit />
          {verifying ? 'Đang thẩm định mã băm…' : '🛡️ Kiểm tra Chuỗi Hash (Verify Chain)'}
        </button>
      </div>

      {/* Verification Result Banner */}
      {verifyResult && (
        <div
          className={`rounded-xl border p-4 text-xs transition ${
            verifyResult.valid
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-rose-300 bg-rose-50 text-rose-950'
          }`}
        >
          <div className="flex items-start gap-3">
            <span className="text-2xl">{verifyResult.valid ? '✅' : '⛔'}</span>
            <div>
              <h3 className="font-bold text-sm">
                {verifyResult.valid
                  ? 'Chuỗi băm toàn vẹn 100% — Toàn bộ sổ cái mật mã hợp lệ!'
                  : 'Cảnh báo nghiêm trọng: Chuỗi băm bị đứt đoạn hoặc đã có tác động vào DB!'}
              </h3>
              <p className="mt-1 text-slate-600">
                Tổng số bản ghi đã duyệt: <strong>{verifyResult.total}</strong> | Liên kết gãy: <strong>{verifyResult.brokenLinks}</strong> | Mã băm sai: <strong>{verifyResult.brokenHashes}</strong> | Kiểm tra lúc: {new Date(verifyResult.checkedAt).toLocaleString('vi-VN')}
              </p>
            </div>
          </div>
        </div>
      )}

      {verifyError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800">
          {verifyError}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Hành động kiểm toán
            </label>
            <select
              value={filterAction}
              onChange={(e) => { setFilterAction(e.target.value); }}
              className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-emerald-600"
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
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Mã nhân sự (Actor ID)
            </label>
            <input
              type="text"
              value={filterActorId}
              onChange={(e) => { setFilterActorId(e.target.value); }}
              placeholder="UUID chuyên viên…"
              className="w-full rounded-lg border border-slate-200 p-2 text-xs font-mono outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Tài nguyên tác động
            </label>
            <input
              type="text"
              value={filterResourceType}
              onChange={(e) => { setFilterResourceType(e.target.value); }}
              placeholder="LEAD, LISTING, MEDIA…"
              className="w-full rounded-lg border border-slate-200 p-2 text-xs uppercase outline-none focus:border-emerald-600"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
            >
              Lọc nhật ký
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500">Đang tải nhật ký kiểm toán…</div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Không tìm thấy bản ghi nhật ký nào phù hợp bộ lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Thời gian</th>
                  <th className="px-4 py-3 font-semibold">Hành động</th>
                  <th className="px-4 py-3 font-semibold">Chuyên viên</th>
                  <th className="px-4 py-3 font-semibold">Tài nguyên</th>
                  <th className="px-4 py-3 font-semibold">Lý do nghiệp vụ (Luật 5)</th>
                  <th className="px-4 py-3 font-semibold">Địa chỉ IP</th>
                  <th className="px-4 py-3 font-semibold text-right">Mã băm Entry Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {logs.map((log) => {
                  const actionStyle =
                    ACTION_COLORS[log.action] ?? 'bg-slate-100 text-slate-800 border-slate-200';
                  const shortHash = log.entryHash
                    ? `${log.entryHash.slice(0, 6)}...${log.entryHash.slice(-6)}`
                    : '—';

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                        {new Date(log.createdAt).toLocaleTimeString('vi-VN')} {new Date(log.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${actionStyle}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{log.actorRole ?? (log.actorId ? log.actorId.slice(0, 8) : 'SYSTEM')}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{log.actorId ?? 'Hệ thống tự động'}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-semibold text-slate-800">{log.resourceType}</span>
                        <span className="font-mono text-slate-400"> #{log.resourceId.slice(0, 6)}</span>
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-slate-600 font-medium">
                        {log.reason ?? '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-500 text-[11px]">
                        {log.ip ?? '127.0.0.1'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        {log.entryHash ? (
                          <button
                            type="button"
                            onClick={() => { handleCopyHash(log.entryHash!); }}
                            title="Bấm để sao chép toàn bộ mã băm SHA-256"
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded hover:bg-emerald-100 transition"
                          >
                            <IconCopy />
                            <span>{shortHash}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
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
