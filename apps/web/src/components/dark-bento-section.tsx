'use client';

import { useState, useEffect } from 'react';
import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Award,
  Video,
  EyeOff,
  UserCheck,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';

function AnimatedCounter({ target, suffix = '', duration = 1.8 }: { target: number; suffix?: string; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });

  useEffect(() => {
    if (!isInView) return;
    let startTime: number | null = null;
    let animationFrame: number;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1);
      const easeOutQuad = (t: number) => t * (2 - t);
      setCount(Math.floor(easeOutQuad(progress) * target));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(step);
      } else {
        setCount(target);
      }
    };

    animationFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrame);
  }, [isInView, target, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {count}
      {suffix}
    </span>
  );
}

export function DarkBentoSection() {
  const [compareMode, setCompareMode] = useState<'TAYDO' | 'OTHERS'>('TAYDO');

  return (
    <section className="relative overflow-hidden bg-[#090D16] py-16 sm:py-24 text-white">
      {/* Background Radial Glow */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="absolute top-1/3 right-1/4 h-[400px] w-[400px] rounded-full bg-amber-500/10 blur-[100px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1 text-xs font-bold text-emerald-400 backdrop-blur-md mb-4">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>Tiêu chuẩn minh bạch & văn minh</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.02em] text-white leading-tight">
            Tại sao 20.000+ sinh viên & người đi làm chọn{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
              Tây Đô Rental?
            </span>
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Giải quyết triệt để vấn nạn ảnh mạng, tin ảo câu view, lộ số điện thoại chủ nhà và cò mồi quấy rối
            khi tìm thuê phòng trọ tại Thành phố Cần Thơ.
          </p>
        </div>

        {/* ─── Bento Grid Layout ────────────────────────────────────────────── */}
        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          {/* Ô BENTO LỚN (BÊN TRÁI): Interactive Comparison Toggle */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-white/10 bg-slate-900/60 p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
            <div>
              {/* Toggle Switcher */}
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Bấm so sánh trực tiếp:
                </span>
                <div className="inline-flex rounded-2xl bg-black/40 p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setCompareMode('TAYDO')}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                      compareMode === 'TAYDO'
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Tây Đô Rental ✨
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareMode('OTHERS')}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                      compareMode === 'OTHERS'
                        ? 'bg-rose-600/90 text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Web rao vặt thường ⚠️
                  </button>
                </div>
              </div>

              {/* Dynamic Content Based on Mode */}
              <div className="mt-6">
                {compareMode === 'TAYDO' ? (
                  <motion.div
                    key="taydo"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold">
                      <ShieldCheck className="h-5 w-5" />
                      <span>Chuẩn PropTech Tây Đô Rental: An tâm từ khâu tìm kiếm</span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-start gap-3 rounded-2xl bg-emerald-950/30 border border-emerald-500/20 p-3.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <strong className="text-white block">100% Ảnh & Video quay thực tế</strong>
                          <span className="text-slate-400">Chuyên viên đến tận phòng quay chụp, đóng dấu watermark bản quyền, không bao giờ lấy ảnh trên mạng.</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 rounded-2xl bg-emerald-950/30 border border-emerald-500/20 p-3.5">
                        <EyeOff className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <strong className="text-white block">Bán kính bảo mật 150m — Không lộ số nhà</strong>
                          <span className="text-slate-400">Ẩn số nhà thật để bảo vệ chủ trọ khỏi cò mồi tự do. Sinh viên được chuyên viên Tây Đô dẫn vào tận nơi.</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 rounded-2xl bg-emerald-950/30 border border-emerald-500/20 p-3.5">
                        <UserCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <strong className="text-white block">Miễn phí 0đ — Hỗ trợ xem phòng tận tình</strong>
                          <span className="text-slate-400">Được đo đạc công tơ điện, kiểm tra wifi và thỏa thuận hợp đồng minh bạch trực tiếp với chủ trọ.</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="others"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center gap-2 text-rose-400 text-sm font-bold">
                      <ShieldAlert className="h-5 w-5" />
                      <span>Rủi ro thường gặp trên các hội nhóm & trang rao vặt tự do:</span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-start gap-3 rounded-2xl bg-rose-950/30 border border-rose-500/20 p-3.5">
                        <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <strong className="text-white block">Ảnh mạng cóp nhặt, tin ảo câu view</strong>
                          <span className="text-slate-400">Ảnh phòng lộng lẫy nhưng khi đến nơi là phòng cũ rách, bắt cọc giữ chỗ trước rồi chặn số.</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 rounded-2xl bg-rose-950/30 border border-rose-500/20 p-3.5">
                        <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <strong className="text-white block">Lộ số điện thoại, bị cò mồi spam liên tục</strong>
                          <span className="text-slate-400">Chủ nhà để lộ số bị hàng chục môi giới gọi làm phiền ngày đêm, dẫn khách không báo trước.</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 rounded-2xl bg-rose-950/30 border border-rose-500/20 p-3.5">
                        <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <strong className="text-white block">Phát sinh chi phí ẩn & ép giá điện nước</strong>
                          <span className="text-slate-400">Điện 5.000đ/số, nước 100k/người, phụ phí gửi xe và rác mập mờ sau khi đã ký hợp đồng.</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Bottom Mini CTA */}
            <div className="mt-8 pt-5 border-t border-white/10 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Cam kết chuẩn thực tế 100% tại Cần Thơ.
              </span>
              <Link
                href="/phong-tro"
                className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition"
              >
                <span>Khám phá danh sách phòng</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* 3 Ô BENTO NHỎ (BÊN PHẢI): Animated Number Counters */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Card 1: 100% Khảo Sát Thực Địa */}
            <div className="flex-1 rounded-3xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl shadow-xl flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400 border border-emerald-500/20">
                  <Video className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Chuyên viên thực địa
                </span>
              </div>
              <div className="mt-4">
                <div className="font-display text-4xl sm:text-5xl font-black text-white">
                  <AnimatedCounter target={100} suffix="%" />
                </div>
                <div className="text-sm font-bold text-emerald-400 mt-1">
                  Khảo sát thực tế & Đo đạc tận nơi
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Đo tốc độ wifi, áp lực nước, kiểm tra hệ thống an ninh và camera trước khi đăng tin.
                </p>
              </div>
            </div>

            {/* Card 2: 0đ Phí Dẫn Xem Phòng */}
            <div className="flex-1 rounded-3xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl shadow-xl flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-amber-500/10 p-2.5 text-amber-400 border border-amber-500/20">
                  <Award className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Dành cho người thuê
                </span>
              </div>
              <div className="mt-4">
                <div className="font-display text-4xl sm:text-5xl font-black text-amber-400">
                  0 VNĐ
                </div>
                <div className="text-sm font-bold text-white mt-1">
                  Hoàn toàn miễn phí dịch vụ xem phòng
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Sinh viên và người thuê không bao giờ phải trả bất kỳ khoản phí môi giới nào.
                </p>
              </div>
            </div>

            {/* Card 3: 7 Ngày Cập Nhật Phòng Trống */}
            <div className="flex-1 rounded-3xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl shadow-xl flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400 border border-blue-500/20">
                  <Clock className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Tự động hóa
                </span>
              </div>
              <div className="mt-4">
                <div className="font-display text-4xl sm:text-5xl font-black text-white">
                  <AnimatedCounter target={7} suffix=" Ngày" />
                </div>
                <div className="text-sm font-bold text-blue-400 mt-1">
                  Chu kỳ quét phòng trống định kỳ
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Hệ thống tự động lưu trữ tin hết phòng sau 72h, tuyệt đối nói KHÔNG với tin ảo giữ chân khách.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
