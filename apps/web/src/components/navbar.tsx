'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useWishlist } from '../contexts/wishlist-context';
import { IconHeart, IconHome, IconPhone, IconShieldCheck, IconX } from './icons';

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { savedIds, setDrawerOpen } = useWishlist();

  // Gom gọn các danh mục chính để không bị rớt dòng
  const NAV_LINKS = [
    { label: 'Trang chủ', href: '/' },
    { label: 'Phòng trọ', href: '/phong-tro' },
    { label: 'Căn hộ mini', href: '/phong-tro?category=APARTMENT_HOUSE' },
    { label: 'Mặt bằng & Bán', href: '/phong-tro?category=COMMERCIAL_SPACE' },
    { label: 'Gần trường ĐH', href: '/#dai-hoc' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md">
      {/* Top Micro Bar: Cam kết thực tế & Hotline */}
      <div className="hidden border-b border-slate-100 bg-emerald-50/70 px-4 py-1.5 text-xs text-slate-700 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium text-emerald-800">
              <IconShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              100% Tin đăng được chuyên viên Tây Đô khảo sát thực tế
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-600">Bán kính an toàn 150m bảo mật chủ nhà</span>
          </div>

          <div className="flex items-center gap-4 font-medium">
            <span className="flex items-center gap-1 text-slate-700">
              <IconPhone className="h-3.5 w-3.5 text-amber-600" />
              Tư vấn xem phòng miễn phí: <strong className="text-emerald-900">0939 123 456</strong>
            </span>
            <span className="text-slate-300">·</span>
            <Link
              href="/tra-cuu"
              className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 hover:underline"
            >
              Tra cứu hồ sơ đặt lịch
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand Logo TayDoRental */}
        <Link href="/" className="group flex items-center gap-2.5 shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm transition group-hover:scale-105">
            <IconHome className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-bold tracking-tight text-slate-900 leading-none">
                TayDo<span className="text-emerald-700">Rental</span>
              </span>
              <span className="rounded bg-emerald-100 px-1.5 py-0.2 text-[9px] font-bold text-emerald-800 uppercase">
                Cần Thơ
              </span>
            </div>
            <span className="text-[10px] font-medium text-slate-400 mt-0.5">
              Phòng trọ & BĐS thực tế
            </span>
          </div>
        </Link>

        {/* Desktop Menu: Dùng whitespace-nowrap, căn giữa */}
        <nav className="hidden items-center gap-1 xl:gap-2 lg:flex whitespace-nowrap">
          {NAV_LINKS.map((link) => {
            const currentSearch = typeof window !== 'undefined' ? window.location.search : '';
            const isActive =
              link.href === '/'
                ? pathname === '/'
                : pathname === link.href || (link.href.includes('?') && `${pathname}${currentSearch}` === link.href);

            return (
              <Link
                key={link.label}
                href={link.href}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Cụm Action Phía Phải */}
        <div className="hidden items-center gap-3 sm:flex whitespace-nowrap shrink-0">
          {/* Nút Yêu thích có Badge */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            title="Xem danh sách phòng đã lưu"
            className="relative flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition"
          >
            <IconHeart className={`h-4 w-4 ${savedIds.length > 0 ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} />
            <span>Đã lưu</span>
            {savedIds.length > 0 && (
              <span className="ml-0.5 rounded-full bg-rose-600 px-1.5 py-0.2 text-[10px] font-bold text-white leading-none">
                {savedIds.length}
              </span>
            )}
          </button>

          {/* Tra cứu lịch hẹn */}
          <Link
            href="/tra-cuu"
            className="text-xs font-semibold text-slate-600 hover:text-emerald-700 transition px-2 py-1.5"
          >
            Tra cứu
          </Link>

          {/* Nút CTA + Đăng tin ký gửi */}
          <Link
            href="/ky-gui"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <span>+ Đăng tin ký gửi</span>
          </Link>
        </div>

        {/* Mobile Hamburger & Wishlist */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-700"
            aria-label="Danh sách đã lưu"
          >
            <IconHeart className={`h-4 w-4 ${savedIds.length > 0 ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
            {savedIds.length > 0 && (
              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-rose-600 text-[10px] font-bold text-white grid place-items-center">
                {savedIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-700"
            aria-label="Toggle menu"
          >
            {mobileOpen ? (
              <IconX className="h-5 w-5" />
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-b border-slate-200 bg-white px-4 py-4 lg:hidden animate-in slide-in-from-top-2">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/tra-cuu"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700"
            >
              🔍 Tra cứu tiến độ hồ sơ đặt lịch
            </Link>

            <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
              <Link
                href="/ky-gui"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-emerald-700 py-2.5 text-center text-xs font-bold text-white shadow"
              >
                + Chủ nhà đăng tin ký gửi miễn phí
              </Link>
              <a
                href="tel:0939123456"
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <IconPhone className="h-4 w-4 text-emerald-700" />
                Hotline xem phòng: 0939 123 456
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
