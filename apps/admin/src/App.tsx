import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { AuthProvider, useAuthContext } from './contexts/auth-context';
import { useAuth } from './hooks/use-auth';
import { AdminLayout } from './components/layout/admin-layout';
import { ToastProvider } from './components/ui/toast';

import { AuditLogsPage } from './routes/audit-logs-page';
import { DashboardPage } from './routes/dashboard-page';
import { FieldCollectionPage } from './routes/field-collection-page';
import { LeadsPage } from './routes/leads-page';
import { LoginPage } from './routes/login-page';
import { ModerationQueuePage } from './routes/moderation-queue-page';
import { PartnersPage } from './routes/partners-page';
import { PropertiesPage } from './routes/properties-page';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthContext();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent" />
          <span className="text-xs font-medium text-slate-500">Đang đồng bộ phiên làm việc…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

function AppShell() {
  const auth = useAuth();

  return (
    <AuthProvider value={auth}>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          {/* Protected Admin Shell with persistent Layout (no remounting on route switch) */}
          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/leads" element={<LeadsPage />} />
            <Route path="/moderation" element={<ModerationQueuePage />} />
            <Route path="/field-collection" element={<FieldCollectionPage />} />
            <Route path="/partners" element={<PartnersPage />} />
            <Route path="/properties" element={<PropertiesPage />} />
            <Route path="/audit-logs" element={<AuditLogsPage />} />
          </Route>

          <Route
            path="/listings"
            element={<Navigate to="/moderation" replace />}
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}

export function App() {
  return <AppShell />;
}
