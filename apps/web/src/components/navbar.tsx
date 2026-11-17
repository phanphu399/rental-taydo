'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { IconHome, IconPhone, IconShieldCheck, IconX } from './icons';

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const NAV_LINKS = [
    { label: 'Trang chủ', href: '/' },
    { label: 'Phòng trọ Cần Thơ', href: '/phong-tro' },
    { label: 'Căn hộ mini', href: '/phong-tro?category=APARTMENT_HOUSE' },
    { label: 'Mặt bằng kinh doanh', href: '/phong-tro?category=COMMERCIAL_SPACE' },
    { label: 'Nhà bán', href: '/phong-tro?category=SALE_TRANSFER' },
    { label: 'Gần trường ĐH', href: '/#dai-hoc' },
    { label: 'Tra cứu yêu cầu', href: '/tra-cuu' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-ink-100 bg-white/95 backdrop-blur-md">
      {/* Top micro bar: Cam kết & Hotline */}
      <div className="hidden border-b border-ink-100 bg-brand-50/60 px-4 py-1.5 text-xs text-ink-700 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 font-medium text-brand-700">
              <IconShieldCheck className="h-3.5 w-3.5 text-brand-600" />
              100% Tin đăng được chuyên viên Tây Đô khảo sát thực địa
            </span>
            <span className="text-ink-500">·</span>
            <span>Bán kính an toàn 150m bảo mật chủ nhà</span>
          </div>
          <div className="flex items-center gap-4 font-medium">
            <span className="flex items-center gap-1 text-ink-700">
              <IconPhone className="h-3.5 w-3.5 text-accent-500" />
              Tư vấn xem phòng miễn phí: <strong className="text-brand-800">0939 123 456</strong>
            </span>
            <Link
              href="/ky-gui"
              className="rounded-pill bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-800 hover:bg-brand-200"
            >
              Chủ nhà ký gửi cho thuê
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Logo Tây Đô Rental */}
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-card bg-gradient-to-br from-brand-500 to-brand-700 shadow-sm transition group-hover:scale-105">
            <IconHome className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-bold tracking-tight text-ink-900">
                TayDo<span className="text-brand-600">Rental</span>
              </span>
              <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-800">
                CẦN THƠ
              </span>
            </div>
            <p className="text-[11px] font-medium text-ink-500">
              Phòng trọ & Bất động sản thực tế
            </p>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-ink-700 hover:bg-ink-50 hover:text-ink-900'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Action Buttons */}
        <div className="hidden items-center gap-3 sm:flex">
          <Link
            href="/ky-gui"
            className="rounded-xl border border-brand-200 bg-white px-3.5 py-2 text-sm font-semibold text-brand-700 shadow-xs transition hover:border-brand-400 hover:bg-brand-50"
          >
            Đăng tin ký gửi
          </Link>
          <a
            href="tel:0939123456"
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-brand-700 hover:to-brand-800"
          >
            <IconPhone className="h-4 w-4" />
            0939 123 456
          </a>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="grid h-10 w-10 place-items-center rounded-lg border border-ink-100 text-ink-700 lg:hidden"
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

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-b border-ink-100 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-900 hover:bg-brand-50 hover:text-brand-700"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-ink-100 pt-3">
              <Link
                href="/ky-gui"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-brand-200 py-2.5 text-center text-sm font-semibold text-brand-700"
              >
                Chủ nhà ký gửi cho thuê
              </Link>
              <a
                href="tel:0939123456"
                className="flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white"
              >
                <IconPhone className="h-4 w-4" />
                Gọi tư vấn miễn phí: 0939 123 456
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
