import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  IconMapPin,
  IconSchool,
  IconShieldCheck,
} from '@/components/icons';
import { ListingCard } from '@/components/listing-card';
import { fetchLandmarkBySlug, fetchPublicListings } from '@/lib/api';

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const landmark = await fetchLandmarkBySlug(slug);
  if (!landmark) {
    return { title: 'Không tìm thấy địa điểm' };
  }
  return {
    title: `Phòng trọ gần ${landmark.name} Cần Thơ — Danh sách mới nhất`,
    description: `Tổng hợp phòng trọ, căn hộ mini gần ${landmark.name} trong bán kính 300m - 2km. 100% khảo sát thực tế, đi bộ hoặc xe máy cực tiện.`,
  };
}

export default async function LandmarkDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const landmark = await fetchLandmarkBySlug(slug);

  if (!landmark) {
    notFound();
  }

  // Lấy các phòng trọ gần landmark này, sắp xếp khoảng cách tăng dần
  const listingsRes = await fetchPublicListings({
    landmarkSlug: landmark.slug,
    sort: 'distance_asc',
    pageSize: 20,
  });

  const listings = listingsRes.data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-ink-500">
        <Link href="/" className="hover:text-brand-600">
          Trang chủ
        </Link>
        <span>/</span>
        <Link href="/#dai-hoc" className="hover:text-brand-600">
          Trường ĐH & Điểm mốc
        </Link>
        <span>/</span>
        <span className="font-semibold text-ink-800">{landmark.name}</span>
      </nav>

      {/* Hero Banner Địa điểm */}
      <div className="mt-4 overflow-hidden rounded-3xl bg-gradient-to-r from-brand-900 to-brand-800 p-6 text-white sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-white shadow-inner backdrop-blur-md">
              <IconSchool className="h-8 w-8 text-brand-300" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold backdrop-blur-md">
                <IconShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Điểm mốc sinh viên hot nhất
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Phòng trọ gần {landmark.name}
              </h1>
              <p className="mt-1 flex items-center gap-1 text-xs text-brand-100 sm:text-sm">
                <IconMapPin className="h-4 w-4 text-brand-300" />
                {landmark.address}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-md">
            <div>
              <div className="text-2xl font-extrabold text-accent-400">{listings.length}</div>
              <div className="text-[11px] text-brand-100">Phòng trọ quanh trường</div>
            </div>
          </div>
        </div>
      </div>

      {/* Danh sách phòng trọ quanh trường */}
      <div className="mt-8">
        <div className="flex items-center justify-between border-b border-ink-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-ink-900">
              Danh sách phòng trọ theo thứ tự gần nhất
            </h2>
            <p className="text-xs text-ink-500">
              Khoảng cách được tính chính xác từ cổng trường đến bán kính khu vực.
            </p>
          </div>
        </div>

        {listings.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-ink-200 bg-white p-12 text-center">
            <p className="text-sm text-ink-600">
              Hiện đang cập nhật thêm phòng trọ mới quanh {landmark.name}.
            </p>
            <Link
              href="/phong-tro"
              className="mt-4 inline-block rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white"
            >
              Xem phòng trọ ở khu vực lân cận
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
