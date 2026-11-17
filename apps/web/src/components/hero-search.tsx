'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { PropertyCategory } from '../lib/api';
import { SAMPLE_LANDMARKS } from '../lib/api';
import {
  IconChevronDown,
  IconMapPin,
  IconSchool,
  IconSearch,
} from './icons';

const TABS: { id: PropertyCategory; label: string; icon: string }[] = [
  { id: 'BOARDING_ROOM', label: 'Thuê phòng trọ', icon: '🏠' },
  { id: 'APARTMENT_HOUSE', label: 'Căn hộ mini', icon: '🏢' },
  { id: 'COMMERCIAL_SPACE', label: 'Mặt bằng kinh doanh', icon: '🏬' },
  { id: 'SALE_TRANSFER', label: 'Nhà đất bán', icon: '🔑' },
];

const PRICE_OPTIONS = [
  { label: 'Tất cả mức giá', min: undefined, max: undefined },
  { label: 'Dưới 1.5 triệu', min: undefined, max: 1500000 },
  { label: '1.5 - 2.5 triệu', min: 1500000, max: 2500000 },
  { label: '2.5 - 4 triệu', min: 2500000, max: 4000000 },
  { label: '4 - 7 triệu', min: 4000000, max: 7000000 },
  { label: 'Trên 7 triệu', min: 7000000, max: undefined },
];

const AREA_OPTIONS = [
  { label: 'Tất cả diện tích', min: undefined, max: undefined },
  { label: 'Dưới 20 m²', min: undefined, max: 20 },
  { label: '20 - 30 m²', min: 20, max: 30 },
  { label: '30 - 50 m²', min: 30, max: 50 },
  { label: 'Trên 50 m²', min: 50, max: undefined },
];

const DISTRICT_OPTIONS = [
  { label: 'Tất cả Quận/Huyện', slug: '' },
  { label: 'Quận Ninh Kiều', slug: 'ninh-kieu' },
  { label: 'Quận Cái Răng', slug: 'cai-rang' },
  { label: 'Quận Bình Thủy', slug: 'binh-thuy' },
  { label: 'Quận Ô Môn', slug: 'o-mon' },
  { label: 'Huyện Phong Điền', slug: 'phong-dien' },
];

