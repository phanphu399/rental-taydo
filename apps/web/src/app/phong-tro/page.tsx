import type { Metadata } from 'next';
import Link from 'next/link';
import {
  IconSearch,
} from '@/components/icons';
import { ListingViewContainer } from '@/components/listing-view-container';
import { SortSelect } from '@/components/sort-select';
import { UnifiedFilterBar } from '@/components/unified-filter-bar';
import type { ListingType, PropertyCategory } from '@/lib/api';
import { categoryLabel, fetchLandmarks, fetchPublicListings } from '@/lib/api';

export const revalidate = 60;

interface PageProps {
  searchParams: Promise<{
    category?: string;
    type?: string;
    district?: string;
    landmark?: string;
    minPrice?: string;
    maxPrice?: string;
    minArea?: string;
    maxArea?: string;
    q?: string;
    sort?: string;
    page?: string;
  }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const sp = await searchParams;
  const cat = sp.category ? categoryLabel(sp.category) : 'Phòng trọ';
  return {
    title: `${cat} Cần Thơ — Danh sách mới nhất có kiểm duyệt thực tế`,
    description: `Tìm kiếm ${cat.toLowerCase()} tại Thành phố Cần Thơ. Giá chuẩn từ chủ nhà, có hình ảnh và video thực tế, vị trí bán kính an toàn 150m.`,
  };
}

export default async function ListingsPage({ searchParams }: PageProps) {
  const sp = await searchParams;

  const propertyCategory = sp.category as PropertyCategory | undefined;
  const listingType = sp.type as ListingType | undefined;
  const minPrice = sp.minPrice ? Number(sp.minPrice) : undefined;
  const maxPrice = sp.maxPrice ? Number(sp.maxPrice) : undefined;
  const minArea = sp.minArea ? Number(sp.minArea) : undefined;
  const maxArea = sp.maxArea ? Number(sp.maxArea) : undefined;
  const districtSlug = sp.district;
  const landmarkSlug = sp.landmark;
  const q = sp.q;
  const sort = sp.sort as
    | 'price_asc'
    | 'price_desc'
    | 'area_asc'
    | 'area_desc'
    | 'distance_asc'
    | 'published_desc'
    | undefined;
  const page = sp.page ? Number(sp.page) : 1;

  const [listingsRes, landmarks] = await Promise.all([
    fetchPublicListings({
      propertyCategory,
      listingType,
      minPrice,
      maxPrice,
      minArea,
      maxArea,
      districtSlug,
      landmarkSlug,
      q,
      sort: sort ?? 'published_desc',
      page,
      pageSize: 36,
    }),
    fetchLandmarks(),
  ]);

  const listings = listingsRes.data;
  const total = listingsRes.meta.total;

  const currentLandmark = landmarks.find((l) => l.slug === landmarkSlug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-emerald-700 transition">
          Trang chủ
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-800">
          {propertyCategory ? categoryLabel(propertyCategory) : 'Tất cả tin đăng'} Cần Thơ
        </span>
        {currentLandmark && (
          <>
            <span>/</span>
            <span className="text-emerald-800 font-semibold">Gần {currentLandmark.name}</span>
          </>
        )}
      </nav>

      {/* Tiêu đề trang & Đếm số lượng */}
      <div className="mt-4 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            {currentLandmark
              ? `Phòng trọ gần ${currentLandmark.name}`
              : propertyCategory
                ? `${categoryLabel(propertyCategory)} tại Cần Thơ`
                : 'Phòng trọ & Bất động sản thực tế Cần Thơ'}
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Hiện có <strong className="text-emerald-800">{total}</strong> tin đăng đã được chuyên viên
            Tây Đô Rental khảo sát và xác minh thực tế.
          </p>
        </div>

        {/* Thanh sắp xếp */}
        <div className="flex items-center gap-2 text-xs shrink-0">
          <span className="shrink-0 text-slate-500">Sắp xếp:</span>
          <SortSelect currentSort={sort ?? 'published_desc'} />
        </div>
      </div>

      {/* THANH TÌM KIẾM & BỘ LỌC HỢP NHẤT TOÀN DIỆN (UNIFIED SEARCH & FILTER BAR) */}
      <div className="mt-5 relative z-30">
        <UnifiedFilterBar landmarks={landmarks} />
      </div>

      {/* Bố cục Toàn Chiều Rộng 100%: Lưới Tin Đăng & Bản Đồ Thực Địa Thoáng Đãng */}
      <main className="mt-6 w-full relative z-10">
        {listings.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-xs">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-700">
              <IconSearch className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Không tìm thấy phòng trọ phù hợp
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Hãy thử nới rộng khoảng giá, thay đổi trường đại học hoặc xóa bớt các tiêu chí lọc.
            </p>
            <Link
              href="/phong-tro"
              className="mt-5 inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800 shadow"
            >
              Xem tất cả phòng trọ Cần Thơ
            </Link>
          </div>
        ) : (
          <ListingViewContainer listings={listings} landmarks={landmarks} />
        )}
      </main>
    </div>
  );
}
