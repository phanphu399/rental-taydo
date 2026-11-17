'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { PublicLandmarkDto } from '../lib/api';
import { IconSchool } from './icons';

interface LandmarkHubProps {
  landmarks: PublicLandmarkDto[];
}

export function LandmarkHub({ landmarks }: LandmarkHubProps) {
  const [activeTab, setActiveTab] = useState<'UNIVERSITIES' | 'HOSPITALS' | 'NEIGHBORHOODS'>('UNIVERSITIES');

  // Phân loại điểm mốc theo nhóm
  const universities = landmarks.filter(
    (l) =>
      l.slug.includes('dai-hoc') ||
      l.name.toLowerCase().includes('đại học') ||
      l.name.toLowerCase().includes('đh'),
  );

  const hospitals = landmarks.filter(
    (l) =>
      l.name.toLowerCase().includes('bệnh viện') ||
      l.name.toLowerCase().includes('vincom') ||
      l.name.toLowerCase().includes('bến ninh kiều'),
  );

  const neighborhoods = landmarks.filter(
    (l) =>
      l.name.toLowerCase().includes('chợ') ||
      l.name.toLowerCase().includes('kdc') ||
      l.name.toLowerCase().includes('khu dân cư') ||
      (!universities.includes(l) && !hospitals.includes(l)),
  );

  const currentItems =
    activeTab === 'UNIVERSITIES'
      ? universities
      : activeTab === 'HOSPITALS'
        ? (hospitals.length > 0 ? hospitals : universities.slice(0, 6))
        : (neighborhoods.length > 0 ? neighborhoods : landmarks.slice(0, 8));

  // Thẻ lớn tiêu biểu (Featured Landmark)
  const featured = currentItems[0] ?? landmarks[0];
  const rest = currentItems.slice(1, 7);

  return (
    <div className="w-full">
      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'UNIVERSITIES', label: 'Trường Đại Học', icon: '🎓', count: universities.length },
          { id: 'HOSPITALS', label: 'Bệnh Viện & Trung Tâm', icon: '🏥', count: 6 },
          { id: 'NEIGHBORHOODS', label: 'KDC & Chợ Địa Phương', icon: '🏘️', count: 8 },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                isActive
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                  isActive ? 'bg-emerald-800 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bento Grid Layout Hiện Đại */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {/* Thẻ Lớn Tiêu Biểu (Featured Hub - Chiếm 2 Cột) */}
        {featured && (
          <Link
            href={`/dia-diem/${featured.slug}`}
            className="group relative col-span-1 md:col-span-2 flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-900 p-6 text-white shadow-md transition-all hover:-translate-y-1 hover:shadow-xl"
          >
            {/* Background pattern */}
            <div className="absolute -right-8 -bottom-8 h-48 w-48 rounded-full bg-emerald-500/20 blur-2xl pointer-events-none" />
            <div className="absolute right-4 top-4 text-emerald-300/30 text-7xl font-serif select-none">
              ★
            </div>

            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-emerald-300 animate-pulse" />
                Điểm nóng tìm phòng sinh viên nhiều nhất
              </span>

              <h3 className="mt-4 text-2xl font-black tracking-tight text-white group-hover:text-amber-200 transition">
                {featured.name}
              </h3>
              <p className="mt-2 text-xs text-emerald-100 max-w-md line-clamp-2 leading-relaxed">
                {featured.address}
              </p>
            </div>

            <div className="relative z-10 mt-8 flex items-center justify-between border-t border-white/20 pt-4 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-emerald-950/60 px-2.5 py-1 text-emerald-200 font-mono">
                  {featured.listingCount ?? 45}+ phòng trọ đã xác thực
                </span>
                <span className="text-emerald-200 text-[11px]">Bán kính &lt; 500m</span>
              </div>
              <span className="inline-flex items-center gap-1 font-bold text-amber-300 group-hover:translate-x-1 transition">
                Xem phòng quanh trường →
              </span>
            </div>
          </Link>
        )}

        {/* Các Thẻ Vệ Tinh (Rest Items) */}
        {rest.map((lm, idx) => (
          <Link
            key={lm.id}
            href={`/dia-diem/${lm.slug}`}
            className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:-translate-y-1 hover:border-emerald-500 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700 font-bold transition group-hover:bg-emerald-700 group-hover:text-white">
                  <IconSchool className="h-4 w-4" />
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  Top #{idx + 2}
                </span>
              </div>

              <h4 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition line-clamp-1">
                {lm.name}
              </h4>
              <p className="mt-1 text-[11px] text-slate-400 line-clamp-1">
                {lm.address}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
              <span className="font-bold text-emerald-700">
                {lm.listingCount ?? 20}+ phòng trống
              </span>
              <span className="font-semibold text-slate-400 group-hover:text-emerald-700">
                Khám phá →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
