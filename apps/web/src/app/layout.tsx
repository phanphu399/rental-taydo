import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import './globals.css';
import { Footer } from '@/components/footer';
import { Navbar } from '@/components/navbar';

const siteUrl = process.env['NEXT_PUBLIC_SITE_URL'] ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'TayDo Rental — Tìm phòng trọ & Bất động sản thực tế tại Cần Thơ',
    template: '%s | TayDo Rental Cần Thơ',
  },
  description:
    'Hệ thống phòng trọ, căn hộ mini, mặt bằng và nhà bán tại Cần Thơ. 100% tin đăng được xác minh thực địa, hình ảnh chân thực, vị trí bán kính an toàn 150m.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: 'TayDo Rental',
    url: siteUrl,
    title: 'TayDo Rental — Thuê nhà, phòng trọ Cần Thơ có kiểm duyệt',
    description:
      'Tìm phòng trọ, căn hộ và mặt bằng kinh doanh tại Cần Thơ. Tin đăng có kiểm duyệt thực tế, không tin ảo, hỗ trợ xem phòng miễn phí.',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#26a48b',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className="h-full scroll-smooth">
      <body className="flex min-h-full flex-col bg-slate-50 font-sans text-ink-900 antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-pill focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white"
        >
          Bỏ qua điều hướng
        </a>
        <Navbar />
        <div id="main" className="flex-1">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  );
}
