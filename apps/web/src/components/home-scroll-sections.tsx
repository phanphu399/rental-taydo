'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Building2, Store, Layers, DoorOpen } from 'lucide-react';
import type { PublicListingDto } from '../lib/api';
import { ListingCardProptech } from './listing-card-proptech';

interface HomeScrollSectionsProps {
  boardingRooms: PublicListingDto[];
  apartments: PublicListingDto[];
  commercialAndSales: PublicListingDto[];
}

type CategoryTabKey = 'ALL' | 'BOARDING_ROOM' | 'APARTMENT_HOUSE' | 'COMMERCIAL_SPACE';

export function HomeScrollSections({
  boardingRooms,
  apartments,
  commercialAndSales,
}: HomeScrollSectionsProps) {
  const [activeTab, setActiveTab] = useState<CategoryTabKey>('ALL');

  const totalCount = boardingRooms.length + apartments.length + commercialAndSales.length;

  const TABS = [
    {
      key: 'ALL' as const,
      label: 'Tất cả',
      count: totalCount,
      icon: Layers,
    },
    {
      key: 'BOARDING_ROOM' as const,
      label: 'Phòng trọ sinh viên',
      count: boardingRooms.length,
      icon: DoorOpen,
    },
    {
      key: 'APARTMENT_HOUSE' as const,
      label: 'Căn hộ mini & Studio',
      count: apartments.length,
      icon: Building2,
    },
    {
      key: 'COMMERCIAL_SPACE' as const,
      label: 'Mặt bằng & Nhà bán',
      count: commercialAndSales.length,
      icon: Store,
    },
  ];

  // Danh sách hiển thị theo tab hiện tại (tối đa 8 phòng để trang thoáng đãng)
  const currentListings =
    activeTab === 'BOARDING_ROOM'
      ? boardingRooms.slice(0, 8)
      : activeTab === 'APARTMENT_HOUSE'
      ? apartments.slice(0, 8)
      : activeTab === 'COMMERCIAL_SPACE'
      ? commercialAndSales.slice(0, 8)
      : [...boardingRooms.slice(0, 4), ...apartments.slice(0, 2), ...commercialAndSales.slice(0, 2)];

  const viewAllHref =
    activeTab === 'BOARDING_ROOM'
      ? '/phong-tro?category=BOARDING_ROOM'
      : activeTab === 'APARTMENT_HOUSE'
      ? '/phong-tro?category=APARTMENT_HOUSE'
      : activeTab === 'COMMERCIAL_SPACE'
      ? '/phong-tro?category=COMMERCIAL_SPACE'
      : '/phong-tro';

  return (
    <section id="danh-sach-noi-bat" className="py-12 sm:py-16 bg-white border-t border-slate-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Header hàng ngang: Tiêu đề bên trái, Tabs bên phải */}
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end border-b border-slate-100 pb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Khảo sát thực tế · Cập nhật mới nhất
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-900 mt-1 tracking-tight">
              Phòng trọ & Căn hộ mới đăng
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 max-w-xl">
              100% tin đăng được đo kiểm điện nước, kiểm tra cao độ ngập triều cường và bảo mật số nhà 150m.
            </p>
          </div>

          {/* Interactive Category Tabs (Cuộn ngang êm ái trên mobile chống tràn) */}
          <div className="flex items-center gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200/80 overflow-x-auto max-w-full scrollbar-none shrink-0">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 relative z-10" />
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={`relative z-10 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200/90 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                  {isActive && (
                    <motion.div
                      layoutId="activeCategoryHomeTab"
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-emerald-800 to-teal-700"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lưới hiển thị danh sách phòng (Gọn gàng, thoáng đãng, 3 cột) */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {currentListings.map((listing, idx) => (
              <ListingCardProptech key={listing.id} listing={listing} index={idx} />
            ))}
          </motion.div>
        </AnimatePresence>

        {/* Nút Xem tất cả danh sách */}
        <div className="mt-10 text-center">
          <Link
            href={viewAllHref}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3 text-xs font-bold text-slate-800 shadow-xs hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-900 transition-all group"
          >
            <span>Khám phá toàn bộ {totalCount} bất động sản tại Cần Thơ</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 text-emerald-700" />
          </Link>
        </div>
      </div>
    </section>
  );
}
