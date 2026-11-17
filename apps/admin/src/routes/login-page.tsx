import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

/**
 * Khung đăng nhập nội bộ — Phase 1 chưa gọi API.
 * Phase 3 sẽ thay bằng form thật: cookie HttpOnly + CSRF double-submit + 2FA.
 */
export function LoginPage() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setSubmitted(true);
  };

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
            Tài khoản nội bộ do quản trị viên cấp. Bắt buộc 2FA với vai trò kiểm duyệt trở lên.
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="text-sm font-medium">Email</span>
              <input
                type="email"
                required
                autoComplete="username"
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
                className="mt-1 w-full rounded-card border border-ink-100 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </label>

            <button
              type="submit"
              className="w-full rounded-card bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Đăng nhập
            </button>
          </form>

          {submitted ? (
            <p className="mt-4 rounded-card bg-brand-50 px-3 py-2 text-xs text-brand-800">
              Biểu mẫu đã hoạt động. Xác thực thật sẽ được nối ở Phase 3.
            </p>
          ) : null}

          <p className="mt-5 text-center text-xs text-ink-500">
            <Link to="/dashboard" className="underline-offset-2 hover:underline">
              Xem khung bảng điều khiển
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
