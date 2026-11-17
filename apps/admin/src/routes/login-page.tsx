import { useState, type FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

import { useAuthContext } from '../contexts/auth-context';
import { IconSparkles } from '../components/ui/icons';

interface DemoAccount {
  roleName: string;
  badge: string;
  badgeBg: string;
  email: string;
  desc: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    roleName: 'Quản trị viên (Admin)',
    badge: 'ADMIN',
    badgeBg: 'bg-purple-100 text-purple-800 border-purple-200',
    email: 'admin@taydo.local',
    desc: 'Toàn quyền cấu hình, quản trị người dùng, duyệt hash audit',
  },
  {
    roleName: 'Kiểm duyệt viên (Moderator)',
    badge: 'MODERATOR',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
    email: 'moderator@taydo.local',
    desc: 'Thẩm định tin đăng, kiểm tra checklist thực địa, Dual-approval',
  },
  {
    roleName: 'Chăm sóc Lead (Operator)',
    badge: 'TELESALE',
    badgeBg: 'bg-blue-100 text-blue-800 border-blue-200',
    email: 'operator@taydo.local',
    desc: 'Hàng đợi Lead 24h, mở khóa SĐT chủ nhà (ghi audit Luật 5)',
  },
  {
    roleName: 'Nhân viên thực địa (Collector)',
    badge: 'FIELD',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    email: 'collector@taydo.local',
    desc: 'Khảo sát phòng trọ Cần Thơ, định vị GPS, quét trùng 50m',
  },
];

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loading, error } = useAuthContext();

  const [email, setEmail] = useState('admin@taydo.local');
  const [password, setPassword] = useState('TayDo@2026');
  const [totpCode, setTotpCode] = useState('');
  const [requiresMfa, setRequiresMfa] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const fromLocation = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/dashboard';

  const executeLogin = async (targetEmail: string, targetPass: string, code?: string) => {
    if (loading) return;
    setLocalError(null);
    try {
      const result = await login(targetEmail, targetPass, code);
      if (result.requiresMfa) {
        setRequiresMfa(true);
      } else {
        navigate(fromLocation, { replace: true });
      }
    } catch {
      // error handled by context
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    await executeLogin(email, password, requiresMfa ? totpCode : undefined);
  };

  const handleSelectDemo = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('TayDo@2026');
    setRequiresMfa(false);
    await executeLogin(demoEmail, 'TayDo@2026');
  };

  const displayError = error ?? localError;

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-md text-xl font-bold mb-3">
          TĐ
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Tây Đô Rental SaaS Admin
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Cổng quản trị vận hành nguồn hàng & chăm sóc khách hàng thuê BĐS Cần Thơ
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
        {/* Login Card */}
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-xl sm:px-10">
          <form className="space-y-4" onSubmit={(e) => { void handleSubmit(e); }}>
            {!requiresMfa ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Email nội bộ
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); }}
                    placeholder="ten@taydo.local"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Mật khẩu
                  </label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Mã xác thực 2FA (TOTP Authenticator)
                </label>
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
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-center text-xl tracking-widest font-mono text-slate-900 outline-none focus:border-emerald-600"
                />
                <p className="mt-1 text-xs text-slate-500 text-center">
                  Nhập mã 6 số từ Google Authenticator hoặc ứng dụng TOTP của bạn.
                </p>
              </div>
            )}

            {displayError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                {displayError}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-emerald-700 py-2.5 px-4 text-sm font-semibold text-white shadow hover:bg-emerald-800 transition disabled:opacity-50"
            >
              {loading ? 'Đang xác thực…' : requiresMfa ? 'Xác nhận mã 2FA' : 'Đăng nhập vào hệ thống'}
            </button>

            {requiresMfa && (
              <button
                type="button"
                onClick={() => { setRequiresMfa(false); setTotpCode(''); }}
                className="w-full text-center text-xs text-slate-500 hover:text-slate-800"
              >
                ← Quay lại nhập mật khẩu
              </button>
            )}
          </form>

          {/* Quick Demo Login Section */}
          <div className="mt-8 border-t border-slate-100 pt-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-emerald-700">
                <IconSparkles />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Tài khoản Demo thử nghiệm 1-Click:
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => { void handleSelectDemo(acc.email); }}
                  className="flex flex-col text-left p-2.5 rounded-lg border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-800 group-hover:text-emerald-900">
                      {acc.roleName.split(' ')[0]}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${acc.badgeBg}`}>
                      {acc.badge}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                    {acc.email}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-1 line-clamp-1">
                    {acc.desc}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 text-center mt-3">
              Mật khẩu mặc định: <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700 font-mono">TayDo@2026</code>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
