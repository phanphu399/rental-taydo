'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  Search,
  MapPin,
  Coins,
  ChevronDown,
  Wifi,
  Droplets,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import type { PropertyCategory } from '../lib/api';

const TABS: { id: PropertyCategory; label: string }[] = [
  { id: 'BOARDING_ROOM', label: 'Phòng trọ' },
  { id: 'APARTMENT_HOUSE', label: 'Căn hộ mini' },
  { id: 'COMMERCIAL_SPACE', label: 'Mặt bằng' },
  { id: 'SALE_TRANSFER', label: 'Nhà bán' },
];

const LANDMARK_OPTIONS = [
  { label: 'Tất cả trường & khu vực Cần Thơ', value: '' },
  { label: '🎓 ĐH Cần Thơ (Khu II - Đường 3/2)', value: 'dai-hoc-can-tho-khu-2' },
  { label: '🏥 ĐH Y Dược Cần Thơ (Nguyễn Văn Cừ)', value: 'dai-hoc-y-duoc-can-tho' },
  { label: '💻 ĐH FPT Cần Thơ (An Bình)', value: 'dai-hoc-fpt-can-tho' },
  { label: '🏛️ ĐH Nam Cần Thơ (Nam Sông Hậu)', value: 'dai-hoc-nam-can-tho' },
  { label: '⚙️ ĐH Kỹ Thuật - Công Nghệ Cần Thơ', value: 'dai-hoc-ky-thuat-cong-nghe-can-tho' },
  { label: '🏘️ KDC 91B & Chợ Da Liễu (An Khánh)', value: 'kdc-91b' },
  { label: '🌳 KĐT Nam Cần Thơ (Hưng Phú - Cái Răng)', value: 'kdt-nam-can-tho-hung-phu' },
  { label: '🛍️ Vincom Xuân Khánh & Bến Ninh Kiều', value: 'vincom-xuan-khanh' },
];

const PRICE_OPTIONS = [
  { label: 'Tất cả mức giá', min: undefined, max: undefined },
  { label: 'Dưới 1.5 triệu/tháng', min: undefined, max: 1500000 },
  { label: '1.5 - 2.5 triệu/tháng', min: 1500000, max: 2500000 },
  { label: '2.5 - 4.0 triệu/tháng', min: 2500000, max: 4000000 },
  { label: 'Trên 4.0 triệu/tháng', min: 4000000, max: undefined },
];

const QUICK_TAGS = [
  { label: '🎓 Gần ĐH Cần Thơ Khu 2', landmarkSlug: 'dai-hoc-can-tho-khu-2' },
  { label: '❄️ Có máy lạnh', category: 'BOARDING_ROOM' as const },
  { label: '🪜 Có gác lửng cao ráo', category: 'BOARDING_ROOM' as const },
  { label: '💰 Dưới 2 triệu/tháng', maxPrice: 2000000 },
];

