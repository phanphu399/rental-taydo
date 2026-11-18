import Link from 'next/link';
import { HeroAsymmetric } from '@/components/hero-asymmetric';
import { CampusExplorer } from '@/components/campus-explorer';
import { HomeScrollSections } from '@/components/home-scroll-sections';
import { RentCostCalculator } from '@/components/rent-cost-calculator';
import { FieldInspectionStandards } from '@/components/field-inspection-standards';
import { FaqSection } from '@/components/faq-section';
import { fetchLandmarks, fetchPublicListings } from '@/lib/api';
import { Sparkles, PhoneCall, Plus } from 'lucide-react';

export const revalidate = 60;

export default async function HomePage() {
  const [listingsRes, landmarks] = await Promise.all([
    fetchPublicListings({ pageSize: 32 }),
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
      {/* ─── 1. Màn Hình Đầu Tiên: Hero & Thanh Tìm Kiếm Trọng Tâm (PropTech Centerpiece) ─── */}
      <HeroAsymmetric landmarks={landmarks} />

      {/* ─── 2. Danh Sách Phòng Trọ & Căn Hộ Nổi Bật (Lọc Ngay Trên Bộ Nhớ 0ms) ─────────── */}
      <HomeScrollSections
        boardingRooms={boardingRooms}
        apartments={apartments}
        commercialAndSales={commercialAndSales}
      />

      {/* ─── 3. Khám Phá Vị Trí Theo Cự Ly Trường ĐH Cần Thơ (Campus Explorer) ─────────── */}
      <section id="khu-vuc-sinh-vien" className="py-12 sm:py-16 bg-slate-50/70 border-t border-slate-200/80 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Vị trí & Cự ly di chuyển thực tế
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-slate-900 mt-1">
              Phòng trọ quanh các trường Đại học Cần Thơ
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm max-w-2xl">
              Chọn trường đại học bạn theo học để xem số phòng trống, cự ly đi bộ và mức giá chuẩn xác nhất.
            </p>
          </div>

          <CampusExplorer landmarks={landmarks} listings={allListings} />
        </div>
      </section>

      {/* ─── 4. Bảng Tính Tổng Chi Phí Sinh Hoạt Thực Tế Tại Cần Thơ ───────────────────── */}
      <RentCostCalculator />

      {/* ─── 5. Bộ 6 Tiêu Chuẩn Khảo Sát Thực Địa Tận Phòng Cần Thơ ─────────────────────── */}
      <FieldInspectionStandards />

      {/* ─── 6. Banner Ký Gửi Dành Cho Chủ Nhà Cần Thơ ─────────────────────────────────── */}
      <section className="py-12 sm:py-16 bg-white border-t border-slate-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 p-8 sm:p-12 text-white shadow-xl">
            <div className="relative z-10 flex flex-col items-center justify-between gap-8 text-center lg:flex-row lg:text-left">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800/80 border border-emerald-600/80 px-3.5 py-1 text-xs font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Dành riêng cho Chủ Nhà Trọ & BĐS Cần Thơ
                </span>
                <h2 className="font-display mt-3 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
                  Bạn có phòng trọ đang trống tại Cần Thơ?
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                  Đăng ký ký gửi ngay hôm nay để kết nối sinh viên và người đi làm. Chuyên viên Tây Đô đến tận nơi quay chụp, đăng tin và dẫn khách xem phòng hoàn toàn miễn phí. Bảo mật số nhà và số điện thoại chủ trọ với bán kính an toàn 150m.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
                <Link
                  href="/ky-gui"
                  className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-bold text-emerald-950 shadow-md transition hover:bg-emerald-50 active:scale-95"
                >
                  <Plus className="h-4 w-4 text-emerald-700 stroke-[3]" />
                  <span>Đăng ký ký gửi miễn phí</span>
                </Link>
                <a
                  href="tel:0939123456"
                  className="flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-95"
                >
                  <PhoneCall className="h-4 w-4 text-amber-400" />
                  <span>Hotline: 0939 123 456</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 7. Hỏi Đáp Thường Gặp Khi Thuê Trọ Cần Thơ (FAQ) ──────────────────────────── */}
      <FaqSection />
    </div>
  );
}
