'use client';

import { useState } from 'react';
import type { PublicLandmarkDto, PublicListingDto } from '../lib/api';
import { ListingCard } from './listing-card';
import { IconMapPin, IconShieldCheck } from './icons';

interface ListingViewContainerProps {
  listings: PublicListingDto[];
  landmarks: PublicLandmarkDto[];
}

export function ListingViewContainer({ listings, landmarks }: ListingViewContainerProps) {
  const [viewMode, setViewMode] = useState<'GRID' | 'MAP'>('GRID');
  const [hoveredListingId, setHoveredListingId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {/* View Switcher: Nút chuyển chế độ xem */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 font-medium">
          Tìm thấy <strong className="text-slate-900">{listings.length}</strong> phòng trọ phù hợp
        </span>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setViewMode('GRID')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'GRID'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect width="7" height="7" x="3" y="3" rx="1" />
              <rect width="7" height="7" x="14" y="3" rx="1" />
              <rect width="7" height="7" x="14" y="14" rx="1" />
              <rect width="7" height="7" x="3" y="14" rx="1" />
            </svg>
            <span>Lưới tin</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('MAP')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'MAP'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <IconMapPin className="h-3.5 w-3.5" />
            <span>Bản đồ (Split Map)</span>
          </button>
        </div>
      </div>

      {/* Chế độ Grid Thường */}
      {viewMode === 'GRID' ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        /* Chế độ Split Map View Chuẩn PropTech Airbnb */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[680px]">
          {/* Cột trái: Danh sách phòng cuộn */}
          <div className="lg:col-span-6 overflow-y-auto max-h-[780px] pr-2 space-y-4">
            {listings.map((listing) => (
              <div
                key={listing.id}
                onMouseEnter={() => setHoveredListingId(listing.id)}
                onMouseLeave={() => setHoveredListingId(null)}
                className={`transition-all ${hoveredListingId === listing.id ? 'ring-2 ring-emerald-600 rounded-2xl' : ''}`}
              >
                <ListingCard listing={listing} />
              </div>
            ))}
          </div>

          {/* Cột phải: Bản đồ tương tác Sticky với Vòng tròn an toàn 150m */}
          <div className="lg:col-span-6 sticky top-20 h-[780px] rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-slate-800">
                <IconMapPin className="h-4 w-4 text-emerald-700" />
                Bản đồ khu vực Cần Thơ
              </span>
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                <IconShieldCheck className="h-3 w-3" />
                Vòng tròn bảo mật 150m
              </span>
            </div>

            {/* Canvas Bản đồ mô phỏng tọa độ Cần Thơ */}
            <div className="relative flex-1 bg-slate-100 overflow-hidden">
              {/* Lưới đường sá cách điệu */}
              <div className="absolute inset-0 bg-[#e8ecef] opacity-80" />
              <svg className="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <pattern id="split-grid" width="50" height="50" patternUnits="userSpaceOnUse">
                    <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#d5dcde" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#split-grid)" />
                {/* Các trục đường lớn */}
                <path d="M -10 180 Q 250 140 600 350" fill="none" stroke="#ffffff" strokeWidth="8" />
                <path d="M 180 -10 Q 240 220 300 650" fill="none" stroke="#ffffff" strokeWidth="8" />
                <path d="M 20 450 L 550 120" fill="none" stroke="#fbbf24" strokeWidth="4" opacity="0.6" />
              </svg>

              {/* Các điểm mốc trường Đại học trên bản đồ */}
              {landmarks.slice(0, 3).map((lm, idx) => {
                const lmPositions = [
                  { top: '22%', left: '32%' },
                  { top: '48%', left: '68%' },
                  { top: '70%', left: '25%' },
                ];
                const pos = lmPositions[idx] ?? { top: '30%', left: '40%' };
                return (
                  <div
                    key={lm.id}
                    className="absolute flex flex-col items-center pointer-events-none z-10"
                    style={{ top: pos.top, left: pos.left }}
                  >
                    <span className="rounded-lg bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-white shadow-md whitespace-nowrap">
                      🎓 {lm.name}
                    </span>
                    <div className="h-2.5 w-2.5 bg-emerald-600 rounded-full border-2 border-white shadow -mt-0.5" />
                  </div>
                );
              })}

              {/* Các vòng tròn phòng trọ 150m */}
              {listings.slice(0, 8).map((l, index) => {
                const offsets = [
                  { top: '35%', left: '38%' },
                  { top: '28%', left: '45%' },
                  { top: '48%', left: '30%' },
                  { top: '55%', left: '60%' },
                  { top: '65%', left: '42%' },
                  { top: '22%', left: '25%' },
                  { top: '40%', left: '70%' },
                  { top: '75%', left: '55%' },
                ];
                const pos = offsets[index] ?? { top: '50%', left: '50%' };
                const isHovered = hoveredListingId === l.id;

                return (
                  <div
                    key={l.id}
                    style={{ top: pos.top, left: pos.left }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-300"
                  >
                    {/* Vòng tròn bán kính 150m làm mờ */}
                    <div
                      className={`rounded-full border-2 border-dashed flex items-center justify-center transition-all ${
                        isHovered
                          ? 'h-36 w-36 border-emerald-600 bg-emerald-500/25 scale-110'
                          : 'h-24 w-24 border-emerald-500/60 bg-emerald-500/15'
                      }`}
                    >
                      {/* Price Tag Pin */}
                      <div
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold shadow-md border transition-all ${
                          isHovered
                            ? 'bg-slate-900 text-white border-slate-900 scale-110'
                            : 'bg-white text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {Math.round((l.priceAmount ?? 2000000) / 1000000 * 10) / 10}tr
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Note bảo vệ an toàn 150m dưới góc bản đồ */}
              <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-white/95 p-2.5 text-[11px] text-slate-600 shadow-md backdrop-blur-md border border-slate-200">
                <p className="flex items-center gap-1.5 font-medium">
                  <IconShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>
                    Vị trí hiển thị được làm lệch tâm có chủ đích trong bán kính <strong>150m</strong> để bảo mật số nhà chủ trọ. Chuyên viên Tây Đô Rental sẽ dẫn bạn xem phòng miễn phí.
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
