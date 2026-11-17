'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap,
  MapPin,
  Building,
  Coins,
  DoorOpen,
  ArrowRight,
  Check,
  Heart,
} from 'lucide-react';
import type { PublicLandmarkDto, PublicListingDto } from '../lib/api';
import { formatPrice } from '../lib/api';
import { useWishlist } from '../contexts/wishlist-context';

interface CampusExplorerProps {
  landmarks: PublicLandmarkDto[];
  listings: PublicListingDto[];
}

interface CampusTabConfig {
  slug: string;
  name: string;
  shortName: string;
  icon: string;
  avgDistance: string;
  priceRange: string;
  availableCount: number;
  highlightText: string;
}

const CAMPUS_CONFIGS: CampusTabConfig[] = [
  {
    slug: 'dai-hoc-can-tho-khu-2',
    name: 'Đại học Cần Thơ (Khu II)',
    shortName: 'ĐH Cần Thơ Khu 2',
    icon: '🎓',
    avgDistance: '< 400m (3-5 phút đi bộ)',
    priceRange: '1.6 - 2.8 triệu/tháng',
    availableCount: 42,
    highlightText: 'Tập trung nhiều phòng trọ gác lửng, giờ giấc tự do tại đường 3/2, hẻm 51, bờ hồ Bún Xáng.',
  },
  {
    slug: 'dai-hoc-y-duoc-can-tho',
    name: 'Đại học Y Dược Cần Thơ',
    shortName: 'ĐH Y Dược',
    icon: '🏥',
    avgDistance: '< 600m (5 phút xe máy)',
    priceRange: '1.8 - 3.2 triệu/tháng',
    availableCount: 28,
    highlightText: 'Khu vực đường Nguyễn Văn Cừ & An Khánh, an ninh cao, gần Bệnh viện ĐH Y Dược.',
  },
  {
    slug: 'dai-hoc-fpt-can-tho',
    name: 'Đại học FPT Cần Thơ',
    shortName: 'ĐH FPT',
    icon: '💻',
    avgDistance: '< 1.2km (cực tiện xe buýt)',
    priceRange: '1.5 - 2.4 triệu/tháng',
    availableCount: 19,
    highlightText: 'Phòng trọ mới xây, thoáng mát tại KDC An Bình & cầu Cái Răng, chi phí điện nước chuẩn.',
  },
  {
    slug: 'dai-hoc-nam-can-tho',
    name: 'Đại học Nam Cần Thơ',
    shortName: 'ĐH Nam Cần Thơ',
    icon: '🏛️',
    avgDistance: '< 800m (đi xe 4 phút)',
    priceRange: '1.4 - 2.2 triệu/tháng',
    availableCount: 24,
    highlightText: 'Giá mềm, diện tích rộng rãi, nhiều nhà nguyên căn chia phòng cho nhóm sinh viên.',
  },
  {
    slug: 'dai-hoc-ky-thuat-cong-nghe-can-tho',
    name: 'ĐH Kỹ Thuật - Công Nghệ',
    shortName: 'ĐH KTCN',
    icon: '⚙️',
    avgDistance: '< 500m (đi bộ thuận tiện)',
    priceRange: '1.7 - 2.8 triệu/tháng',
    availableCount: 16,
    highlightText: 'Nằm ngay trung tâm Ninh Kiều, di chuyển nhanh sang đường Nguyễn Văn Cừ và Cách Mạng Tháng 8.',
  },
  {
    slug: 'kdc-91b',
    name: 'KDC 91B & Chợ Da Liễu',
    shortName: 'KDC 91B',
    icon: '🏘️',
    avgDistance: 'Khu dân cư sầm uất',
    priceRange: '2.0 - 3.5 triệu/tháng',
    availableCount: 31,
    highlightText: 'Đường bàn cờ rộng 12m, không ngập nước, nhiều quán ăn sinh viên và siêu thị tiện lợi.',
  },
  {
    slug: 'kdt-nam-can-tho-hung-phu',
    name: 'KĐT Nam Cần Thơ (Hưng Phú)',
    shortName: 'KĐT Hưng Phú',
    icon: '🌳',
    avgDistance: 'Qua cầu Quang Trung 3 phút',
    priceRange: '2.2 - 4.5 triệu/tháng',
    availableCount: 20,
    highlightText: 'Căn hộ mini & nhà nguyên căn yên tĩnh, view sông Hậu, phù hợp sinh viên Y Dược & người đi làm.',
  },
  {
    slug: 'vincom-xuan-khanh',
    name: 'Vincom Xuân Khánh & Bến Ninh Kiều',
    shortName: 'Vincom Xuân Khánh',
    icon: '🛍️',
    avgDistance: 'Trung tâm Ninh Kiều',
    priceRange: '2.5 - 5.0 triệu/tháng',
    availableCount: 25,
    highlightText: 'Khu vực nhộn nhịp nhất Cần Thơ, đầy đủ tiện ích mua sắm, cafe học tập và ăn uống.',
  },
];

