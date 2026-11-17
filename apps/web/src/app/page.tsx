import Link from 'next/link';
import { HeroAsymmetric } from '@/components/hero-asymmetric';
import { CampusExplorer } from '@/components/campus-explorer';
import { DarkBentoSection } from '@/components/dark-bento-section';
import { HomeScrollSections } from '@/components/home-scroll-sections';
import { fetchLandmarks, fetchPublicListings } from '@/lib/api';
import { Sparkles, PhoneCall, Plus } from 'lucide-react';

export const revalidate = 60;

export default async function HomePage() {
  const [listingsRes, landmarks] = await Promise.all([
    fetchPublicListings({ pageSize: 16 }),
    fetchLandmarks(),
  ]);

  const allListings = listingsRes.data;
  const boardingRooms = allListings.filter((l) => l.propertyCategory === 'BOARDING_ROOM');
  const apartments = allListings.filter((l) => l.propertyCategory === 'APARTMENT_HOUSE');
  const commercialAndSales = allListings.filter(
    (l) => l.propertyCategory === 'COMMERCIAL_SPACE' || l.propertyCategory === 'SALE_TRANSFER',
  );

  return (
    <div className="flex flex-col">
      {/* ─── 1. Màn Hình Đầu Tiên: Hero Bất Đối Xứng & Tương Tác Trực Tiếp ─────── */}
      <HeroAsymmetric />

      {/* ─── 2. Khám Phá Theo Trường ĐH & Điểm Nóng (Campus Explorer) ─────────── */}
      <section id="dai-hoc" className="py-12 sm:py-16 bg-slate-50/60 border-t border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900 mb-2">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              <span>Khám phá vị trí lý tưởng theo cự ly thực tế</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.02em] text-slate-900">
              Phòng trọ quanh các trường Đại học & Điểm mốc Cần Thơ
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm max-w-2xl">
              Chọn trường đại học hoặc khu vực bạn theo học để xem số phòng trống, cự ly đi bộ và mức giá chuẩn xác nhất.
            </p>
          </div>

          {/* Interactive Campus Explorer with Kinetic Pills & AnimatePresence */}
          <CampusExplorer landmarks={landmarks} listings={allListings} />
        </div>
      </section>

      {/* ─── 3. Tạo Nhịp Điệu Thị Giác: Dark Bento Grid Section ───────────────── */}
      <DarkBentoSection />

      {/* ─── 4. Danh Sách Phòng Nổi Bật Với Scroll Reveal ──────────────────────── */}
      <HomeScrollSections
        boardingRooms={boardingRooms}
        apartments={apartments}
        commercialAndSales={commercialAndSales}
      />

      {/* ─── 5. Banner Ký Gửi Dành Cho Chủ Nhà Cần Thơ ────────────────────────── */}
      <section className="relative overflow-hidden border-t border-slate-200 bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 py-16 text-white">
        {/* Decorative lighting */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute top-0 right-1/4 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-8 text-center lg:flex-row lg:text-left">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800/80 border border-emerald-600 px-3.5 py-1 text-xs font-bold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Dành riêng cho Chủ Nhà Trọ & BĐS Cần Thơ
              </span>
              <h2 className="font-display mt-3 text-3xl sm:text-4xl font-extrabold tracking-[-0.02em]">
                Bạn có phòng trọ đang trống tại Cần Thơ?
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                Đăng ký ký gửi ngay hôm nay để kết nối với hơn 20.000 sinh viên và người đi làm.
                Chuyên viên Tây Đô đến tận nơi quay chụp, đăng tin và dẫn khách xem phòng hoàn toàn miễn phí.
                Bảo mật số nhà và số điện thoại chủ trọ với bán kính an toàn 150m.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/ky-gui"
                className="group flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-xs font-bold text-emerald-950 shadow-xl transition-all duration-300 hover:bg-emerald-50 hover:scale-105 active:scale-95"
              >
                <Plus className="h-4 w-4 text-emerald-700 stroke-[3]" />
                <span>+ Đăng ký ký gửi miễn phí</span>
              </Link>
              <a
                href="tel:0939123456"
                className="flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-3.5 text-xs font-bold text-white backdrop-blur-md transition-all duration-300 hover:bg-white/20 active:scale-95"
              >
                <PhoneCall className="h-4 w-4 text-amber-400" />
                <span>Hotline: 0939 123 456</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
