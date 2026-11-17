import { Link, useLocation } from 'react-router-dom';

import { useAuthContext } from '../../contexts/auth-context';
import { IconBell, IconLogOut, IconSearch } from '../ui/icons';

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

        {/* Notification Bell */}
        <button
          className="relative rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          title="Thông báo"
        >
          <IconBell />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-600" />
        </button>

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
