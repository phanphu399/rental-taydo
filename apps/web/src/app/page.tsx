import { ApiStatusBadge } from '@/components/api-status-badge';

const SEGMENTS = [
  {
    title: 'Phòng trọ & nhà trọ',
    description: 'Phòng đơn, gác lửng, ký túc xá quanh các trường đại học tại Ninh Kiều.',
    icon: '🏠',
  },
  {
    title: 'Căn hộ & chung cư mini',
    description: 'Căn hộ dịch vụ full nội thất, hợp đồng dài hạn, có thang máy và bảo vệ.',
    icon: '🏢',
  },
  {
    title: 'Mặt bằng kinh doanh',
    description: 'Mặt tiền đường lớn, góc 2 mặt tiền, phù hợp F&B và cửa hàng tiện lợi.',
    icon: '🏬',
  },
  {
    title: 'Nhà bán',
    description: 'Nhà phố, nhà trong khu dân cư có sổ hồng riêng, pháp lý đã kiểm tra.',
    icon: '🔑',
  },
] as const;

export default function HomePage() {
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-5xl flex-col px-5 py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-card bg-brand-600 font-semibold text-white">
            TD
          </span>
          <span className="text-lg font-semibold tracking-tight">TayDo Rental</span>
        </div>
        <ApiStatusBadge />
      </header>

      <section className="mt-14 max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-widest text-brand-600">
          Cần Thơ · Thông tin có kiểm duyệt
        </p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight sm:text-5xl">
          Thuê nhà, phòng trọ Cần Thơ mà không phải đoán.
        </h1>
        <p className="mt-5 text-base leading-relaxed text-ink-700">
          Mỗi tin đăng đều được đội ngũ thu thập nguồn xác minh thực địa. Vị trí công khai được làm
          lệch tất định 100–200 m, số điện thoại chỉ mở khóa khi nhân viên nhận lead và có ghi nhật
          ký kiểm toán.
        </p>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        {SEGMENTS.map((segment) => (
          <article
            key={segment.title}
            className="rounded-card border border-ink-100 bg-white p-5 shadow-card"
          >
            <span className="text-2xl" aria-hidden>
              {segment.icon}
            </span>
            <h2 className="mt-3 text-lg font-semibold">{segment.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-500">{segment.description}</p>
          </article>
        ))}
      </section>

      <section className="mt-12 rounded-card border border-brand-200 bg-brand-50 p-6">
        <h2 className="text-lg font-semibold text-brand-900">Giai đoạn 1 đang được xây dựng</h2>
        <p className="mt-2 text-sm leading-relaxed text-brand-800">
          Trang chủ hiện là khung giao diện. Danh sách tin, bản đồ và trang chi tiết sẽ ra mắt ở các
          lát cắt tiếp theo.
        </p>
      </section>

      <footer className="mt-auto pt-14 text-xs text-ink-500">
        © 2026 TayDo Rental · Dữ liệu bản đồ © OpenStreetMap contributors
      </footer>
    </main>
  );
}
