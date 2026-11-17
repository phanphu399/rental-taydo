import { Navigate, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './contexts/auth-context';
import { useAuth } from './hooks/use-auth';
import { DashboardPage } from './routes/dashboard-page';
import { LoginPage } from './routes/login-page';
import { ModerationQueuePage } from './routes/moderation-queue-page';

function AppShell() {
  const auth = useAuth();

  if (auth.loading) {
    return (
      <div className="grid min-h-full place-items-center">
        <span className="text-sm text-ink-500">Đang kiểm tra phiên đăng nhập…</span>
      </div>
    );
  }

  return (
    <AuthProvider value={auth}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<AdminLayout><DashboardPage /></AdminLayout>} />
        <Route path="/moderation" element={<AdminLayout><ModerationQueuePage /></AdminLayout>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}

function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();

  const NAV: { label: string; href: string }[] = [
    { label: 'Tổng quan', href: '/dashboard' },
    { label: 'Kiểm duyệt', href: '/moderation' },
    { label: 'Tin đăng', href: '/dashboard' },
    { label: 'Đối tác', href: '/dashboard' },
    { label: 'Tài sản', href: '/dashboard' },
    { label: 'Người dùng', href: '/dashboard' },
  ];

  const currentPath = window.location.pathname;

  return (
    <div className="mx-auto flex min-h-full max-w-6xl gap-6 px-5 py-8">
      <aside className="hidden w-56 shrink-0 flex-col rounded-card border border-ink-100 bg-white p-4 shadow-card md:flex">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-card bg-brand-600 text-sm font-semibold text-white">
            TD
          </span>
          <span className="text-sm font-semibold">Quản trị</span>
        </div>
        <nav className="mt-6 space-y-1">
          {NAV.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className={
                currentPath === item.href
                  ? 'block rounded-card bg-brand-50 px-3 py-2 text-sm font-medium text-brand-700'
                  : 'block rounded-card px-3 py-2 text-sm text-ink-700 hover:bg-ink-50'
              }
            >
              {item.label}
            </a>
          ))}
        </nav>

        {user !== null && (
          <div className="mt-auto border-t border-ink-100 pt-4">
            <p className="truncate text-xs font-medium text-ink-800">{user.fullName}</p>
            <p className="truncate text-xs text-ink-500">{user.email}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {user.roles.map((r) => (
                <span key={r} className="rounded-full bg-ink-100 px-2 py-0.5 text-xs text-ink-700">
                  {r}
                </span>
              ))}
            </div>
            <button
              onClick={() => { void logout(); }}
              className="mt-3 w-full rounded-card border border-ink-200 px-3 py-1.5 text-xs text-ink-700 hover:bg-ink-50"
            >
              Đăng xuất
            </button>
          </div>
        )}
      </aside>

      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

export function App() {
  return <AppShell />;
}
