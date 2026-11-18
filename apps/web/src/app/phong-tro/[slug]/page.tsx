import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  IconBolt,
  IconCheck,
  IconEye,
  IconHome,
  IconMapPin,
  IconSchool,
  IconShare,
  IconShieldCheck,
  IconWifi,
} from '@/components/icons';
import { ImageGallery } from '@/components/image-gallery';
import { LeadBookingCard } from '@/components/lead-booking-modal';
import { ListingCard } from '@/components/listing-card';
import { ObfuscatedMap } from '@/components/obfuscated-map';
import { UnitTable } from '@/components/unit-table';
import {
  categoryLabel,
  fetchPublicListingBySlug,
  fetchPublicListings,
  formatArea,
  formatDistance,
  formatPrice,
} from '@/lib/api';

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const listing = await fetchPublicListingBySlug(slug);
  if (!listing) {
    return { title: 'Không tìm thấy phòng trọ' };
  }

  const priceText = formatPrice(listing.priceAmount, listing.priceUnit);
  const title = `${listing.title} — ${priceText}`;
  const desc = listing.description.slice(0, 160);

  return {
    title,
    description: desc,
    alternates: {
      canonical: `/phong-tro/${listing.slug}`,
    },
    openGraph: {
      title,
      description: desc,
      type: 'article',
      url: `/phong-tro/${listing.slug}`,
      images: listing.mediaAssets?.[0]?.url ? [listing.mediaAssets[0].url] : [],
    },
  };
}

