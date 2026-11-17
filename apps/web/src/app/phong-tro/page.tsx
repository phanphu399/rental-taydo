import type { Metadata } from 'next';
import Link from 'next/link';
import {
  IconChevronDown,
  IconSearch,
} from '@/components/icons';
import { ListingFilterSidebar } from '@/components/listing-filter-sidebar';
import { ListingViewContainer } from '@/components/listing-view-container';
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
        <div className="flex items-center gap-2 text-xs">
          <span className="shrink-0 text-slate-500">Sắp xếp theo:</span>
          <div className="relative">
            <select
              defaultValue={sort ?? 'published_desc'}
              className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-semibold text-slate-800 shadow-2xs focus:border-emerald-600 focus:outline-none cursor-pointer"
            >
              <option value="published_desc">Mới nhất</option>
              <option value="price_asc">Giá: Thấp đến cao</option>
              <option value="price_desc">Giá: Cao đến thấp</option>
              <option value="area_desc">Diện tích: Lớn nhất</option>
              <option value="distance_asc">Khoảng cách: Gần nhất</option>
            </select>
            <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Bố cục 2 cột: Sidebar Lọc Sticky + Container Xem Grid/Map */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* Cột trái: Bộ lọc Desktop Sticky */}
        <aside className="hidden lg:block lg:col-span-1">
          <div className="sticky top-20">
            <ListingFilterSidebar />
          </div>
        </aside>

        {/* Cột phải: Danh sách tin đăng kết hợp Grid & Split Map */}
        <main className="lg:col-span-3">
          {listings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                <IconSearch className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Không tìm thấy phòng trọ phù hợp
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Hãy thử nới rộng khoảng giá, thay đổi trường đại học hoặc bỏ bớt các tiêu chí lọc.
              </p>
              <Link
                href="/phong-tro"
                className="mt-5 inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
              >
                Xem tất cả phòng trọ
              </Link>
            </div>
          ) : (
            <ListingViewContainer listings={listings} landmarks={landmarks} />
          )}
        </main>
      </div>
    </div>
  );
}
