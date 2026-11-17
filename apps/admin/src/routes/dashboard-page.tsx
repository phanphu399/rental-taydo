const METRICS = [
  { label: 'Tin chờ duyệt', value: '—', hint: 'Phase 4' },
  { label: 'Lead mới hôm nay', value: '—', hint: 'Phase 5' },
  { label: 'Lead đã nhận', value: '—', hint: 'Phase 5' },
  { label: 'Tỉ lệ chốt', value: '—', hint: 'Phase 6' },
] as const;

const NAV = ['Tổng quan', 'Tin đăng', 'Lead', 'Đối tác', 'Tài sản', 'Người dùng'] as const;

export function DashboardPage() {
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
          {NAV.map((item, index) => (
            <span
              key={item}
              className={
                index === 0
                  ? 'block rounded-card bg-brand-50 px-3 py-2 text-sm font-medium text-brand-700'
                  : 'block rounded-card px-3 py-2 text-sm text-ink-700'
              }
            >
              {item}
            </span>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Tổng quan</h1>
            <p className="mt-1 text-sm text-ink-500">
              Khung bảng điều khiển Phase 1 — số liệu sẽ được nối ở các lát cắt sau.
            </p>
          </div>
          <span className="rounded-pill bg-ink-100 px-3 py-1 text-xs text-ink-700">
            Chưa đăng nhập
          </span>
        </header>

        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {METRICS.map((metric) => (
            <article
              key={metric.label}
              className="rounded-card border border-ink-100 bg-white p-4 shadow-card"
            >
              <p className="text-xs uppercase tracking-wide text-ink-500">{metric.label}</p>
              <p className="mt-2 text-2xl font-semibold">{metric.value}</p>
              <p className="mt-1 text-xs text-ink-500">{metric.hint}</p>
            </article>
          ))}
        </section>

        <section className="mt-6 rounded-card border border-ink-100 bg-white p-6 shadow-card">
          <h2 className="text-lg font-semibold">Việc cần làm</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-700">
            <li>• Duyệt tin đăng mới — quy trình hai người duyệt với giao dịch từ 10 tỷ.</li>
            <li>• Nhận lead trong hàng đợi — hạn claim 24 giờ.</li>
            <li>• Kiểm tra nhật ký mở khóa thông tin liên hệ.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
