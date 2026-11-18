'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { PropertyCategory, PublicLandmarkDto } from '../lib/api';
import { IconCheck, IconFilter } from './icons';

interface FilterSidebarProps {
  onCloseMobile?: () => void;
  landmarks?: PublicLandmarkDto[];
}

const CATEGORIES: { id: PropertyCategory; label: string }[] = [
  { id: 'BOARDING_ROOM', label: 'Phòng trọ sinh viên' },
  { id: 'APARTMENT_HOUSE', label: 'Căn hộ mini / Chung cư' },
  { id: 'COMMERCIAL_SPACE', label: 'Mặt bằng kinh doanh' },
  { id: 'SALE_TRANSFER', label: 'Nhà đất bán' },
];

const DISTRICTS = [
  { slug: 'ninh-kieu', label: 'Quận Ninh Kiều' },
  { slug: 'cai-rang', label: 'Quận Cái Răng' },
  { slug: 'binh-thuy', label: 'Quận Bình Thủy' },
  { slug: 'o-mon', label: 'Quận Ô Môn' },
  { slug: 'phong-dien', label: 'Huyện Phong Điền' },
];

const PRICE_RANGES = [
  { label: 'Dưới 1.5 triệu', min: 0, max: 1500000 },
  { label: '1.5 - 2.5 triệu', min: 1500000, max: 2500000 },
  { label: '2.5 - 4 triệu', min: 2500000, max: 4000000 },
  { label: '4 - 7 triệu', min: 4000000, max: 7000000 },
  { label: 'Trên 7 triệu', min: 7000000, max: 999000000 },
];

const AREA_RANGES = [
  { label: 'Dưới 20 m²', min: 0, max: 20 },
  { label: '20 - 30 m²', min: 20, max: 30 },
  { label: '30 - 50 m²', min: 30, max: 50 },
  { label: 'Trên 50 m²', min: 50, max: 999 },
];

export function ListingFilterSidebar({ onCloseMobile, landmarks = [] }: FilterSidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [category, setCategory] = useState<string>(searchParams.get('category') ?? '');
  const [district, setDistrict] = useState<string>(searchParams.get('district') ?? '');
  const [landmark, setLandmark] = useState<string>(searchParams.get('landmark') ?? '');
  const [minPrice, setMinPrice] = useState<string>(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState<string>(searchParams.get('maxPrice') ?? '');
  const [minArea, setMinArea] = useState<string>(searchParams.get('minArea') ?? '');
  const [maxArea, setMaxArea] = useState<string>(searchParams.get('maxArea') ?? '');
  const [q, setQ] = useState<string>(searchParams.get('q') ?? '');

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (district) params.set('district', district);
    if (landmark) params.set('landmark', landmark);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (minArea) params.set('minArea', minArea);
    if (maxArea) params.set('maxArea', maxArea);
    if (q) params.set('q', q);

    const sort = searchParams.get('sort');
    if (sort) params.set('sort', sort);

    router.push(`/phong-tro?${params.toString()}`);
    if (onCloseMobile) onCloseMobile();
  };

  const resetFilters = () => {
    setCategory('');
    setDistrict('');
    setLandmark('');
    setMinPrice('');
    setMaxPrice('');
    setMinArea('');
    setMaxArea('');
    setQ('');
    router.push('/phong-tro');
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-ink-100 bg-white p-5 shadow-xs">
      {/* Header Bộ Lọc */}
      <div className="flex items-center justify-between border-b border-ink-100 pb-3">
        <div className="flex items-center gap-2">
          <IconFilter className="h-5 w-5 text-brand-600" />
          <h3 className="font-bold text-ink-900">Bộ lọc tìm kiếm</h3>
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-semibold text-brand-600 transition hover:text-brand-800 hover:underline"
        >
          Đặt lại
        </button>
      </div>

      {/* Tìm theo từ khóa */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-ink-500">
          Từ khóa
        </label>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tên đường, tiện ích..."
          className="mt-1.5 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
      </div>

      {/* Lọc theo loại hình */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-ink-500">
          Loại hình
        </label>
        <div className="mt-2 space-y-1.5">
          {CATEGORIES.map((cat) => {
            const isChecked = category === cat.id;
            return (
              <label
                key={cat.id}
                className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-700 hover:text-ink-900"
              >
                <input
                  type="radio"
                  name="cat_filter"
                  checked={isChecked}
                  onChange={() => setCategory(isChecked ? '' : cat.id)}
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
                <span>{cat.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Lọc theo Điểm mốc trường ĐH */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-ink-500">
          Trường ĐH / Điểm mốc
        </label>
        <select
          value={landmark}
          onChange={(e) => setLandmark(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
        >
          <option value="">Tất cả điểm mốc</option>
          {(landmarks ?? []).map((lm) => (
            <option key={lm.id} value={lm.slug}>
              {lm.name}
            </option>
          ))}
        </select>
      </div>

      {/* Lọc theo Quận Huyện */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-ink-500">
          Khu vực Quận/Huyện
        </label>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
        >
          <option value="">Tất cả Quận/Huyện</option>
          {DISTRICTS.map((d) => (
            <option key={d.slug} value={d.slug}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      {/* Lọc theo Khoảng giá */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-ink-500">
          Khoảng giá thuê
        </label>
        <div className="mt-2 space-y-1.5">
          {PRICE_RANGES.map((pr) => {
            const isSelected =
              minPrice === String(pr.min) && maxPrice === String(pr.max);
            return (
              <label
                key={pr.label}
                className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-700 hover:text-ink-900"
              >
                <input
                  type="radio"
                  name="price_filter"
                  checked={isSelected}
                  onChange={() => {
                    if (isSelected) {
                      setMinPrice('');
                      setMaxPrice('');
                    } else {
                      setMinPrice(String(pr.min));
                      setMaxPrice(String(pr.max));
                    }
                  }}
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
                <span>{pr.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Lọc theo Diện tích */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-ink-500">
          Diện tích sử dụng
        </label>
        <div className="mt-2 space-y-1.5">
          {AREA_RANGES.map((ar) => {
            const isSelected =
              minArea === String(ar.min) && maxArea === String(ar.max);
            return (
              <label
                key={ar.label}
                className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-700 hover:text-ink-900"
              >
                <input
                  type="radio"
                  name="area_filter"
                  checked={isSelected}
                  onChange={() => {
                    if (isSelected) {
                      setMinArea('');
                      setMaxArea('');
                    } else {
                      setMinArea(String(ar.min));
                      setMaxArea(String(ar.max));
                    }
                  }}
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
                <span>{ar.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Nút Áp dụng */}
      <button
        type="button"
        onClick={applyFilters}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700"
      >
        <IconCheck className="h-4 w-4" />
        Áp dụng bộ lọc
      </button>
    </div>
  );
}
