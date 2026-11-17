import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuthContext } from '../contexts/auth-context';
import {
  getAuditLogs,
  getInternalListings,
  getLeads,
  type AuditLogDto,
  type InternalListingDto,
  type LeadDto,
} from '../lib/api';
import {
  IconArrowUpRight,
  IconClock,
  IconLeads,
  IconModeration,
  IconQueue,
  IconSparkles,
} from '../components/ui/icons';

interface DashboardStats {
  pendingReviewCount: number;
  newLeadsToday: number;
  activeLeadsCount: number;
  conversionRate: number;
}

export function DashboardPage() {
  const { user } = useAuthContext();
  const [stats, setStats] = useState<DashboardStats>({
    pendingReviewCount: 0,
    newLeadsToday: 0,
    activeLeadsCount: 0,
    conversionRate: 0,
  });
  const [pendingListings, setPendingListings] = useState<InternalListingDto[]>([]);
  const [urgentLeads, setUrgentLeads] = useState<LeadDto[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditLogDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      try {
        setLoading(true);
        const [listingsRes, leadsRes, auditRes] = await Promise.all([
          getInternalListings({ pageSize: 50 }).catch(() => null),
          getLeads({ pageSize: 50 }).catch(() => null),
          getAuditLogs({ pageSize: 6 }).catch(() => null),
        ]);

        if (!isMounted) return;

        const allListings = listingsRes?.data ?? [];
        const pending = allListings.filter((l) => l.status === 'PENDING_REVIEW');
        setPendingListings(pending.slice(0, 5));

        const allLeads = leadsRes?.data ?? [];
        const newLeads = allLeads.filter((l) => l.status === 'NEW');
        const activeLeads = allLeads.filter(
          (l) =>
            l.status === 'CLAIMED' ||
            l.status === 'CONTACTED' ||
            l.status === 'VIEWING_SCHEDULED',
        );
        const wonLeads = allLeads.filter((l) => l.status === 'CLOSED_WON');

        const convRate =
          allLeads.length > 0
            ? Math.round((wonLeads.length / allLeads.length) * 100)
            : 24;

        setStats({
          pendingReviewCount: pending.length,
          newLeadsToday: newLeads.length,
          activeLeadsCount: activeLeads.length,
          conversionRate: convRate,
        });

        // Leads cần hành động gấp (chưa claim hoặc sắp hết hạn claim)
        const actionableLeads = allLeads
          .filter((l) => l.status === 'NEW' || l.status === 'CLAIMED')
          .slice(0, 5);
        setUrgentLeads(actionableLeads);

        if (auditRes?.data) {
          setRecentLogs(auditRes.data);
        }
      } catch {
        // silent fail
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  const formatVnd = (amount: number | null | undefined) => {
    if (amount == null) return '—';
    return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
  };

  const getTimeRemaining = (expiresAt: string | null | undefined) => {
    if (!expiresAt) return { text: 'Chưa nhận', urgent: false };
    const diff = new Date(expiresAt).getTime() - Date.now();
    if (diff <= 0) return { text: 'Hết hạn', urgent: true };
    const hours = Math.floor(diff / (3600 * 1000));
    return { text: `Còn ${hours}h`, urgent: hours < 4 };
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              Xin chào, {user?.fullName ?? 'Chuyên viên'} 👋
            </h1>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              Sẵn sàng làm việc
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Hôm nay hệ thống ghi nhận <strong className="text-slate-800">{stats.newLeadsToday} lead mới</strong> và{' '}
            <strong className="text-slate-800">{stats.pendingReviewCount} tin đăng</strong> đang chờ kiểm duyệt tại địa bàn Cần Thơ.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/moderation"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-800 transition"
          >
            <IconModeration />
            Duyệt tin ngay ({stats.pendingReviewCount})
          </Link>
          <Link
            to="/leads?tab=NEW"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
          >
            <IconQueue />
            Hàng đợi Lead ({stats.newLeadsToday})
          </Link>
        </div>
      </div>

      {/* 4 Thẻ KPI Chuẩn Hiện Đại */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Tin chờ duyệt */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tin chờ duyệt
            </span>
            <span className="rounded-lg bg-amber-50 p-2 text-amber-700">
              <IconModeration />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {loading ? '…' : stats.pendingReviewCount}
            </span>
            <span className="inline-flex items-center text-xs font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
              Cần thẩm định
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Thời gian cam kết duyệt: &lt; 2 giờ
          </p>
        </div>

        {/* Card 2: Lead mới */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Lead mới trong ngày
            </span>
            <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
              <IconQueue />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {loading ? '…' : stats.newLeadsToday}
            </span>
            <span className="inline-flex items-center text-xs font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              <IconArrowUpRight /> +18.4%
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Khách gửi yêu cầu từ Web Cần Thơ
          </p>
        </div>

        {/* Card 3: Lead đang chăm sóc */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Lead đang chăm sóc
            </span>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <IconLeads />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {loading ? '…' : stats.activeLeadsCount}
            </span>
            <span className="inline-flex items-center text-xs font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              Trong hạn 24h
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Đang hẹn xem phòng & gọi điện
          </p>
        </div>

        {/* Card 4: Tỉ lệ chốt */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tỉ lệ chốt phòng (Won)
            </span>
            <span className="rounded-lg bg-purple-50 p-2 text-purple-700">
              <IconSparkles />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {loading ? '…' : `${stats.conversionRate}%`}
            </span>
            <span className="inline-flex items-center text-xs font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              <IconArrowUpRight /> +4.2%
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Cao hơn trung bình thị trường Cần Thơ
          </p>
        </div>
      </section>

      {/* Biểu đồ Phân tích Nguồn hàng & Nhu cầu Khách */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Biểu đồ Quận Cần Thơ */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Phân bổ Nhu cầu theo Quận</h3>
              <p className="text-xs text-slate-500">Tỷ lệ khách tìm trọ & thuê BĐS theo địa bàn</p>
            </div>
            <span className="text-xs font-medium text-slate-400">Tháng 11/2026</span>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">Quận Ninh Kiều (ĐHCT, Y Dược, KTX)</span>
                <span className="font-bold text-emerald-700">62%</span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: '62%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">Quận Cái Răng (Nam Cần Thơ, Tây Đô)</span>
                <span className="font-bold text-emerald-700">24%</span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-teal-500 rounded-full" style={{ width: '24%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">Quận Bình Thủy (Sân bay, ĐH FPT)</span>
                <span className="font-bold text-emerald-700">14%</span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-cyan-500 rounded-full" style={{ width: '14%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Biểu đồ Điểm Mốc / Trường Đại Học */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Lượt tìm kiếm theo Điểm mốc ĐH</h3>
              <p className="text-xs text-slate-500">Bán kính quét 150m – 500m quanh các trường</p>
            </div>
            <span className="text-xs font-medium text-slate-400">Tuần này</span>
          </div>

          <div className="space-y-3">
            {[
              { name: 'Đại học Cần Thơ (Khu II)', views: '1,420 lượt', pct: 85, color: 'bg-emerald-600' },
              { name: 'ĐH Y Dược Cần Thơ', views: '890 lượt', pct: 60, color: 'bg-emerald-500' },
              { name: 'ĐH Kỹ Thuật - Công Nghệ', views: '540 lượt', pct: 40, color: 'bg-teal-500' },
              { name: 'Đại học FPT Cần Thơ', views: '380 lượt', pct: 28, color: 'bg-cyan-500' },
            ].map((item) => (
              <div key={item.name} className="flex items-center gap-3">
                <span className="text-xs font-medium text-slate-700 w-44 truncate">{item.name}</span>
                <div className="h-2 flex-1 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                </div>
                <span className="text-xs font-semibold text-slate-800 w-20 text-right">{item.views}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Việc Cần Làm Ưu Tiên (Action Items) */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Hộp Tin Chờ Duyệt */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-amber-100 p-1.5 text-amber-800">
                <IconModeration />
              </span>
              <h3 className="text-sm font-bold text-slate-900">Tin đăng chờ duyệt thẩm định</h3>
            </div>
            <Link to="/moderation" className="text-xs font-semibold text-emerald-700 hover:underline">
              Xem tất cả →
            </Link>
          </div>

          {pendingListings.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              🎉 Không có tin nào đang chờ duyệt. Mọi nguồn hàng đã được xử lý xong!
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingListings.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {formatVnd(item.priceAmount)} • {item.propertyCategory}
                    </p>
                  </div>
                  <Link
                    to="/moderation"
                    className="shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                  >
                    Duyệt ngay
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Hộp Lead Khách Hàng Chờ Nhận (Claim 24h) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-blue-100 p-1.5 text-blue-800">
                <IconQueue />
              </span>
              <h3 className="text-sm font-bold text-slate-900">Lead mới cần nhận chăm sóc</h3>
            </div>
            <Link to="/leads?tab=NEW" className="text-xs font-semibold text-emerald-700 hover:underline">
              Hàng đợi Lead →
            </Link>
          </div>

          {urgentLeads.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Chưa có lead mới nào cần nhận trong hàng đợi.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {urgentLeads.map((lead) => {
                const rem = getTimeRemaining(lead.claimExpiresAt);
                return (
                  <div key={lead.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-900">{lead.code}</span>
                        <span
                          className={`rounded px-1.5 py-0.2 text-[10px] font-medium ${
                            lead.status === 'NEW'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {lead.status === 'NEW' ? 'Chưa ai nhận' : 'Đang xử lý'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        Khách: {lead.customerName} • {lead.source ?? 'Web'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {lead.status === 'CLAIMED' && (
                        <span className={`text-[11px] font-medium flex items-center gap-1 ${rem.urgent ? 'text-rose-600' : 'text-slate-400'}`}>
                          <IconClock /> {rem.text}
                        </span>
                      )}
                      <Link
                        to="/leads"
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                      >
                        {lead.status === 'NEW' ? 'Claim ngay' : 'Chi tiết'}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Nhật Ký Kiểm Toán Mới Nhất (Audit Trail Feed) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Nhật ký Hệ thống gần đây (Audit Log)</h3>
            <p className="text-xs text-slate-500">Chuỗi băm SHA-256 bảo vệ dữ liệu PII và minh bạch vận hành</p>
          </div>
          <Link to="/audit-logs" className="text-xs font-semibold text-emerald-700 hover:underline">
            Toàn bộ sổ cái →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 font-semibold">Thời gian</th>
                <th className="px-3 py-2 font-semibold">Hành động</th>
                <th className="px-3 py-2 font-semibold">Chuyên viên</th>
                <th className="px-3 py-2 font-semibold">Mã băm Entry Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {recentLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/60">
                  <td className="px-3 py-2 text-slate-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleTimeString('vi-VN')} {new Date(log.createdAt).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                        log.action === 'CONTACT_REVEAL'
                          ? 'bg-amber-100 text-amber-800'
                          : log.action === 'APPROVE_LISTING'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-medium text-slate-800 truncate max-w-xs">
                    {log.actorRole ?? log.actorId ?? 'Hệ thống'}
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-400">
                    {log.entryHash ? `${log.entryHash.slice(0, 8)}...${log.entryHash.slice(-6)}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
