'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { PropertyCategory, PublicLandmarkDto } from '../lib/api';
import {
  IconChevronDown,
  IconSearch,
} from './icons';

const CATEGORY_OPTIONS: { id: PropertyCategory; label: string }[] = [
  { id: 'BOARDING_ROOM', label: 'Phòng trọ sinh viên' },
  { id: 'APARTMENT_HOUSE', label: 'Căn hộ mini / Chung cư' },
  { id: 'COMMERCIAL_SPACE', label: 'Mặt bằng kinh doanh' },
  { id: 'SALE_TRANSFER', label: 'Nhà nguyên căn bán' },
];

const PRICE_OPTIONS = [
  { label: 'Tất cả mức giá', min: undefined, max: undefined },
  { label: 'Dưới 1.5 triệu/th', min: undefined, max: 1500000 },
  { label: '1.5 - 2.5 triệu/th', min: 1500000, max: 2500000 },
  { label: '2.5 - 4 triệu/th', min: 2500000, max: 4000000 },
  { label: '4 - 7 triệu/th', min: 4000000, max: 7000000 },
  { label: 'Trên 7 triệu/th', min: 7000000, max: undefined },
];

const QUICK_TAGS = [
  { label: 'ĐH Cần Thơ Khu 2', landmark: 'dai-hoc-can-tho-khu-2' },
  { label: 'ĐH Y Dược Cần Thơ', landmark: 'dai-hoc-y-duoc-can-tho' },
  { label: 'ĐH FPT Cần Thơ', landmark: 'dai-hoc-fpt-can-tho' },
  { label: 'Có máy lạnh', q: 'máy lạnh' },
  { label: 'Gác lửng cao ráo', q: 'gác lửng' },
  { label: 'Khóa vân tay', q: 'vân tay' },
  { label: 'Dưới 2 triệu', maxPrice: '2000000' },
];

export function HeroSearch({ landmarks = [] }: { landmarks?: PublicLandmarkDto[] }) {
  const router = useRouter();

  const [category, setCategory] = useState<PropertyCategory>('BOARDING_ROOM');
  const [selectedLandmark, setSelectedLandmark] = useState('');
  const [priceIndex, setPriceIndex] = useState(0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('category', category);

    if (selectedLandmark) {
      if (selectedLandmark.startsWith('dist:')) {
        params.set('district', selectedLandmark.replace('dist:', ''));
      } else {
        params.set('landmark', selectedLandmark);
      }
    }

    const price = PRICE_OPTIONS[priceIndex];
    if (price?.min !== undefined) params.set('minPrice', String(price.min));
    if (price?.max !== undefined) params.set('maxPrice', String(price.max));

    router.push(`/phong-tro?${params.toString()}`);
  };

  const handleQuickTagClick = (tag: typeof QUICK_TAGS[number]) => {
    const params = new URLSearchParams();
    params.set('category', 'BOARDING_ROOM');
    if (tag.landmark) params.set('landmark', tag.landmark);
    if (tag.q) params.set('q', tag.q);
    if (tag.maxPrice) params.set('maxPrice', tag.maxPrice);
    router.push(`/phong-tro?${params.toString()}`);
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Pill Search Bar dạng 1 hàng ngang chuẩn Airbnb */}
      <form
        onSubmit={handleSearch}
        className="relative flex flex-col md:flex-row items-stretch md:items-center rounded-3xl md:rounded-full bg-white p-2.5 md:p-2 shadow-2xl border border-slate-200 divide-y md:divide-y-0 md:divide-x divide-slate-100"
      >
        {/* Section 1: Loại Hình */}
        <div className="flex-1 px-4 py-2.5 md:py-2 text-left">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Loại hình thuê
          </label>
          <div className="relative mt-0.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PropertyCategory)}
              className="w-full appearance-none bg-transparent text-xs font-bold text-slate-900 outline-none cursor-pointer pr-5"
            >
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.id} value={c.id} className="text-slate-800">
                  {c.label}
                </option>
              ))}
            </select>
            <IconChevronDown className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>

        {/* Section 2: Trường ĐH hoặc Khu Vực */}
        <div className="flex-1 px-4 py-2.5 md:py-2 text-left">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Trường ĐH / Khu vực
          </label>
          <div className="relative mt-0.5">
            <select
              value={selectedLandmark}
              onChange={(e) => setSelectedLandmark(e.target.value)}
              className="w-full appearance-none bg-transparent text-xs font-bold text-slate-900 outline-none cursor-pointer pr-5"
            >
              <option value="" className="text-slate-800">Tất cả Cần Thơ</option>
              <optgroup label="Trường Đại học lớn">
                {landmarks.map((lm) => (
                  <option key={lm.id} value={lm.slug} className="text-slate-800">
                    {lm.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Quận / Huyện">
                <option value="dist:ninh-kieu" className="text-slate-800">Quận Ninh Kiều</option>
                <option value="dist:cai-rang" className="text-slate-800">Quận Cái Răng</option>
                <option value="dist:binh-thuy" className="text-slate-800">Quận Bình Thủy</option>
                <option value="dist:o-mon" className="text-slate-800">Quận Ô Môn</option>
                <option value="dist:phong-dien" className="text-slate-800">Huyện Phong Điền</option>
              </optgroup>
            </select>
            <IconChevronDown className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>

        {/* Section 3: Khoảng Giá */}
        <div className="flex-1 px-4 py-2.5 md:py-2 text-left">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Mức giá mong muốn
          </label>
          <div className="relative mt-0.5">
            <select
              value={priceIndex}
              onChange={(e) => setPriceIndex(Number(e.target.value))}
              className="w-full appearance-none bg-transparent text-xs font-bold text-slate-900 outline-none cursor-pointer pr-5"
            >
              {PRICE_OPTIONS.map((p, idx) => (
                <option key={p.label} value={idx} className="text-slate-800">
                  {p.label}
                </option>
              ))}
            </select>
            <IconChevronDown className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>

        {/* Nút Tìm Kiếm Nổi Bật */}
        <div className="p-1.5 md:p-1 shrink-0">
          <button
            type="submit"
            className="flex w-full md:w-auto items-center justify-center gap-2 rounded-2xl md:rounded-full bg-emerald-700 px-6 py-3.5 md:py-3 text-xs font-bold text-white shadow-md hover:bg-emerald-800 transition"
          >
            <IconSearch className="h-4 w-4" />
            <span>Tìm phòng</span>
          </button>
        </div>
      </form>

      {/* Quick Interactive Filter Tags */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-[11px] font-semibold text-slate-300 mr-1 hidden sm:inline">
          Gợi ý nhanh:
        </span>
        {QUICK_TAGS.map((tag) => (
          <button
            key={tag.label}
            type="button"
            onClick={() => handleQuickTagClick(tag)}
            className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md hover:bg-white hover:text-emerald-900 transition"
          >
            {tag.label}
          </button>
        ))}
      </div>
    </div>
  );
}
