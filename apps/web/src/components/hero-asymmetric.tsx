'use client';

import { motion } from 'framer-motion';
import { ShieldCheck, Eye, MapPin } from 'lucide-react';
import { UnifiedFilterBar } from './unified-filter-bar';
import type { PublicLandmarkDto } from '../lib/api';

interface HeroAsymmetricProps {
  landmarks?: PublicLandmarkDto[] | undefined;
}

export function HeroAsymmetric({ landmarks }: HeroAsymmetricProps = {}) {
  return (
    <section className="relative z-30 pt-10 pb-12 sm:pt-14 sm:pb-16 bg-gradient-to-b from-slate-50/70 via-white to-white border-b border-slate-100">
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
            Tìm phòng trọ & Căn hộ Cần Thơ
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto leading-relaxed"
          >
            Hơn 200+ phòng trọ sinh viên, mini house và căn hộ dịch vụ quanh các trường Đại học Cần Thơ. Giá thuê minh bạch, đo kiểm điện nước thực tế, bảo vệ quyền riêng tư 150m.
          </motion.p>
        </div>

        {/* Unified Search & Filter Bar - Centerpiece */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="mt-7 max-w-4xl mx-auto w-full relative z-40"
        >
          <UnifiedFilterBar landmarks={landmarks} />
        </motion.div>

        {/* Reassurance Micro-Proof (3 clean, understated trust items, no noisy buttons) */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500 font-medium"
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>Đo kiểm điện nước tận phòng</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>Dẫn xem phòng miễn phí 0đ</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>Bán kính an toàn 150m</span>
          </span>
        </motion.div>
      </div>
    </section>
  );
}
