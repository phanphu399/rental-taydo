'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { UnifiedFilterBar } from './unified-filter-bar';
import type { PublicLandmarkDto } from '../lib/api';

interface HeroAsymmetricProps {
  landmarks?: PublicLandmarkDto[] | undefined;
}

const POPULAR_SEARCH_TAGS = [
  { label: 'Cổng ĐH Cần Thơ', href: '/phong-tro?q=Xuân Khánh' },
  { label: 'Gần ĐH Y Dược', href: '/phong-tro?q=Y Dược' },
  { label: 'Dưới 2 triệu', href: '/phong-tro?maxPrice=2000000' },
  { label: 'Có máy lạnh', href: '/phong-tro?q=máy lạnh' },
  { label: 'Hẻm 51 Bờ hồ Bún Xáng', href: '/phong-tro?q=Bún Xáng' },
];

export function HeroAsymmetric({ landmarks }: HeroAsymmetricProps = {}) {
  return (
    <section className="relative overflow-hidden pt-8 pb-10 sm:pt-12 sm:pb-14 bg-white border-b border-slate-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Tiêu đề & Thông điệp Trung Tâm Chuẩn PropTech */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-300/80 bg-emerald-50/70 px-3.5 py-1 text-xs font-semibold text-emerald-900 shadow-xs"
          >
            <span className="flex h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>TP. Cần Thơ · Khảo sát thực tế tận phòng · Dẫn xem 0đ</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.025em] text-slate-900 leading-[1.18]"
          >
            Thuê phòng trọ & Căn hộ Cần Thơ
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto leading-relaxed"
          >
            Hệ thống phòng trọ sinh viên, mini house và căn hộ dịch vụ quanh các trường Đại học Cần Thơ. Giá thuê minh bạch, đo kiểm điện nước thực tế, bảo vệ quyền riêng tư 150m.
          </motion.p>
        </div>

        {/* Unified Search & Filter Bar - Centerpiece */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="mt-6 max-w-4xl mx-auto w-full"
        >
          <UnifiedFilterBar landmarks={landmarks} />
        </motion.div>

        {/* Quick Suggestion Tags & Quick Calculator Jump */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-xs"
        >
          <span className="text-[11px] font-bold text-slate-400 mr-1 hidden sm:inline">Gợi ý tìm nhanh:</span>
          {POPULAR_SEARCH_TAGS.map((tag, idx) => (
            <Link
              key={idx}
              href={tag.href}
              className="rounded-lg bg-slate-100/90 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200/70 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors"
            >
              {tag.label}
            </Link>
          ))}
          <a
            href="#bang-tinh-chi-phi"
            className="rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300/80 px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition-colors inline-flex items-center gap-1"
          >
            <span>⚡ Ước tính tổng chi phí sinh hoạt/tháng ↓</span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
