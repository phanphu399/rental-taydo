'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  PhoneCall,
  Plus,
  ShieldCheck,
  Menu,
  X,
  Building2,
  Search,
  Sparkles,
  Compass,
  GraduationCap,
  BadgePercent,
  Home,
} from 'lucide-react';
import { useWishlist } from '../contexts/wishlist-context';

export function Navbar() {
  const pathname = usePathname();
  const [optimisticPath, setOptimisticPath] = useState(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { savedIds, setDrawerOpen } = useWishlist();

  // Đồng bộ lại khi Next.js hoàn tất điều hướng trang
  useEffect(() => {
    setOptimisticPath(pathname);
  }, [pathname]);

  const NAV_LINKS = [
    { label: 'Trang chủ', href: '/', icon: Home },
    { label: 'Khám phá phòng', href: '/phong-tro', icon: Compass },
    { label: 'Khu vực trường học', href: '/#khu-vuc-sinh-vien', icon: GraduationCap },
    { label: 'Bảng giá sinh viên', href: '/#bang-gia-du-kien', icon: BadgePercent },
  ];

  const isLinkActive = (href: string) => {
    if (href === '/') {
      return optimisticPath === '/';
    }
    if (href.startsWith('/#')) {
      return false;
    }
    return optimisticPath === href || optimisticPath.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)]">
      {/* Top Micro Bar: Cam kết thực tế & Hotline */}
      <div className="hidden border-b border-slate-100/80 bg-emerald-50/60 px-4 py-1.5 text-xs text-slate-700 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              100% Tin đăng được chuyên viên Tây Đô khảo sát thực tế
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-600">Bán kính an toàn 150m bảo mật chủ nhà</span>
          </div>

          <div className="flex items-center gap-4 font-medium">
            <a
              href="tel:0939123456"
              className="flex items-center gap-1.5 text-slate-700 hover:text-emerald-800 transition"
            >
              <PhoneCall className="h-3.5 w-3.5 text-amber-600" />
              Tư vấn xem phòng miễn phí: <strong className="text-emerald-900 font-bold">0939 123 456</strong>
            </a>
            <span className="text-slate-300">·</span>
            <Link
              href="/tra-cuu"
              className="flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950 hover:underline"
            >
              <Search className="h-3 w-3" />
              Tra cứu hồ sơ
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navbar: Chiều cao chuẩn 72px */}
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand Logo TayDoRental */}
        <Link href="/" className="group flex items-center gap-3 shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-800 to-teal-600 text-white shadow-md shadow-emerald-700/20 transition-transform duration-300 group-hover:scale-105">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-xl font-extrabold tracking-[-0.02em] text-slate-900 leading-none">
                TayDo<span className="text-emerald-700">Rental</span>
              </span>
              <span className="rounded-full bg-emerald-100/80 border border-emerald-300/60 px-2 py-0.5 text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                Cần Thơ
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400 mt-0.5">
              Phòng trọ & BĐS thực tế
            </span>
          </div>
        </Link>

        {/* Desktop Menu: Chuyển tab mượt mà, phản hồi lập tức 0ms */}
        <nav className="hidden items-center gap-1.5 xl:gap-2 lg:flex whitespace-nowrap">
          {NAV_LINKS.map((link) => {
            const isActive = isLinkActive(link.href);
            const Icon = link.icon;

            return (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setOptimisticPath(link.href)}
                className={`relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all duration-150 ${
                  isActive
                    ? 'bg-emerald-50/90 text-emerald-800 shadow-sm shadow-emerald-100/50'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-emerald-700' : 'text-slate-400'}`} />
                <span>{link.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="activeNavIndicator"
                    className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-emerald-600 shadow-sm shadow-emerald-500/50"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Action Icons & CTA Button */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Nút Xem Tin Đã Lưu (Wishlist) */}
          <motion.button
            type="button"
            onClick={() => setDrawerOpen(true)}
            whileTap={{ scale: 0.92 }}
            className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/80 text-slate-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-700"
            aria-label="Danh sách tin đã lưu"
          >
            <Heart className={`h-4 w-4 ${savedIds.length > 0 ? 'fill-rose-500 text-rose-500' : ''}`} />
            {savedIds.length > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                key={savedIds.length}
                className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow"
              >
                {savedIds.length}
              </motion.span>
            )}
          </motion.button>

          {/* Nút CTA Nổi Bật: + Đăng tin ký gửi */}
          <Link
            href="/ky-gui"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-700/20 transition-all duration-300 hover:shadow-lg hover:shadow-emerald-700/30 hover:scale-[1.02] active:scale-95"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Đăng tin ký gửi</span>
            <Sparkles className="h-3 w-3 text-amber-300 ml-0.5" />
          </Link>

          {/* Hamburger Mobile Menu */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="grid h-10 w-10 place-items-center rounded-2xl border border-slate-200/80 text-slate-700 lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b border-slate-200 bg-white/95 backdrop-blur-xl px-4 py-4 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = isLinkActive(link.href);
                const Icon = link.icon;
                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => {
                      setOptimisticPath(link.href);
                      setMobileOpen(false);
                    }}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-emerald-50 font-bold text-emerald-800'
                        : 'text-slate-800 hover:bg-emerald-50 hover:text-emerald-700'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-700' : 'text-slate-400'}`} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              <Link
                href="/tra-cuu"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 transition"
              >
                <Search className="h-4 w-4 text-slate-400" />
                <span>Tra cứu hồ sơ & lịch hẹn</span>
              </Link>

              <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
                <Link
                  href="/ky-gui"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-700 py-3 text-center text-xs font-bold text-white shadow-md"
                >
                  <Plus className="h-4 w-4" />
                  + Chủ nhà đăng tin ký gửi miễn phí
                </Link>
                <a
                  href="tel:0939123456"
                  className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  <PhoneCall className="h-3.5 w-3.5 text-amber-600" />
                  Gọi chuyên viên Tây Đô: 0939 123 456
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
