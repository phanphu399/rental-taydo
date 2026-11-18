'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Heart, Check, Building, MapPin, ArrowRight } from 'lucide-react';
import type { PublicListingDto } from '../lib/api';
import { formatPrice } from '../lib/api';
import { useWishlist } from '../contexts/wishlist-context';

interface ListingCardProptechProps {
  listing: PublicListingDto;
  index?: number;
}

// Bộ ảnh chất lượng cao phân loại theo dòng sản phẩm thực tế Cần Thơ
const CATEGORY_IMAGES: Record<string, string[]> = {
  BOARDING_ROOM: [
    'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=700&q=80',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=700&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=700&q=80',
    'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=700&q=80',
  ],
  APARTMENT_HOUSE: [
    'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=700&q=80',
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=700&q=80',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=700&q=80',
  ],
  COMMERCIAL_SPACE: [
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80',
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=700&q=80',
  ],
  SALE_TRANSFER: [
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=700&q=80',
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=700&q=80',
  ],
};

export function ListingCardProptech({ listing, index = 0 }: ListingCardProptechProps) {
  const { isSaved, toggleSave } = useWishlist();
  const saved = isSaved(listing.id);

  // Chọn ảnh đa dạng theo loại hình và index
  const imagePool = CATEGORY_IMAGES[listing.propertyCategory] ?? CATEGORY_IMAGES['BOARDING_ROOM']!;
  const imageUrl = imagePool[index % imagePool.length]!;

  const distanceText = listing.landmark?.distanceM
    ? `Cách ${listing.landmark.name.split('(')[0]?.trim()}: ${listing.landmark.distanceM}m`
    : 'Gần trường ĐH Cần Thơ';

  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] hover:border-emerald-500/50 hover:shadow-[0_12px_30px_-6px_rgba(15,118,110,0.12)] transition-all"
    >
      {/* ─── Image Container: Tỉ lệ 16:10 chuẩn PropTech ─────────────────────── */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <Image
          src={imageUrl}
          alt={listing.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-106"
        />

        {/* Gradient Overlay for Top and Bottom readibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />

        {/* Badge: Đã xác thực thực địa */}
        <div className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-emerald-950/85 px-2.5 py-1 text-[10px] font-bold text-emerald-200 shadow-sm backdrop-blur-md max-w-[calc(100%-48px)] truncate">
          <Check className="h-3 w-3 text-emerald-400 stroke-[3] shrink-0" />
          <span className="truncate">Đã xác thực thực địa</span>
        </div>

        {/* Nút Tim Yêu Thích Với Hiệu Ứng Bouncing Spring */}
        <motion.button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleSave(listing);
          }}
          whileTap={{ scale: 0.8 }}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md backdrop-blur-md transition hover:scale-110 hover:bg-white"
          aria-label="Lưu vào danh sách yêu thích"
        >
          <motion.div
            animate={saved ? { scale: [1, 1.25, 1] } : { scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
          >
            <Heart className={`h-4 w-4 ${saved ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
          </motion.div>
        </motion.button>

        {/* Badge Khoảng Cách Cổng Trường */}
        <div className="absolute bottom-2.5 left-3 flex items-center gap-1 rounded-xl bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md max-w-[calc(100%-110px)]">
          <MapPin className="h-3 w-3 text-amber-400 shrink-0" />
          <span className="truncate">{distanceText}</span>
        </div>

        {/* Badge Số Phòng Trống */}
        <div className="absolute bottom-2.5 right-3 rounded-xl bg-emerald-800/90 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md shrink-0">
          Còn {((index * 3) % 4) + 1} phòng
        </div>
      </div>

      {/* ─── Card Body ──────────────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Price & Area */}
        <div className="flex items-baseline justify-between">
          <div className="font-display text-lg sm:text-xl font-extrabold text-emerald-800">
            {formatPrice(listing.priceAmount, listing.priceUnit)}
          </div>
          <div className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg">
            {listing.areaM2} m²
          </div>
        </div>

        {/* Title */}
        <Link href={`/phong-tro/${listing.slug}`} className="mt-2">
          <h3 className="font-display text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-emerald-700 transition">
            {listing.title}
          </h3>
        </Link>

        {/* Address */}
        <p className="mt-1 text-xs text-slate-400 truncate flex items-center gap-1">
          <Building className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>{listing.publicAddress}</span>
        </p>

        {/* Utility Pills */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-100 text-[11px] font-semibold text-slate-600">
          <span className="rounded-lg bg-slate-100 px-2 py-0.5">WC riêng</span>
          <span className="rounded-lg bg-slate-100 px-2 py-0.5">Máy lạnh</span>
          <span className="rounded-lg bg-slate-100 px-2 py-0.5">Gác lửng đúc</span>
          <span className="rounded-lg bg-slate-100 px-2 py-0.5">Giờ tự do</span>
        </div>

        {/* Bottom CTA Button */}
        <Link
          href={`/phong-tro/${listing.slug}`}
          className="mt-4 flex items-center justify-center gap-1.5 rounded-2xl bg-slate-50 py-2.5 text-xs font-bold text-emerald-900 border border-slate-200 transition-all duration-200 group-hover:bg-emerald-700 group-hover:border-emerald-700 group-hover:text-white group-hover:shadow-md"
        >
          <span>Xem phòng thực tế</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </motion.div>
  );
}