export default async function ListingDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const listing = await fetchPublicListingBySlug(slug);

  if (!listing) {
    notFound();
  }

  // Lấy các tin liên quan cùng khu vực
  const relatedRes = await fetchPublicListings({
    propertyCategory: listing.propertyCategory,
    districtSlug: listing.district.slug,
    pageSize: 3,
  });
  const relatedListings = relatedRes.data.filter((l) => l.id !== listing.id).slice(0, 3);

  // Schema JSON-LD RealEstateListing chuẩn (TUYỆT ĐỐI KHÔNG CHỨA PII THEO LUẬT 2)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: listing.title,
    description: listing.description,
    url: `https://taydorental.vn/phong-tro/${listing.slug}`,
    datePosted: listing.publishedAt ?? '2026-11-15',
    offers: {
      '@type': 'Offer',
      price: listing.priceAmount ?? 0,
      priceCurrency: 'VND',
      availability: 'https://schema.org/InStock',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: listing.district.name,
      addressRegion: 'Cần Thơ',
      addressCountry: 'VN',
      streetAddress: listing.publicAddress,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: listing.publicLocation.lat,
      longitude: listing.publicLocation.lng,
    },
  };

  const formattedPrice = formatPrice(listing.priceAmount, listing.priceUnit);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Schema JSON-LD an toàn */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-ink-500">
        <Link href="/" className="hover:text-brand-600">
          Trang chủ
        </Link>
        <span>/</span>
        <Link href="/phong-tro" className="hover:text-brand-600">
          {categoryLabel(listing.propertyCategory)}
        </Link>
        <span>/</span>
        <span className="text-ink-400">{listing.district.name}</span>
        <span>/</span>
        <span className="truncate font-semibold text-ink-800">{listing.code}</span>
      </nav>

      {/* Tiêu đề & Thông tin cơ bản */}
      <div className="mt-4 flex flex-col justify-between gap-3 border-b border-ink-100 pb-5 lg:flex-row lg:items-start">
        <div className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-800">
              {categoryLabel(listing.propertyCategory)}
            </span>
            <span className="flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
              <IconShieldCheck className="h-3.5 w-3.5" />
              Đã kiểm tra thực tế
            </span>
            <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs text-ink-600 font-mono">
              Mã tin: {listing.code}
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold text-ink-900 sm:text-3xl">
            {listing.title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-ink-500">
            <span className="flex items-center gap-1">
              <IconMapPin className="h-4 w-4 text-brand-600" />
              {listing.publicAddress}
            </span>
            {listing.landmark && (
              <span className="flex items-center gap-1 font-semibold text-brand-700">
                <IconSchool className="h-4 w-4" />
                Cách {listing.landmark.name} {formatDistance(listing.landmark.distanceM)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <IconEye className="h-3.5 w-3.5" />
              {listing.viewCount} lượt xem
            </span>
          </div>
        </div>

        {/* Nút chia sẻ */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-semibold text-ink-700 shadow-2xs hover:bg-ink-50"
          >
            <IconShare className="h-3.5 w-3.5" />
            Chia sẻ tin
          </button>
        </div>
      </div>

      {/* Main Content Layout: Trái (Chi tiết) + Phải (Sticky Booking) */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Cột trái: Gallery + Nội dung */}
        <div className="flex flex-col gap-8 lg:col-span-2">
          {/* Gallery Ảnh Mosaic & Video */}
          <ImageGallery mediaAssets={listing.mediaAssets} title={listing.title} />

          {/* Khối Thông số nổi bật & Giá */}
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-xs">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="border-r border-ink-100 pr-4 min-w-0">
                <span className="text-xs text-ink-500">Mức giá niêm yết</span>
                <div className="mt-1 text-lg sm:text-2xl font-black text-accent-600 break-words">{formattedPrice}</div>
                {listing.depositAmount && (
                  <span className="text-[11px] text-ink-400 block truncate">
                    Cọc: {formatPrice(listing.depositAmount, 'TOTAL')}
                  </span>
                )}
              </div>

              <div className="border-r border-ink-100 pr-4 min-w-0">
                <span className="text-xs text-ink-500">Diện tích sử dụng</span>
                <div className="mt-1 text-lg sm:text-2xl font-bold text-ink-900 truncate">
                  {formatArea(listing.areaM2)}
                </div>
                <span className="text-[11px] text-ink-400 block">Đo thực địa</span>
              </div>

              <div className="border-r border-ink-100 pr-4 min-w-0">
                <span className="text-xs text-ink-500">Phòng ngủ / Tầng</span>
                <div className="mt-1 text-lg sm:text-2xl font-bold text-ink-900 truncate">
                  {listing.bedrooms ? `${listing.bedrooms} PN` : '1 phòng'}
                </div>
                <span className="text-[11px] text-ink-400 block truncate">
                  {listing.bathrooms ? `${listing.bathrooms} WC riêng` : 'WC riêng'}
                </span>
              </div>

              <div className="min-w-0">
                <span className="text-xs text-ink-500">Tình trạng phòng</span>
                <div className="mt-1 flex items-center gap-1 text-base sm:text-lg font-bold text-emerald-600 truncate">
                  <IconCheck className="h-5 w-5 shrink-0" />
                  <span>Đang còn phòng</span>
                </div>
                <span className="text-[11px] text-ink-400 block">Cập nhật hôm nay</span>
              </div>
            </div>
          </div>

          {/* Bảng Chi phí sinh hoạt minh bạch */}
          {listing.rentalDetails && (
            <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-xs">
              <h3 className="text-base font-bold text-ink-900">
                Chi phí dịch vụ sinh hoạt minh bạch
              </h3>
              <p className="mt-0.5 text-xs text-ink-500">
                Cam kết thu đúng đơn giá đã thỏa thuận, không phụ phí phát sinh.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 text-xs">
                <div className="rounded-xl bg-ink-50/70 p-3.5 min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-ink-600 truncate">
                    <IconBolt className="h-4 w-4 text-amber-500 shrink-0" />
                    <span className="truncate">Tiền điện</span>
                  </div>
                  <div className="mt-1 text-sm sm:text-base font-bold text-ink-900 truncate">
                    {listing.rentalDetails.electricityPrice
                      ? `${listing.rentalDetails.electricityPrice.toLocaleString()} đ/kWh`
                      : 'Đồng hồ riêng'}
                  </div>
                </div>

                <div className="rounded-xl bg-ink-50/70 p-3.5 min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-ink-600 truncate">
                    <IconHome className="h-4 w-4 text-blue-500 shrink-0" />
                    <span className="truncate">Tiền nước</span>
                  </div>
                  <div className="mt-1 text-sm sm:text-base font-bold text-ink-900 truncate">
                    {listing.rentalDetails.waterPrice
                      ? `${listing.rentalDetails.waterPrice.toLocaleString()} đ`
                      : 'Nước máy'}
                  </div>
                </div>

                <div className="rounded-xl bg-ink-50/70 p-3.5 min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-ink-600 truncate">
                    <IconWifi className="h-4 w-4 text-brand-600 shrink-0" />
                    <span className="truncate">Internet / Wifi</span>
                  </div>
                  <div className="mt-1 text-sm sm:text-base font-bold text-ink-900 truncate">
                    {listing.rentalDetails.internetFee === 0
                      ? 'Miễn phí'
                      : `${listing.rentalDetails.internetFee?.toLocaleString()} đ/tháng`}
                  </div>
                </div>

                <div className="rounded-xl bg-ink-50/70 p-3.5">
                  <div className="flex items-center gap-1.5 font-semibold text-ink-600">
                    <IconShieldCheck className="h-4 w-4 text-emerald-600" />
                    Gửi xe máy
                  </div>
                  <div className="mt-1 text-base font-bold text-ink-900">Miễn phí bãi xe</div>
                </div>
              </div>
            </div>
          )}

          {/* Bảng Danh sách hạng phòng trong khu trọ (Multi-unit listings) */}
          {listing.units && listing.units.length > 0 && (
            <UnitTable units={listing.units} />
          )}

          {/* Mô tả chi tiết */}
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-xs">
            <h3 className="text-base font-bold text-ink-900">Mô tả thực tế từ chuyên viên</h3>
            <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-700">
              {listing.description}
            </div>

            {/* Quy định khu trọ */}
            <div className="mt-6 border-t border-ink-100 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-ink-500">
                Quy định & Tiện ích chung
              </h4>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                <div className="flex items-center gap-2 text-ink-700">
                  <IconCheck className="h-4 w-4 text-emerald-600" />
                  <span>Giờ giấc tự do 24/7</span>
                </div>
                <div className="flex items-center gap-2 text-ink-700">
                  <IconCheck className="h-4 w-4 text-emerald-600" />
                  <span>Không chung chủ</span>
                </div>
                <div className="flex items-center gap-2 text-ink-700">
                  <IconCheck className="h-4 w-4 text-emerald-600" />
                  <span>Khóa cổng vân tay</span>
                </div>
                <div className="flex items-center gap-2 text-ink-700">
                  <IconCheck className="h-4 w-4 text-emerald-600" />
                  <span>Cho phép nấu ăn</span>
                </div>
                <div className="flex items-center gap-2 text-ink-700">
                  <IconCheck className="h-4 w-4 text-emerald-600" />
                  <span>Camera an ninh các tầng</span>
                </div>
                <div className="flex items-center gap-2 text-ink-700">
                  <IconCheck className="h-4 w-4 text-emerald-600" />
                  <span>Hệ thống PCCC có bình cứu hỏa</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bản đồ an toàn Obfuscated Map (Bán kính 150m theo Luật 2) */}
          <ObfuscatedMap
            publicLocation={listing.publicLocation}
            publicRadiusM={listing.publicRadiusM}
            publicAddress={listing.publicAddress}
          />
        </div>

        {/* Cột phải: Sticky Booking Card & Hotline */}
        <aside className="lg:col-span-1">
          <div className="sticky top-20 flex flex-col gap-5">
            <LeadBookingCard
              listingId={listing.id}
              listingTitle={listing.title}
              priceFormatted={formattedPrice}
            />

            {/* Box cam kết hỗ trợ sinh viên */}
            <div className="rounded-2xl border border-ink-100 bg-white p-5 text-xs text-ink-600 shadow-xs">
              <h4 className="font-bold text-ink-900">Quyền lợi của bạn khi thuê qua Tây Đô:</h4>
              <ul className="mt-2 space-y-1.5">
                <li className="flex items-start gap-1.5">
                  <span className="text-brand-600">✓</span>
                  <span>Được chuyên viên đưa đón tận nơi xem phòng hoàn toàn miễn phí.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-brand-600">✓</span>
                  <span>Hỗ trợ đàm phán giá tốt nhất và hỗ trợ thủ tục làm hợp đồng thuê.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-brand-600">✓</span>
                  <span>Đăng ký tạm trú với Công an khu vực đầy đủ theo quy định.</span>
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>

      {/* Tin đăng liên quan cùng khu vực */}
      {relatedListings.length > 0 && (
        <section className="mt-14 border-t border-ink-100 pt-10">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-ink-900">
              Phòng trọ khác tại {listing.district.name}
            </h3>
            <Link
              href={`/phong-tro?district=${listing.district.slug}`}
              className="text-xs font-semibold text-brand-600 hover:text-brand-800"
            >
              Xem tất cả →
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedListings.map((rel) => (
              <ListingCard key={rel.id} listing={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
