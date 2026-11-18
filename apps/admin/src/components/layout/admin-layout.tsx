import { useState, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';

import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export function AdminLayout({ children }: { children?: ReactNode }) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('td_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('td_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* 1 Sidebar cố định duy nhất bên trái */}
      <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} />

      {/* Cột nội dung chính bên phải */}
      <div
        className={`flex min-h-screen flex-1 flex-col transition-all duration-300 ease-in-out ${
          collapsed ? 'pl-16' : 'pl-64'
        }`}
      >
        <Topbar onToggleSidebar={toggleCollapse} />
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children ?? <Outlet />}</main>
      </div>
    </div>
  );
}