export function HeroSearch() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<PropertyCategory>('BOARDING_ROOM');
  const [keyword, setKeyword] = useState('');
  const [selectedLandmark, setSelectedLandmark] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [priceIndex, setPriceIndex] = useState(0);
  const [areaIndex, setAreaIndex] = useState(0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();

    params.set('category', activeTab);
    if (keyword.trim()) params.set('q', keyword.trim());
    if (selectedLandmark) params.set('landmark', selectedLandmark);
    if (selectedDistrict) params.set('district', selectedDistrict);

    const price = PRICE_OPTIONS[priceIndex];
    if (price?.min !== undefined) params.set('minPrice', String(price.min));
    if (price?.max !== undefined) params.set('maxPrice', String(price.max));

    const area = AREA_OPTIONS[areaIndex];
    if (area?.min !== undefined) params.set('minArea', String(area.min));
    if (area?.max !== undefined) params.set('maxArea', String(area.max));

    router.push(`/phong-tro?${params.toString()}`);
  };

  const quickFilter = (landmarkSlug?: string, extraQ?: string) => {
    const params = new URLSearchParams();
    params.set('category', 'BOARDING_ROOM');
    if (landmarkSlug) params.set('landmark', landmarkSlug);
    if (extraQ) params.set('q', extraQ);
    router.push(`/phong-tro?${params.toString()}`);
  };

  return (
    <div className="w-full">
      {/* Box tìm kiếm chính */}
      <div className="overflow-hidden rounded-3xl border border-ink-100 bg-white/95 p-3 shadow-xl backdrop-blur-md sm:p-5">
        {/* Tabs chuyển loại hình */}
        <div className="flex border-b border-ink-100 pb-3">
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'bg-ink-50 text-ink-700 hover:bg-ink-100 hover:text-ink-900'
                  }`}
                >
                  <span aria-hidden>{tab.icon}</span>
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Controls */}
        <form onSubmit={handleSearch} className="mt-4 flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {/* Input từ khóa */}
            <div className="relative">
              <label className="text-[11px] font-semibold text-ink-500">Tìm kiếm từ khóa</label>
              <div className="relative mt-1 flex items-center">
                <IconSearch className="pointer-events-none absolute left-3 h-4 w-4 text-ink-400" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Đường 3/2, máy lạnh, gác lửng..."
                  className="w-full rounded-xl border border-ink-200 bg-ink-50/50 py-2.5 pl-9 pr-3 text-xs text-ink-900 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 sm:text-sm"
                />
              </div>
            </div>

            {/* Chọn Trường ĐH / Điểm mốc */}
            <div>
              <label className="text-[11px] font-semibold text-ink-500">Gần trường ĐH / Điểm mốc</label>
              <div className="relative mt-1 flex items-center">
                <IconSchool className="pointer-events-none absolute left-3 h-4 w-4 text-brand-600" />
                <select
                  value={selectedLandmark}
                  onChange={(e) => setSelectedLandmark(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-ink-200 bg-ink-50/50 py-2.5 pl-9 pr-8 text-xs text-ink-900 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 sm:text-sm"
                >
                  <option value="">Tất cả trường & điểm mốc</option>
                  {SAMPLE_LANDMARKS.map((lm) => (
                    <option key={lm.id} value={lm.slug}>
                      {lm.name}
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-ink-400" />
              </div>
            </div>

            {/* Chọn Quận / Huyện */}
            <div>
              <label className="text-[11px] font-semibold text-ink-500">Khu vực Cần Thơ</label>
              <div className="relative mt-1 flex items-center">
                <IconMapPin className="pointer-events-none absolute left-3 h-4 w-4 text-brand-600" />
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-ink-200 bg-ink-50/50 py-2.5 pl-9 pr-8 text-xs text-ink-900 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 sm:text-sm"
                >
                  {DISTRICT_OPTIONS.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-ink-400" />
              </div>
            </div>

            {/* Chọn Mức giá */}
            <div>
              <label className="text-[11px] font-semibold text-ink-500">Khoảng giá</label>
              <div className="relative mt-1 flex items-center">
                <select
                  value={priceIndex}
                  onChange={(e) => setPriceIndex(Number(e.target.value))}
                  className="w-full appearance-none rounded-xl border border-ink-200 bg-ink-50/50 py-2.5 pl-3 pr-8 text-xs text-ink-900 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 sm:text-sm"
                >
                  {PRICE_OPTIONS.map((p, idx) => (
                    <option key={p.label} value={idx}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-ink-400" />
              </div>
            </div>

            {/* Chọn Diện tích */}
            <div>
              <label className="text-[11px] font-semibold text-ink-500">Diện tích</label>
              <div className="relative mt-1 flex items-center">
                <select
                  value={areaIndex}
                  onChange={(e) => setAreaIndex(Number(e.target.value))}
                  className="w-full appearance-none rounded-xl border border-ink-200 bg-ink-50/50 py-2.5 pl-3 pr-8 text-xs text-ink-900 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 sm:text-sm"
                >
                  {AREA_OPTIONS.map((a, idx) => (
                    <option key={a.label} value={idx}>
                      {a.label}
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-ink-400" />
              </div>
            </div>
          </div>

          {/* Hàng Action & Nút Submit */}
          <div className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
            {/* Quick Chips gợi ý */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
              <span className="font-medium text-ink-700">Gợi ý nhanh:</span>
              <button
                type="button"
                onClick={() => quickFilter('dai-hoc-can-tho-khu-2')}
                className="rounded-full bg-ink-100 px-2.5 py-1 text-ink-700 transition hover:bg-brand-100 hover:text-brand-800"
              >
                🎓 ĐH Cần Thơ Khu 2
              </button>
              <button
                type="button"
                onClick={() => quickFilter('dai-hoc-y-duoc-can-tho')}
                className="rounded-full bg-ink-100 px-2.5 py-1 text-ink-700 transition hover:bg-brand-100 hover:text-brand-800"
              >
                🩺 ĐH Y Dược
              </button>
              <button
                type="button"
                onClick={() => quickFilter(undefined, 'máy lạnh')}
                className="rounded-full bg-ink-100 px-2.5 py-1 text-ink-700 transition hover:bg-brand-100 hover:text-brand-800"
              >
                ❄️ Có máy lạnh
              </button>
              <button
                type="button"
                onClick={() => quickFilter(undefined, 'gác lửng')}
                className="rounded-full bg-ink-100 px-2.5 py-1 text-ink-700 transition hover:bg-brand-100 hover:text-brand-800"
              >
                🪜 Có gác lửng
              </button>
            </div>

            {/* Nút Tìm kiếm */}
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 px-6 py-3 font-semibold text-white shadow-md transition hover:from-brand-700 hover:to-brand-800 sm:w-auto"
            >
              <IconSearch className="h-4 w-4" />
              <span>Tìm kiếm ngay</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
