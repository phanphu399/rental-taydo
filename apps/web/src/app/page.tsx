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
      {/* ─── Hero Section ──────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-900 via-brand-800 to-brand-900 pb-16 pt-12 text-white">
        {/* Họa tiết trang trí */}
        <div className="pointer-events-none absolute inset-0 opacity-10">
          <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-brand-400 blur-3xl" />
          <div className="absolute right-0 top-1/2 h-96 w-96 rounded-full bg-accent-400 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            {/* Tag Cần Thơ */}
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Hệ thống phòng trọ & Bất động sản thực tế số 1 Cần Thơ
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-tight">
              Tìm phòng trọ Cần Thơ{' '}
              <span className="bg-gradient-to-r from-accent-400 to-amber-300 bg-clip-text text-transparent">
                đúng thực tế
              </span>
              , không lo tin ảo.
            </h1>

            <p className="mt-3 text-sm text-brand-100 sm:text-base">
              Mỗi căn phòng đều có chuyên viên Tây Đô đến tận nơi quay video, xác minh giá và tiện ích.
              Bảo mật bán kính 150m, hỗ trợ sinh viên và người đi làm xem phòng miễn phí 100%.
            </p>
          </div>

          {/* Hero Search Box */}
          <div className="mt-8">
            <HeroSearch />
          </div>

          {/* 4 Thước đo niềm tin */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <div className="rounded-xl bg-brand-500/30 p-2 text-brand-300">
                <IconShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-bold sm:text-lg">100% Thực địa</div>
                <div className="text-[11px] text-brand-200">Không đăng tin ảo, ảnh mạng</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <div className="rounded-xl bg-brand-500/30 p-2 text-brand-300">
                <IconHome className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-bold sm:text-lg">0đ Phí người thuê</div>
                <div className="text-[11px] text-brand-200">Dẫn xem phòng miễn phí</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <div className="rounded-xl bg-brand-500/30 p-2 text-brand-300">
                <IconMapPin className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-bold sm:text-lg">150m An toàn</div>
                <div className="text-[11px] text-brand-200">Bảo mật địa chỉ chủ nhà</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm">
              <div className="rounded-xl bg-brand-500/30 p-2 text-brand-300">
                <IconSchool className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-bold sm:text-lg">20+ Trường & Mốc</div>
                <div className="text-[11px] text-brand-200">Đo khoảng cách chuẩn mét</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Section Điểm mốc trường ĐH Cần Thơ ─────────────────────────────────── */}
      <section id="dai-hoc" className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600">
                <IconSchool className="h-4 w-4" />
                Dành cho sinh viên & tân sinh viên Cần Thơ
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
                Tìm phòng trọ quanh các trường Đại học lớn
              </h2>
              <p className="mt-1 text-xs text-ink-500 sm:text-sm">
                Danh sách phòng trọ được tính khoảng cách mét trực tiếp từ cổng trường, đi bộ hoặc xe máy cực tiện.
              </p>
            </div>
            <Link
              href="/phong-tro"
              className="flex items-center gap-1 text-sm font-semibold text-brand-600 transition hover:text-brand-800"
            >
              Xem tất cả khu vực <IconChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Cards Danh lam / Trường đại học */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
            {landmarks.map((lm) => (
              <Link
                key={lm.id}
                href={`/dia-diem/${lm.slug}`}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-ink-100 bg-white p-4 shadow-xs transition hover:-translate-y-1 hover:border-brand-300 hover:shadow-card"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                    <IconSchool className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 font-bold text-ink-900 transition group-hover:text-brand-700">
                    {lm.name}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs text-ink-400">{lm.address}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-ink-100 pt-3 text-xs">
                  <span className="font-semibold text-brand-700">
                    {lm.listingCount ?? 20}+ phòng trọ
                  </span>
                  <span className="text-ink-400 group-hover:text-brand-600">Khám phá →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Section Phòng trọ sinh viên nổi bật ─────────────────────────────────── */}
      <section className="border-t border-ink-100 bg-ink-50/50 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-accent-600">
                Lựa chọn hàng đầu cho sinh viên
              </span>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
                Phòng trọ sinh viên xác thực thực địa
              </h2>
              <p className="mt-1 text-xs text-ink-500 sm:text-sm">
                Giá chỉ từ 1.6 - 2.6 triệu/tháng, có gác lửng cao ráo, máy lạnh, khóa vân tay an ninh.
              </p>
            </div>
            <Link
              href="/phong-tro?category=BOARDING_ROOM"
              className="flex items-center gap-1 text-sm font-semibold text-brand-600 transition hover:text-brand-800"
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
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
                  Cao cấp & Tiện nghi
                </span>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
                  Căn hộ dịch vụ & Chung cư mini
                </h2>
                <p className="mt-1 text-xs text-ink-500 sm:text-sm">
                  Thang máy, máy giặt riêng, bảo vệ 24/7, PCCC đạt chuẩn tại Ninh Kiều & Cái Răng.
                </p>
              </div>
              <Link
                href="/phong-tro?category=APARTMENT_HOUSE"
                className="flex items-center gap-1 text-sm font-semibold text-brand-600 transition hover:text-brand-800"
              >
                Xem tất cả căn hộ <IconChevronRight className="h-4 w-4" />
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
        <section className="border-t border-ink-100 bg-ink-50/50 py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
                  Cơ hội đầu tư & Kinh doanh
                </span>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
                  Mặt bằng kinh doanh & Nhà đất bán
                </h2>
                <p className="mt-1 text-xs text-ink-500 sm:text-sm">
                  Vị trí mặt tiền sầm uất, pháp lý sổ hồng riêng đã được chuyên viên thẩm định.
                </p>
              </div>
              <Link
                href="/phong-tro?category=COMMERCIAL_SPACE"
                className="flex items-center gap-1 text-sm font-semibold text-brand-600 transition hover:text-brand-800"
              >
                Xem thêm <IconChevronRight className="h-4 w-4" />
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

      {/* ─── Banner Cam kết thực địa & Bảo mật chuẩn 6 Luật cấm ───────────────────── */}
      <section className="border-t border-ink-100 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 to-brand-950 p-8 text-white sm:p-12">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                  <IconShieldCheck className="h-4 w-4 text-emerald-400" />
                  Hiến pháp vận hành Tây Đô Rental
                </div>
                <h3 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
                  Tại sao thuê phòng qua Tây Đô Rental luôn an tâm 100%?
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-brand-100">
                  Khác với các trang rao vặt tự do tràn lan tin ảo câu khách, Tây Đô Rental áp dụng
                  quy trình kiểm soát chất lượng khắt khe nhất tại Cần Thơ:
                </p>

                <div className="mt-6 space-y-3 text-xs sm:text-sm">
                  <div className="flex items-start gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                      ✓
                    </span>
                    <span>
                      <strong>Khảo sát thực tế:</strong> Chuyên viên đến tận phòng chụp ảnh, kiểm tra áp lực nước, đo sóng wifi và tiện ích.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                      ✓
                    </span>
                    <span>
                      <strong>Không cọc ảo, không lừa đảo:</strong> Hợp đồng mẫu chuẩn quy định rõ tiền cọc, điện nước, bảo vệ quyền lợi sinh viên.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                      ✓
                    </span>
                    <span>
                      <strong>Bảo mật 150m:</strong> Tọa độ và số nhà thật của chủ nhà được che chắn tránh làm phiền, chuyên viên dẫn xem phòng tận nơi.
                    </span>
                  </div>
                </div>
              </div>

              {/* Box CTA Chủ nhà ký gửi */}
              <div className="rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur-md sm:p-8">
                <span className="text-xs font-bold uppercase tracking-wider text-accent-400">
                  Dành riêng cho chủ nhà trọ & căn hộ
                </span>
                <h4 className="mt-2 text-xl font-bold">
                  Bạn có phòng trọ trống cần tìm khách thuê tại Cần Thơ?
                </h4>
                <p className="mt-2 text-xs text-brand-100 leading-relaxed">
                  Đội ngũ Tây Đô Rental sẽ đến tận nơi quay chụp miễn phí và kết nối trực tiếp với hàng ngàn sinh viên ĐH Cần Thơ, ĐH Y Dược đang cần tìm phòng gấp.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/ky-gui"
                    className="flex items-center justify-center rounded-xl bg-accent-500 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-accent-600"
                  >
                    Ký gửi phòng trọ ngay
                  </Link>
                  <a
                    href="tel:0939123456"
                    className="flex items-center justify-center rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                  >
                    Hotline: 0939 123 456
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
