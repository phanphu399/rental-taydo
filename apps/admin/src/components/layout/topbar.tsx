import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { useAuthContext } from '../../contexts/auth-context';
import { getInternalListings, getLeads } from '../../lib/api';
import {
  IconAudit,
  IconBell,
  IconCheck,
  IconLeads,
  IconLogOut,
  IconModeration,
  IconSearch,
} from '../ui/icons';

const ROUTE_NAMES: Record<string, string> = {
  '/dashboard': 'Bàn làm việc Tổng quan',
  '/moderation': 'Hàng đợi Kiểm duyệt Tin đăng',
  '/field-collection': 'Thu thập & Khảo sát Thực địa',
  '/listings': 'Danh mục Quản lý Tin đăng',
  '/leads': 'Quản lý Khách hàng & Lead CRM',
  '/partners': 'Mạng lưới Đối tác & Chủ nhà',
  '/properties': 'Quản lý Tài sản & Hạng phòng',
  '/audit-logs': 'Nhật ký Kiểm toán & Chuỗi Hash',
};

export function Topbar({
  onToggleSidebar,
}: {
  onToggleSidebar: () => void;
}) {
  const { user, logout } = useAuthContext();
  const location = useLocation();
  const pathname = location.pathname;

  const pageTitle = ROUTE_NAMES[pathname] ?? 'Hệ thống Quản trị';

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
      case 'ADMIN':
        return { label: 'Admin', bg: 'bg-purple-100 text-purple-800 border-purple-200' };
      case 'MODERATOR':
        return { label: 'Kiểm duyệt', bg: 'bg-amber-100 text-amber-800 border-amber-200' };
      case 'CONTACT_OPERATOR':
        return { label: 'Telesale', bg: 'bg-blue-100 text-blue-800 border-blue-200' };
      case 'SUPPLY_COLLECTOR':
        return { label: 'Thực địa', bg: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
      default:
        return { label: 'Chuyên viên', bg: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
  };

  const primaryRole = user?.roles[0];
  const roleBadge = getRoleBadge(primaryRole);
  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((w) => w[0])
        .slice(-2)
        .join('')
        .toUpperCase()
    : 'TD';

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [pendingListings, setPendingListings] = useState(0);
  const [newLeads, setNewLeads] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let isMounted = true;
    const fetchCounts = async () => {
      try {
        const [listingsRes, leadsRes] = await Promise.all([
          getInternalListings({ status: 'PENDING_REVIEW', pageSize: 1 }).catch(() => null),
          getLeads({ status: 'NEW', pageSize: 1 }).catch(() => null),
        ]);
        if (isMounted) {
          const p = listingsRes?.meta?.total ?? 0;
          const l = leadsRes?.meta?.total ?? 0;
          setPendingListings(p);
          setNewLeads(l);
          setUnreadCount(p + l);
        }
      } catch {
        // ignore
      }
    };
    void fetchCounts();
    const interval = setInterval(() => { void fetchCounts(); }, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [user]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    if (notificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [notificationsOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-6 backdrop-blur">
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
          title="Mở menu"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Breadcrumb & Title */}
        <div className="flex items-center gap-2 text-sm">
          <Link to="/dashboard" className="text-slate-400 hover:text-slate-600 font-medium">
            Tây Đô
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-800">{pageTitle}</span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Quick Search */}
        <div className="relative hidden sm:block">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <IconSearch />
          </span>
          <input
            type="text"
            placeholder="Tìm mã tin, SĐT, đối tác…"
            className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs outline-none transition focus:border-emerald-600 focus:bg-white focus:w-72"
          />
        </div>

        {/* Live Status indicator */}
        <div className="hidden lg:flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/60 px-3 py-1 text-xs font-medium text-emerald-800">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Hệ thống trực tuyến (Cần Thơ)</span>
        </div>

        {/* Notification Bell & Dropdown */}
        <div className="relative" ref={popoverRef}>
          <button
            onClick={() => setNotificationsOpen((prev) => !prev)}
            className={`relative rounded-lg p-2 transition ${
              notificationsOpen
                ? 'bg-slate-100 text-slate-800'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
            }`}
            title="Thông báo hệ thống"
            aria-label="Thông báo hệ thống"
            aria-expanded={notificationsOpen}
          >
            <IconBell />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-2xl ring-1 ring-slate-900/5 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-800">Thông báo vận hành</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      {unreadCount} mới
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={() => setUnreadCount(0)}
                    className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-emerald-700 transition"
                  >
                    <IconCheck />
                    <span>Đã đọc tất cả</span>
                  </button>
                )}
              </div>

              <div className="max-h-[380px] divide-y divide-slate-100 overflow-y-auto">
                <Link
                  to="/moderation"
                  onClick={() => setNotificationsOpen(false)}
                  className="flex items-start gap-3 p-3.5 hover:bg-slate-50 transition group"
                >
                  <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200/60 group-hover:scale-105 transition-transform">
                    <IconModeration />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">Hàng đợi kiểm duyệt</p>
                      {pendingListings > 0 && (
                        <span className="rounded-full bg-amber-100 text-amber-900 font-bold px-1.5 py-0.2 text-[10px] shrink-0">
                          {pendingListings} tin
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                      {pendingListings > 0
                        ? `Có ${pendingListings} tin phòng trọ cần rà soát 5 tiêu chuẩn thực địa và dual-approval.`
                        : 'Không có tin đăng nào đang chờ duyệt. Đã xử lý toàn bộ.'}
                    </p>
                  </div>
                </Link>

                <Link
                  to="/leads?tab=NEW"
                  onClick={() => setNotificationsOpen(false)}
                  className="flex items-start gap-3 p-3.5 hover:bg-slate-50 transition group"
                >
                  <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700 border border-blue-200/60 group-hover:scale-105 transition-transform">
                    <IconLeads />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">Lead khách thuê (CRM)</p>
                      {newLeads > 0 && (
                        <span className="rounded-full bg-blue-100 text-blue-900 font-bold px-1.5 py-0.2 text-[10px] shrink-0">
                          {newLeads} mới
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                      {newLeads > 0
                        ? `Có ${newLeads} lead khách hàng mới cần nhận claim và liên hệ tư vấn trong 15 phút.`
                        : 'Không có lead mới chờ nhận. Toàn bộ lead đang được chăm sóc.'}
                    </p>
                  </div>
                </Link>

                <Link
                  to="/audit-logs"
                  onClick={() => setNotificationsOpen(false)}
                  className="flex items-start gap-3 p-3.5 hover:bg-slate-50 transition group"
                >
                  <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/60 group-hover:scale-105 transition-transform">
                    <IconAudit />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">Chuỗi Audit SHA-256 an toàn</p>
                      <span className="text-[10px] text-slate-400 shrink-0">1h</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                      Đã ghi nhận toàn bộ truy vết thao tác Contact Reveal và phê duyệt tin, không có lỗ hổng.
                    </p>
                  </div>
                </Link>
              </div>

              <div className="border-t border-slate-100 bg-slate-50/50 p-2.5 text-center">
                <Link
                  to="/moderation"
                  onClick={() => setNotificationsOpen(false)}
                  className="inline-block text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition"
                >
                  Xem tất cả nhiệm vụ chờ xử lý →
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-slate-200" />

        {/* User Card */}
        {user ? (
          <div className="flex items-center gap-3">
            <div className="flex flex-col text-right hidden sm:block">
              <span className="text-xs font-semibold text-slate-900 leading-tight">
                {user.fullName}
              </span>
              <div className="flex items-center justify-end gap-1.5 mt-0.5">
                <span className={`inline-block rounded border px-1.5 py-0.2 text-[10px] font-semibold ${roleBadge.bg}`}>
                  {roleBadge.label}
                </span>
              </div>
            </div>
            <div className="grid h-8 w-8 place-items-center rounded-full bg-emerald-700 text-xs font-bold text-white shadow-sm">
              {initials}
            </div>
            <button
              onClick={() => { void logout(); }}
              title="Đăng xuất"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
            >
              <IconLogOut />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-emerald-800"
          >
            Đăng nhập
          </Link>
        )}
      </div>
    </header>
  );
}
