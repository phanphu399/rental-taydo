import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuthContext } from '../contexts/auth-context';

/**
 * Trang đăng nhập nội bộ — gọi API thật qua useAuthContext.
 * Phase 2: cookie HttpOnly + CSRF double-submit + 2FA TOTP.
 */
export function LoginPage() {
  const navigate = useNavigate();
  const { login, loading, error } = useAuthContext();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requiresMfa, setRequiresMfa] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setLocalError(null);
    try {
      const result = await login(email, password, requiresMfa ? totpCode : undefined);
      if (result.requiresMfa) {
        setRequiresMfa(true);
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch {
      // lỗi đã được set vào context.error, nhưng có thể hiển thị localError
      setLocalError(null); // context.error sẽ hiển thị
    }
  };

  const displayError = error ?? localError;

  return (
    <main className="grid min-h-full place-items-center px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-card bg-brand-600 font-semibold text-white">
            TD
          </span>
          <div>
            <p className="text-sm font-semibold leading-tight">TayDo Rental</p>
            <p className="text-xs text-ink-500">Quản trị nội bộ</p>
          </div>
        </div>

        <div className="rounded-card border border-ink-100 bg-white p-6 shadow-card">
          <h1 className="text-xl font-semibold">Đăng nhập</h1>
          <p className="mt-1 text-sm text-ink-500">
            Tài khoản nội bộ do quản trị viên cấp. Bắt buộc 2FA với vai trò Kiểm duyệt trở lên.
          </p>

          <form className="mt-6 space-y-4" onSubmit={(e) => { void handleSubmit(e); }}>
            {!requiresMfa ? (
              <>
                <label className="block">
                  <span className="text-sm font-medium">Email</span>
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); }}
                    placeholder="ten@taydo.local"
                    className="mt-1 w-full rounded-card border border-ink-100 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium">Mật khẩu</span>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); }}
                    className="mt-1 w-full rounded-card border border-ink-100 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </label>
              </>
            ) : (
              <label className="block">
                <span className="text-sm font-medium">Mã xác thực 2FA (TOTP)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  autoComplete="one-time-code"
                  value={totpCode}
                  onChange={(e) => { setTotpCode(e.target.value.replace(/\D/g, '')); }}
                  placeholder="000000"
                  className="mt-1 w-full rounded-card border border-ink-100 px-3 py-2 text-center text-lg tracking-widest outline-none focus:border-brand-500"
                />
                <p className="mt-1 text-xs text-ink-500">
                  Mở ứng dụng xác thực (Google Authenticator / Authy) và nhập mã 6 số.
                </p>
              </label>
            )}

            {displayError && (
              <div className="rounded-card bg-red-50 px-3 py-2 text-sm text-red-800">
                {displayError}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-card bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              {loading ? 'Đang xử lý…' : requiresMfa ? 'Xác nhận mã 2FA' : 'Đăng nhập'}
            </button>

            {requiresMfa && (
              <button
                type="button"
                onClick={() => { setRequiresMfa(false); setTotpCode(''); }}
                className="w-full rounded-card border border-ink-200 px-4 py-2 text-sm text-ink-700 hover:bg-ink-50"
              >
                ← Quay lại
              </button>
            )}
          </form>

          <p className="mt-5 text-center text-xs text-ink-500">
            <a href="/dashboard" className="underline-offset-2 hover:underline">
              Xem bảng điều khiển
            </a>
          </p>
        </div>
      </div>
    </main>
  );
}
