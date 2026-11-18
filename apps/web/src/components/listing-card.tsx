'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type { PublicListingDto } from '../lib/api';
import { categoryLabel, formatArea, formatDistance, formatPrice } from '../lib/api';
import { useWishlist } from '../contexts/wishlist-context';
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
  const { isSaved, toggleSave } = useWishlist();
  const saved = isSaved(listing.id);

  // Ảnh bìa với fallback an toàn khi mất mạng hoặc ảnh lỗi
  const initialCover =
    listing.mediaAssets?.[0]?.url ??
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80';
  const [imgSrc, setImgSrc] = useState(initialCover);

  const href = `/phong-tro/${listing.slug}`;

  // Tính số phòng trống
  const availableRooms = listing.units?.reduce((sum, u) => sum + (u.availableRoomCount ?? 0), 0) ?? 0;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500 hover:shadow-lg">
      {/* Container Ảnh & Badges */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <Link href={href} className="block h-full w-full">
          <Image
            src={imgSrc}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            onError={() => setImgSrc('/images/placeholder.svg')}
          />
        </Link>

        {/* Gradient bóng đổ nhẹ */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Badge góc trên trái: Xác thực & Loại hình */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-48px)]">
          <span className="flex items-center gap-1 rounded-lg bg-emerald-700/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-md shrink-0">
            <IconShieldCheck className="h-3.5 w-3.5" />
            Đã xác thực thực địa
          </span>
          <span className="rounded-lg bg-black/60 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-md shrink-0">
            {categoryLabel(listing.propertyCategory)}
          </span>
        </div>

        {/* Nút Yêu thích góc trên phải */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleSave(listing);
          }}
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-700 backdrop-blur-md transition hover:scale-110 hover:bg-white shadow-sm"
          aria-label="Lưu tin yêu thích"
          title={saved ? 'Bỏ lưu' : 'Lưu tin này'}
        >
          <IconHeart
            className={`h-4 w-4 ${saved ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`}
          />
        </button>

        {/* Badge góc dưới trái: Khoảng cách tới trường & Số phòng trống */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-xs">
          {listing.landmark ? (
            <div className="flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 font-semibold text-slate-900 shadow-sm backdrop-blur-md min-w-0 flex-1">
              <IconSchool className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
              <span className="truncate">
                Cách {listing.landmark.name}{' '}
                <strong className="text-emerald-800">
                  {formatDistance(listing.landmark.distanceM)}
                </strong>
              </span>
            </div>
          ) : (
            <div />
          )}

          {availableRooms > 0 && (
            <span className="shrink-0 rounded-md bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
              Còn {availableRooms} phòng
            </span>
          )}
        </div>
      </div>

      {/* Nội dung tin đăng */}
      <div className="flex flex-1 flex-col p-4">
        {/* Hàng Giá & Diện tích */}
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-lg font-black text-amber-700 tracking-tight">
            {formatPrice(listing.priceAmount, listing.priceUnit)}
          </div>
          <div className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
            {formatArea(listing.areaM2)}
          </div>
        </div>

        {/* Tiêu đề tin */}
        <h3 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 transition group-hover:text-emerald-700 leading-snug">
          <Link href={href}>{listing.title}</Link>
        </h3>

        {/* Địa chỉ công khai (Đã bảo mật theo Luật 2) */}
        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <IconMapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span className="truncate">{listing.publicAddress}</span>
        </div>

        {/* Hàng icon tiện ích nhỏ gọn (Modern PropTech) */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
          {listing.rentalDetails?.hasPrivateWc && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5 font-semibold text-slate-700 border border-slate-100">
              ✓ WC riêng
            </span>
          )}
          {listing.rentalDetails?.hasMezzanine && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5 font-semibold text-slate-700 border border-slate-100">
              ✓ Gác lửng
            </span>
          )}
          {listing.rentalDetails?.amenities?.['airConditioner'] && (
            <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 border border-blue-100">
              <IconSnowflake className="h-3 w-3" />
              Máy lạnh
            </span>
          )}
        </div>

        {/* Footer Card: Lượt xem & CTA */}
        <div className="mt-auto flex items-center justify-between pt-3 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <IconEye className="h-3.5 w-3.5" />
            {listing.viewCount} xem
          </span>
          <Link
            href={href}
            className="font-bold text-emerald-700 transition group-hover:translate-x-0.5 group-hover:text-emerald-800"
          >
            Chi tiết phòng →
          </Link>
        </div>
      </div>
    </article>
  );
}
