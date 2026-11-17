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
          
          {/* Protected Admin Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <DashboardPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/leads"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <LeadsPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/moderation"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <ModerationQueuePage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/field-collection"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <FieldCollectionPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/listings"
            element={<Navigate to="/moderation" replace />}
          />
          <Route
            path="/partners"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <PartnersPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/properties"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <PropertiesPage />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/audit-logs"
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <AuditLogsPage />
                </AdminLayout>
              </ProtectedRoute>
            }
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