export function HeroAsymmetric() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<PropertyCategory>('BOARDING_ROOM');
  const [selectedLandmark, setSelectedLandmark] = useState('');
  const [priceRangeIndex, setPriceRangeIndex] = useState(0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (selectedCategory) sp.set('category', selectedCategory);
    if (selectedLandmark) sp.set('landmarkSlug', selectedLandmark);

    const priceOpt = PRICE_OPTIONS[priceRangeIndex];
    if (priceOpt?.min) sp.set('minPrice', priceOpt.min.toString());
    if (priceOpt?.max) sp.set('maxPrice', priceOpt.max.toString());

    router.push(`/phong-tro?${sp.toString()}`);
  };

  const handleQuickTagClick = (tag: (typeof QUICK_TAGS)[number]) => {
    const sp = new URLSearchParams();
    if (tag.category) sp.set('category', tag.category);
    if (tag.landmarkSlug) sp.set('landmarkSlug', tag.landmarkSlug);
    if (tag.maxPrice) sp.set('maxPrice', tag.maxPrice.toString());
    router.push(`/phong-tro?${sp.toString()}`);
  };

  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24">
      {/* Background Lighting & Depth: Ambient radial mesh gradients */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-[550px] w-[900px] rounded-full bg-gradient-to-tr from-emerald-500/15 via-teal-400/10 to-amber-400/10 blur-3xl" />
        <div className="absolute top-1/3 -left-40 h-[400px] w-[400px] rounded-full bg-emerald-600/10 blur-3xl" />
        <div className="absolute top-1/4 -right-40 h-[450px] w-[450px] rounded-full bg-amber-400/10 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* CỘT TRÁI: Tiêu đề, badge động & Thanh tìm kiếm kính mờ */}
          <div className="lg:col-span-7 space-y-6 text-left">
            {/* Pulse Status Badge */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2.5 rounded-full border border-emerald-600/20 bg-emerald-50/80 px-4 py-1.5 text-xs font-semibold text-emerald-900 shadow-sm backdrop-blur-md"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600" />
              </span>
              <span>Hơn 120+ phòng trống vừa được khảo sát thực địa tuần này tại Cần Thơ</span>
            </motion.div>

            {/* High Contrast Bold Headline */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.02em] text-slate-900 leading-[1.12]">
                Tìm phòng trọ Cần Thơ —{' '}
                <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-amber-600 bg-clip-text text-transparent">
                  Đúng thực tế, không tin ảo.
                </span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
                100% phòng trọ sinh viên & căn hộ mini được chuyên viên Tây Đô đến tận nơi đo đạc,
                quay video và kiểm tra công tơ điện. Bảo mật bán kính 150m, miễn phí dẫn xem phòng.
              </p>
            </motion.div>

            {/* Floating Glass Search Dock */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="rounded-3xl border border-slate-200/80 bg-white/80 p-3 sm:p-4 shadow-[0_12px_40px_rgb(0,0,0,0.06)] backdrop-blur-xl"
            >
              {/* Category Tabs with Animated Pill indicator */}
              <div className="flex items-center gap-1 border-b border-slate-100 pb-3">
                {TABS.map((tab) => {
                  const isSelected = selectedCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedCategory(tab.id)}
                      className={`relative rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                        isSelected ? 'text-emerald-950' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <span className="relative z-10">{tab.label}</span>
                      {isSelected && (
                        <motion.div
                          layoutId="activeHeroTab"
                          className="absolute inset-0 rounded-xl bg-emerald-100/80 border border-emerald-300/60 shadow-sm"
                          transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Form Input Dock: Ngang trên desktop */}
              <form onSubmit={handleSearch} className="mt-3 grid gap-2.5 sm:grid-cols-12 sm:items-center">
                {/* Trường ĐH / Khu vực */}
                <div className="sm:col-span-5 relative flex items-center rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 transition focus-within:border-emerald-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-600/10">
                  <MapPin className="h-4 w-4 text-emerald-700 shrink-0 mr-2" />
                  <div className="flex-1 min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Trường ĐH / Khu vực
                    </span>
                    <select
                      value={selectedLandmark}
                      onChange={(e) => setSelectedLandmark(e.target.value)}
                      className="w-full bg-transparent text-xs font-semibold text-slate-900 outline-none truncate cursor-pointer"
                    >
                      {LANDMARK_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <ChevronDown className="pointer-events-none h-3.5 w-3.5 text-slate-400 shrink-0 ml-1" />
                </div>

                {/* Khoảng giá */}
                <div className="sm:col-span-4 relative flex items-center rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 transition focus-within:border-emerald-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-600/10">
                  <Coins className="h-4 w-4 text-amber-600 shrink-0 mr-2" />
                  <div className="flex-1 min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Khoảng giá thuê
                    </span>
                    <select
                      value={priceRangeIndex}
                      onChange={(e) => setPriceRangeIndex(Number(e.target.value))}
                      className="w-full bg-transparent text-xs font-semibold text-slate-900 outline-none truncate cursor-pointer"
                    >
                      {PRICE_OPTIONS.map((opt, idx) => (
                        <option key={opt.label} value={idx}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <ChevronDown className="pointer-events-none h-3.5 w-3.5 text-slate-400 shrink-0 ml-1" />
                </div>

                {/* Nút Tìm Kiếm Nổi Bật có Glow Hover */}
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="group relative flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 px-5 py-3.5 text-xs font-bold text-white shadow-lg shadow-emerald-700/25 transition-all duration-300 hover:shadow-emerald-700/40 hover:scale-[1.02] active:scale-95"
                  >
                    <Search className="h-4 w-4 transition-transform group-hover:rotate-12" />
                    <span>Tìm phòng</span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-70 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </form>

              {/* Quick Suggestion Chips */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-slate-400 mr-1 flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-amber-500" />
                  Gợi ý nhanh:
                </span>
                {QUICK_TAGS.map((tag) => (
                  <button
                    key={tag.label}
                    type="button"
                    onClick={() => handleQuickTagClick(tag)}
                    className="rounded-full border border-slate-200/80 bg-slate-100/70 px-3 py-1 text-[11px] font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    {tag.label}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>

          {/* CỘT PHẢI: INTERACTIVE VISUAL SHOWCASE (ĐIỂM NHẤN "WOW") */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            {/* Concentric Radar Ring Background (150m Perimeter Simulation) */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="h-80 w-80 rounded-full border border-emerald-500/20 bg-emerald-500/5 animate-pulse" />
              <div className="absolute h-[420px] w-[420px] rounded-full border border-emerald-500/15" />
              <div className="absolute h-[520px] w-[520px] rounded-full border border-dashed border-emerald-500/10" />
            </div>

            {/* Main Interactive Room Showcase Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-3.5 shadow-[0_20px_50px_rgba(15,118,110,0.12)] backdrop-blur-xl"
            >
              {/* Image Preview with Watermark & Live Tags */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100 shadow-inner">
                <Image
                  src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80"
                  alt="Phòng trọ thực tế Xuân Khánh Cần Thơ"
                  fill
                  sizes="(max-width: 768px) 100vw, 420px"
                  className="object-cover transition-transform duration-700 hover:scale-105"
                  priority
                />

                {/* Radar Pulse Beacon on Simulated Room Map Location */}
                <div className="absolute top-4 left-4 flex items-center gap-2 rounded-full bg-slate-900/85 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md shadow-md">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-90" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                  <span>Phòng trọ Xuân Khánh (Đã kiểm tra 100%)</span>
                </div>

                {/* Price Tag in Corner */}
                <div className="absolute bottom-3 right-3 rounded-2xl bg-emerald-800/95 px-3.5 py-1.5 text-xs font-black text-white shadow-lg backdrop-blur-md">
                  2.600.000 đ<span className="text-[10px] font-normal text-emerald-200">/tháng</span>
                </div>
              </div>

              {/* Room Highlights Info */}
              <div className="p-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-semibold text-slate-800">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Phòng gác lửng đúc • Máy lạnh inverter
                  </span>
                  <span className="font-bold text-emerald-700">Còn 2 phòng trống</span>
                </div>
              </div>

              {/* 3 FLOATING BADGES (STAGGERED GENTLE FLOAT EFFECT) */}
              {/* Badge 1: Top Right */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
                className="absolute -top-5 -right-3 sm:-right-6 flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 py-2 text-xs font-bold text-slate-800 shadow-xl backdrop-blur-md"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-teal-100 text-teal-800">
                  <Wifi className="h-4 w-4" />
                </div>
                <div className="text-[11px] leading-tight">
                  <div className="font-bold text-slate-900">Wifi 120Mbps</div>
                  <div className="text-slate-400 text-[10px] flex items-center gap-0.5">
                    <Droplets className="h-3 w-3 text-blue-500" /> Nước mạnh tầng 2
                  </div>
                </div>
              </motion.div>

              {/* Badge 2: Bottom Left */}
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut', delay: 0.5 }}
                className="absolute -bottom-6 -left-3 sm:-left-6 flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 py-2 text-xs font-bold text-slate-800 shadow-xl backdrop-blur-md"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="text-[11px] leading-tight">
                  <div className="font-bold text-slate-900">Cách Cổng C ĐHCT: 350m</div>
                  <div className="text-emerald-700 font-medium text-[10px]">4 phút đi bộ cực tiện</div>
                </div>
              </motion.div>

              {/* Badge 3: Bottom Right Floating Radar Tag */}
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ repeat: Infinity, duration: 3.8, ease: 'easeInOut', delay: 1 }}
                className="hidden sm:flex absolute -bottom-5 -right-4 items-center gap-1.5 rounded-full border border-emerald-300/80 bg-emerald-50/95 px-3 py-1.5 text-[10px] font-bold text-emerald-900 shadow-lg backdrop-blur-md"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                <span>Bán kính an toàn 150m — Ẩn số nhà thật</span>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
