'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { IconChevronDown } from './icons';

interface SortSelectProps {
  currentSort?: string;
}

export function SortSelect({ currentSort = 'published_desc' }: SortSelectProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSortChange = (newSort: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort', newSort);
    params.delete('page'); // Reset về trang 1
    router.push(`/phong-tro?${params.toString()}`);
  };

  return (
    <div className="relative">
      <select
        value={currentSort}
        onChange={(e) => handleSortChange(e.target.value)}
        className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-semibold text-slate-800 shadow-2xs focus:border-emerald-600 focus:outline-none cursor-pointer"
      >
        <option value="published_desc">Mới nhất</option>
        <option value="price_asc">Giá: Thấp đến cao</option>
        <option value="price_desc">Giá: Cao đến thấp</option>
        <option value="area_desc">Diện tích: Lớn nhất</option>
        <option value="distance_asc">Khoảng cách: Gần nhất</option>
      </select>
      <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
    </div>
  );
}
