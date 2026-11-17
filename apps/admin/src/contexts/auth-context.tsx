/**
 * Context cung cấp thông tin user đăng nhập cho toàn ứng dụng admin.
 */
import { createContext, useContext, type ReactNode } from 'react';

import type { AuthUser } from '../lib/api';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string, totpCode?: string) => Promise<{ requiresMfa: boolean }>;
  logout: () => Promise<void>;
  refetch: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (ctx === null) throw new Error('useAuthContext phải được dùng trong <AuthProvider>');
  return ctx;
}

export function AuthProvider({
  children,
  value,
}: {
  children: ReactNode;
  value: AuthContextValue;
}) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
