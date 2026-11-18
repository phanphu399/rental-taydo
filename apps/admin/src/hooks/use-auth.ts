/**
 * Hook quản lý phiên đăng nhập.
 * Đọc thông tin user từ endpoint /internal/auth/me (xác thực bằng cookie HttpOnly).
 */
import { useCallback, useEffect, useState } from 'react';

import { type AuthUser, ApiError, getMe, login, logout } from '../lib/api';

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({ user: null, loading: true, error: null });

  const fetchMe = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const user = await getMe();
      setState({ user, loading: false, error: null });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setState({ user: null, loading: false, error: null });
      } else {
        setState({ user: null, loading: false, error: 'Không thể kết nối máy chủ.' });
      }
    }
  }, []);

  useEffect(() => {
    void fetchMe();
    const handleSessionExpired = () => {
      setState({ user: null, loading: false, error: null });
    };
    window.addEventListener('rental:session-expired', handleSessionExpired);
    return () => {
      window.removeEventListener('rental:session-expired', handleSessionExpired);
    };
  }, [fetchMe]);

  const handleLogin = useCallback(
    async (email: string, password: string, totpCode?: string) => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const result = await login({ email, password, ...(totpCode !== undefined ? { totpCode } : {}) });
        if (result.requiresMfa) {
          setState((s) => ({ ...s, loading: false }));
          return { requiresMfa: true as const };
        }
        if (result.user) {
          setState({ user: result.user, loading: false, error: null });
        } else {
          await fetchMe();
        }
        return { requiresMfa: false as const };
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message
            : 'Đăng nhập thất bại — kiểm tra email và mật khẩu.';
        setState((s) => ({ ...s, loading: false, error: msg }));
        throw err;
      }
    },
    [fetchMe],
  );

  const handleLogout = useCallback(async () => {
    try {
      await logout();
    } finally {
      setState({ user: null, loading: false, error: null });
    }
  }, []);

  return {
    user: state.user,
    loading: state.loading,
    error: state.error,
    login: handleLogin,
    logout: handleLogout,
    refetch: fetchMe,
  };
}
