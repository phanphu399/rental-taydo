import { Navigate, Route, Routes } from 'react-router-dom';

import { DashboardPage } from './routes/dashboard-page';
import { LoginPage } from './routes/login-page';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
