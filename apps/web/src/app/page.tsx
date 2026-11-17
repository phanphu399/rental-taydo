import Link from 'next/link';
import { HeroSearch } from '@/components/hero-search';
import {
  IconChevronRight,
  IconHome,
  IconMapPin,
  IconSchool,
  IconShieldCheck,
} from '@/components/icons';
import { ListingCard } from '@/components/listing-card';
import { LandmarkHub } from '@/components/landmark-hub';
import { fetchLandmarks, fetchPublicListings } from '@/lib/api';

export const revalidate = 60;

export default async function HomePage() {
  const [listingsRes, landmarks] = await Promise.all([
    fetchPublicListings({ pageSize: 12 }),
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
      {/* ─── Hero Section (PropTech Hiện Đại) ─────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-slate-900 pb-20 pt-16 text-white">
        {/* Họa tiết trang trí */}
        <div className="pointer-events-none absolute inset-0 opacity-15">
          <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-emerald-400 blur-3xl" />
          <div className="absolute right-0 top-1/2 h-96 w-96 rounded-full bg-teal-400 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            {/* Tag Cần Thơ */}
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1 text-xs font-semibold backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Nền tảng tìm phòng trọ thực tế số 1 Thành phố Cần Thơ
            </div>

            <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-5xl sm:leading-tight">
              Tìm phòng trọ Cần Thơ{' '}
              <span className="bg-gradient-to-r from-amber-300 via-amber-200 to-amber-400 bg-clip-text text-transparent">
                chuẩn thực tế
              </span>
              , an tâm học tập.
            </h1>

            <p className="mt-3 text-xs sm:text-sm text-emerald-100 max-w-2xl mx-auto leading-relaxed">
              100% Tin đăng được chuyên viên đến tận nơi khảo sát ảnh, quay video và xác minh giá chủ nhà.
              Bán kính an toàn 150m, hỗ trợ sinh viên xem phòng hoàn toàn miễn phí.
            </p>
          </div>

          {/* Hero Search Box Dạng Viên Thuốc 1 Hàng Ngang */}
          <div className="mt-8">
            <HeroSearch />
          </div>

          {/* 4 Thước đo niềm tin PropTech */}
          <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <div className="rounded-xl bg-emerald-500/20 p-2 text-emerald-300 shrink-0">
                <IconShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold sm:text-base">100% Khảo sát thật</div>
                <div className="text-[11px] text-emerald-200">Không ảnh mạng, không tin ảo</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <div className="rounded-xl bg-emerald-500/20 p-2 text-emerald-300 shrink-0">
                <IconHome className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold sm:text-base">0đ Phí người thuê</div>
                <div className="text-[11px] text-emerald-200">Dẫn xem phòng miễn phí</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <div className="rounded-xl bg-emerald-500/20 p-2 text-emerald-300 shrink-0">
                <IconMapPin className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold sm:text-base">Bán kính an toàn 150m</div>
                <div className="text-[11px] text-emerald-200">Bảo mật số nhà chủ trọ</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <div className="rounded-xl bg-emerald-500/20 p-2 text-emerald-300 shrink-0">
                <IconSchool className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold sm:text-base">Gần 20+ Trường & Mốc</div>
                <div className="text-[11px] text-emerald-200">Đo khoảng cách chuẩn mét</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Section Điểm mốc trường ĐH & Bento Grid (Thay thế 18 thẻ cũ) ─────── */}
      <section id="dai-hoc" className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end mb-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <IconSchool className="h-4 w-4" />
                Khám phá vị trí lý tưởng
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Phòng trọ quanh các trường Đại học & Điểm mốc Cần Thơ
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Tính toán chính xác khoảng cách từ cổng trường đến phòng trọ, thuận tiện đi bộ hoặc xe máy.
              </p>
            </div>
            <Link
              href="/phong-tro"
              className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 transition"
            >
              Xem tất cả khu vực <IconChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Bento Grid & Tabs */}
          <LandmarkHub landmarks={landmarks} />
        </div>
      </section>

      {/* ─── Section Phòng trọ sinh viên nổi bật ─────────────────────────────────── */}
      <section className="border-t border-slate-200 bg-slate-50/70 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Lựa chọn hàng đầu cho sinh viên & tân sinh viên
              </span>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Phòng trọ sinh viên giá tốt & an ninh
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Giá từ 1.6 - 2.8 triệu/tháng, có gác lửng cao ráo, máy lạnh, khóa vân tay và camera 24/7.
              </p>
            </div>
            <Link
              href="/phong-tro?category=BOARDING_ROOM"
              className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 transition"
            >
              Xem thêm phòng trọ <IconChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {boardingRooms.slice(0, 6).map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Section Căn hộ mini & Nhà riêng cho người đi làm ─────────────────────── */}
      {apartments.length > 0 && (
        <section className="py-12 sm:py-16 bg-white border-t border-slate-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Dành cho người đi làm, gia đình trẻ
                </span>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Căn hộ mini & Căn hộ dịch vụ tiện nghi
                </h2>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Đầy đủ nội thất: giường nệm, tủ lạnh, máy giặt riêng, giờ giấc tự do tại Ninh Kiều & Cái Răng.
                </p>
              </div>
              <Link
                href="/phong-tro?category=APARTMENT_HOUSE"
                className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 transition"
              >
                Xem thêm căn hộ <IconChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {apartments.slice(0, 3).map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── Section Mặt bằng kinh doanh & Bất động sản mua bán ───────────────────── */}
      {commercialAndSales.length > 0 && (
        <section className="border-t border-slate-200 bg-slate-50/70 py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
                  Cơ hội kinh doanh & Đầu tư
                </span>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Mặt bằng kinh doanh F&B & BĐS chuyển nhượng
                </h2>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Vị trí mặt tiền đường lớn, lưu lượng sinh viên đông đúc gần các trường Đại học.
                </p>
              </div>
              <Link
                href="/phong-tro?category=COMMERCIAL_SPACE"
                className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 transition"
              >
                Xem tất cả mặt bằng <IconChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {commercialAndSales.slice(0, 3).map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── Banner CTA Ký gửi cho Chủ Nhà Cần Thơ ───────────────────────────────── */}
      <section className="border-t border-slate-200 bg-emerald-900 py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-6 text-center lg:flex-row lg:text-left">
            <div>
              <span className="rounded-full bg-emerald-800 border border-emerald-700 px-3 py-1 text-xs font-bold text-amber-300">
                Dành cho Chủ Nhà Trọ Cần Thơ
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                Bạn có phòng trọ đang trống tại Cần Thơ?
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-emerald-100 max-w-xl">
                Đăng ký ký gửi ngay hôm nay để kết nối với hơn 20.000 sinh viên và người đi làm.
                Chuyên viên Tây Đô đến tận nơi quay chụp, đăng tin và dẫn khách xem phòng miễn phí.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/ky-gui"
                className="rounded-xl bg-white px-6 py-3 text-xs font-bold text-emerald-900 shadow-md transition hover:bg-emerald-50 hover:scale-105"
              >
                + Ký gửi phòng trọ miễn phí
              </Link>
              <a
                href="tel:0939123456"
                className="rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                Hotline: 0939 123 456
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
