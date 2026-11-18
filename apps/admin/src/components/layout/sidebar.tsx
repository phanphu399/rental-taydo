import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { useAuthContext } from '../../contexts/auth-context';
import { getInternalListings, getLeads } from '../../lib/api';
import {
  IconAudit,
  IconChevronLeft,
  IconChevronRight,
  IconDashboard,
  IconField,
  IconLeads,
  IconListings,
  IconLogOut,
  IconModeration,
  IconPartners,
  IconProperties,
  IconQueue,
} from '../ui/icons';

interface NavItem {
  label: string;
  href: string;
  icon: typeof IconDashboard;
  badge?: number | undefined;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const { user, logout } = useAuthContext();
  const location = useLocation();
  const currentPath = location.pathname;

  const [pendingModerationCount, setPendingModerationCount] = useState<number>(0);
  const [newLeadsCount, setNewLeadsCount] = useState<number>(0);

  // Fetch real-time count for badges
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
          if (listingsRes?.meta) setPendingModerationCount(listingsRes.meta.total);
          if (leadsRes?.meta) setNewLeadsCount(leadsRes.meta.total);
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

  const navGroups: NavGroup[] = [
    {
      title: 'TỔNG QUAN',
      items: [
        { label: 'Bàn làm việc', href: '/dashboard', icon: IconDashboard },
      ],
    },
    {
      title: 'VẬN HÀNH NGUỒN HÀNG',
      items: [
        {
          label: 'Kiểm duyệt tin',
          href: '/moderation',
          icon: IconModeration,
          badge: pendingModerationCount > 0 ? pendingModerationCount : undefined,
        },
        { label: 'Nhập thực địa', href: '/field-collection', icon: IconField },
        { label: 'Quản lý Tin đăng', href: '/listings', icon: IconListings },
      ],
    },
    {
      title: 'KINH DOANH & CRM',
      items: [
        {
          label: 'Hàng đợi Lead',
          href: '/leads?tab=NEW',
          icon: IconQueue,
          badge: newLeadsCount > 0 ? newLeadsCount : undefined,
        },
        { label: 'Khách hàng (CRM)', href: '/leads', icon: IconLeads },
      ],
    },
    {
      title: 'HỆ THỐNG & DỮ LIỆU',
      items: [
        { label: 'Đối tác / Chủ nhà', href: '/partners', icon: IconPartners },
        { label: 'Tài sản & Hạng phòng', href: '/properties', icon: IconProperties },
        { label: 'Nhật ký Audit', href: '/audit-logs', icon: IconAudit },
      ],
    },
  ];

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
      case 'ADMIN':
        return { label: 'Quản trị viên', bg: 'bg-purple-100 text-purple-800' };
      case 'MODERATOR':
        return { label: 'Kiểm duyệt viên', bg: 'bg-amber-100 text-amber-800' };
      case 'CONTACT_OPERATOR':
        return { label: 'Chăm sóc Lead', bg: 'bg-blue-100 text-blue-800' };
      case 'SUPPLY_COLLECTOR':
        return { label: 'Nhân viên thực địa', bg: 'bg-emerald-100 text-emerald-800' };
      default:
        return { label: role ?? 'Chuyên viên', bg: 'bg-slate-100 text-slate-700' };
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
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200 bg-white transition-all duration-300 ease-in-out ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-4">
        <Link to="/dashboard" className="flex items-center gap-3 overflow-hidden">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-700 text-sm font-bold text-white shadow-sm">
            TĐ
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-sm font-bold leading-tight tracking-tight text-slate-900">
                TÂY ĐÔ RENTAL
              </span>
              <span className="text-[11px] font-medium text-emerald-700">
                SaaS Admin Portal
              </span>
            </div>
          )}
        </Link>
        <button
          onClick={onToggleCollapse}
          title={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
          className="hidden rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 md:grid place-items-center"
        >
          {collapsed ? <IconChevronRight /> : <IconChevronLeft />}
        </button>
      </div>

      {/* Navigation list */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const IconComponent = item.icon;
                const isActive =
                  item.href === '/dashboard'
                    ? currentPath === '/dashboard'
                    : currentPath.startsWith(item.href.split('?')[0] ?? '');

                return (
                  <Link
                    key={item.label}
                    to={item.href}
                    title={collapsed ? item.label : undefined}
                    className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span
                      className={`shrink-0 ${
                        isActive ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    >
                      <IconComponent />
                    </span>
                    {!collapsed && (
                      <span className="flex-1 truncate">{item.label}</span>
                    )}
                    {!collapsed && item.badge !== undefined && (
                      <span
                        className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                          isActive
                            ? 'bg-emerald-200 text-emerald-900'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Footer Profile */}
      <div className="shrink-0 border-t border-slate-100 p-3">
        {user ? (
          <div className="flex items-center gap-3 rounded-lg p-2 hover:bg-slate-50">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900">{user.fullName}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`inline-block rounded px-1.5 py-0.2 text-[10px] font-medium ${roleBadge.bg}`}>
                    {roleBadge.label}
                  </span>
                </div>
              </div>
            )}
            {!collapsed && (
              <button
                onClick={() => { void logout(); }}
                title="Đăng xuất"
                className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
              >
                <IconLogOut />
              </button>
            )}
          </div>
        ) : (
          <Link
            to="/login"
            className="flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Đăng nhập
          </Link>
        )}
      </div>
    </aside>
  );
}
