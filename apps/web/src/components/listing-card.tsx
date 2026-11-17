'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type { PublicListingDto } from '../lib/api';
import { categoryLabel, formatArea, formatDistance, formatPrice } from '../lib/api';
import {
  IconEye,
  IconHeart,
  IconMapPin,
  IconSchool,
  IconShieldCheck,
  IconSnowflake,
} from './icons';

interface ListingCardProps {
  listing: PublicListingDto;
}

export function ListingCard({ listing }: ListingCardProps) {
  const [isLiked, setIsLiked] = useState(false);

  // Ảnh bìa
  const coverImage =
    listing.mediaAssets?.[0]?.url ??
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80';

  const href = `/phong-tro/${listing.slug}`;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-card">
      {/* Container Ảnh & Badges */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-ink-100">
        <Link href={href} className="block h-full w-full">
          <Image
            src={coverImage}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            unoptimized
          />
        </Link>

        {/* Gradient bóng đổ nhẹ */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Badge góc trên trái: Loại hình & Xác thực */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
            {categoryLabel(listing.propertyCategory)}
          </span>
          {listing.verifiedAt && (
            <span className="flex items-center gap-1 rounded-lg bg-brand-600/90 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              <IconShieldCheck className="h-3.5 w-3.5" />
              Đã xác thực
            </span>
          )}
        </div>

        {/* Nút Yêu thích góc trên phải */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            setIsLiked(!isLiked);
          }}
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/80 text-ink-700 backdrop-blur-md transition hover:scale-110 hover:bg-white"
          aria-label="Lưu tin yêu thích"
        >
          <IconHeart
            className={`h-4 w-4 ${isLiked ? 'fill-red-500 text-red-500' : 'text-ink-700'}`}
          />
        </button>

        {/* Badge góc dưới trái: Mốc gần nhất */}
        {listing.landmark && (
          <div className="absolute bottom-2.5 left-3 flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-xs font-medium text-ink-900 backdrop-blur-md">
            <IconSchool className="h-3.5 w-3.5 text-brand-600" />
            <span>
              Cách {listing.landmark.name}{' '}
              <strong className="text-brand-700">
                {formatDistance(listing.landmark.distanceM)}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Nội dung tin đăng */}
      <div className="flex flex-1 flex-col p-4">
        {/* Hàng Giá & Diện tích */}
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-lg font-bold text-accent-600">
            {formatPrice(listing.priceAmount, listing.priceUnit)}
          </div>
          <div className="rounded-md bg-ink-50 px-2 py-0.5 text-xs font-semibold text-ink-700">
            {formatArea(listing.areaM2)}
          </div>
        </div>

        {/* Tiêu đề tin */}
        <h3 className="mt-2 line-clamp-2 text-base font-semibold text-ink-900 transition group-hover:text-brand-700">
          <Link href={href}>{listing.title}</Link>
        </h3>

        {/* Địa chỉ công khai (đã bảo mật số nhà theo Luật 2) */}
        <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-500">
          <IconMapPin className="h-3.5 w-3.5 shrink-0 text-ink-400" />
          <span className="truncate">{listing.publicAddress}</span>
        </div>

        {/* Tags tiện ích nổi bật */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-ink-100 pt-3 text-[11px] text-ink-600">
          {listing.rentalDetails?.hasPrivateWc && (
            <span className="rounded bg-brand-50 px-1.5 py-0.5 font-medium text-brand-700">
              WC riêng
            </span>
          )}
          {listing.rentalDetails?.hasMezzanine && (
            <span className="rounded bg-brand-50 px-1.5 py-0.5 font-medium text-brand-700">
              Gác lửng
            </span>
          )}
          {listing.rentalDetails?.amenities?.['airConditioner'] && (
            <span className="flex items-center gap-0.5 rounded bg-blue-50 px-1.5 py-0.5 font-medium text-blue-700">
              <IconSnowflake className="h-3 w-3" />
              Máy lạnh
            </span>
          )}
          {listing.units && listing.units.length > 0 && (
            <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700">
              Còn {listing.units.reduce((s, u) => s + u.availableRoomCount, 0)} phòng trống
            </span>
          )}
        </div>

        {/* Footer Card: Lượt xem & CTA */}
        <div className="mt-auto flex items-center justify-between pt-3 text-xs text-ink-400">
          <span className="flex items-center gap-1">
            <IconEye className="h-3.5 w-3.5" />
            {listing.viewCount} lượt xem
          </span>
          <Link
            href={href}
            className="font-semibold text-brand-600 transition group-hover:translate-x-0.5 group-hover:text-brand-700"
          >
            Chi tiết →
          </Link>
        </div>
      </div>
    </article>
  );
}