export function CampusExplorer({ landmarks: _landmarks, listings }: CampusExplorerProps) {
  const [activeSlug, setActiveSlug] = useState<string>(CAMPUS_CONFIGS[0]?.slug ?? 'dai-hoc-can-tho-khu-2');
  const { toggleSave, isSaved } = useWishlist();

  const currentConfig = CAMPUS_CONFIGS.find((c) => c.slug === activeSlug) ?? CAMPUS_CONFIGS[0]!;

  // Lọc 3 phòng trọ gần trường này nhất (hoặc fallback nếu chưa đủ tin thuộc trường)
  const matchedListings = listings.filter((l) => l.landmark?.slug === activeSlug);
  const displayListings =
    matchedListings.length >= 3
      ? matchedListings.slice(0, 3)
      : [...matchedListings, ...listings.filter((l) => l.landmark?.slug !== activeSlug)].slice(0, 3);

  return (
    <div className="space-y-6">
      {/* ─── Hàng Trên: Kinetic Pills Chọn Nhanh Có Icon ─────────────────────── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {CAMPUS_CONFIGS.map((campus) => {
          const isActive = activeSlug === campus.slug;
          return (
            <button
              key={campus.slug}
              type="button"
              onClick={() => setActiveSlug(campus.slug)}
              className={`relative flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-white shadow-md shadow-emerald-800/20'
                  : 'bg-white border border-slate-200/90 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50'
              }`}
            >
              <span className="text-base">{campus.icon}</span>
              <span className="relative z-10">{campus.shortName}</span>
              {isActive && (
                <motion.div
                  layoutId="activeCampusPill"
                  className="absolute inset-0 rounded-2xl bg-gradient-to-r from-emerald-800 to-teal-700"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* ─── Khung Hiển Thị Mượt Mà Với AnimatePresence ─────────────────────── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSlug}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.04)] backdrop-blur-xl"
        >
          {/* Header Thông Tin Trường & Chỉ Số Nhanh */}
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wider">
                <GraduationCap className="h-4 w-4" />
                <span>Khu vực sinh viên trọng điểm</span>
              </div>
              <h3 className="font-display mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
                {currentConfig.name}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-2xl">
                {currentConfig.highlightText}
              </p>
            </div>

            {/* 3 Thẻ Chỉ Số Thông Minh (Campus Stats) */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 px-3.5 py-2">
                <span className="block text-[10px] font-bold uppercase text-emerald-800/80">
                  Khoảng cách trung bình
                </span>
                <span className="text-xs font-extrabold text-emerald-950 flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3 w-3 text-emerald-700" />
                  {currentConfig.avgDistance}
                </span>
              </div>

              <div className="rounded-2xl border border-amber-100 bg-amber-50/80 px-3.5 py-2">
                <span className="block text-[10px] font-bold uppercase text-amber-800/80">
                  Mức giá phổ biến
                </span>
                <span className="text-xs font-extrabold text-amber-950 flex items-center gap-1 mt-0.5">
                  <Coins className="h-3 w-3 text-amber-700" />
                  {currentConfig.priceRange}
                </span>
              </div>

              <div className="rounded-2xl border border-blue-100 bg-blue-50/80 px-3.5 py-2">
                <span className="block text-[10px] font-bold uppercase text-blue-800/80">
                  Phòng đang trống
                </span>
                <span className="text-xs font-extrabold text-blue-950 flex items-center gap-1 mt-0.5">
                  <DoorOpen className="h-3 w-3 text-blue-700" />
                  {currentConfig.availableCount} phòng sẵn sàng
                </span>
              </div>
            </div>
          </div>

          {/* 3 Phòng Trọ Nổi Bật Nhất Quanh Khu Vực Này */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                3 Phòng trọ tiêu biểu vừa kiểm duyệt gần {currentConfig.shortName}:
              </span>
              <Link
                href={`/phong-tro?landmarkSlug=${currentConfig.slug}`}
                className="group flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 transition"
              >
                <span>Xem tất cả {currentConfig.availableCount} phòng quanh đây</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {displayListings.map((listing, index) => {
                const isItemSaved = isSaved(listing.id);
                const sampleImages = [
                  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=700&q=80',
                  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=700&q=80',
                  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=700&q=80',
                ];
                const cardImg = sampleImages[index % sampleImages.length]!;

                return (
                  <motion.div
                    key={listing.id}
                    whileHover={{ y: -5 }}
                    transition={{ duration: 0.25 }}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm hover:border-emerald-400 hover:shadow-lg transition-all"
                  >
                    {/* Image Container with 16:10 Ratio & Zoom Effect */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      <Image
                        src={cardImg}
                        alt={listing.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 360px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />

                      {/* Verified Badge */}
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full bg-emerald-950/85 px-2.5 py-1 text-[10px] font-bold text-emerald-200 backdrop-blur-md">
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>Đã xác minh thực địa</span>
                      </div>

                      {/* Heart Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleSave(listing);
                        }}
                        className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md backdrop-blur-md transition hover:scale-110 active:scale-95"
                        aria-label="Lưu phòng"
                      >
                        <Heart className={`h-4 w-4 ${isItemSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>

                      {/* Distance Badge */}
                      <div className="absolute bottom-2.5 left-2.5 rounded-lg bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                        📍 Cách {currentConfig.shortName}: 350m
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex flex-1 flex-col p-4">
                      {/* Price & Area */}
                      <div className="flex items-baseline justify-between">
                        <div className="text-base font-extrabold text-emerald-800">
                          {formatPrice(listing.priceAmount, listing.priceUnit)}
                        </div>
                        <div className="text-xs font-semibold text-slate-500">
                          {listing.areaM2} m²
                        </div>
                      </div>

                      {/* Title */}
                      <Link href={`/phong-tro/${listing.slug}`}>
                        <h4 className="mt-1.5 text-xs font-bold text-slate-900 line-clamp-1 group-hover:text-emerald-700 transition">
                          {listing.title}
                        </h4>
                      </Link>

                      {/* Address */}
                      <p className="mt-1 text-[11px] text-slate-400 truncate flex items-center gap-1">
                        <Building className="h-3 w-3 shrink-0" />
                        {listing.publicAddress}
                      </p>

                      {/* Feature Pills */}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100 text-[10px] text-slate-600 font-medium">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">WC riêng</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">Máy lạnh</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">Gác lửng đúc</span>
                        <span className="ml-auto text-emerald-700 font-bold">Còn 2 phòng</span>
                      </div>

                      {/* CTA link */}
                      <Link
                        href={`/phong-tro/${listing.slug}`}
                        className="mt-3 flex items-center justify-center gap-1 rounded-xl bg-slate-50 py-2 text-xs font-bold text-emerald-800 transition group-hover:bg-emerald-700 group-hover:text-white"
                      >
                        <span>Xem chi tiết & Đặt lịch xem</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
