import type { Metadata, Viewport } from 'next';
import { Suspense, type ReactNode } from 'react';
import { Plus_Jakarta_Sans, Be_Vietnam_Pro } from 'next/font/google';

import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';
import { Footer } from '@/components/footer';
import { Navbar } from '@/components/navbar';
import { WishlistProvider } from '@/contexts/wishlist-context';
import { FloatingSupportWidget } from '@/components/floating-support-widget';
import { NavigationProgressBar } from '@/components/navigation-progress-bar';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['vietnamese', 'latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
  preload: false,
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam',
  display: 'swap',
  preload: false,
});

const siteUrl = process.env['NEXT_PUBLIC_SITE_URL'] ?? 'http://localhost:3002';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'TayDo Rental — Tìm phòng trọ & Bất động sản thực tế tại Cần Thơ',
    template: '%s | TayDo Rental Cần Thơ',
  },
  description:
    'Hệ thống phòng trọ sinh viên, căn hộ mini, mặt bằng và nhà bán tại Cần Thơ. 100% tin đăng được xác minh thực địa, hình ảnh chân thực, vị trí bán kính an toàn 150m.',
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
  themeColor: '#0F766E',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={`h-full scroll-smooth ${plusJakartaSans.variable} ${beVietnamPro.variable}`}>
      <body className="flex min-h-full flex-col bg-[#FAFAFA] font-sans text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900">
        <WishlistProvider>
          <Suspense fallback={null}>
            <NavigationProgressBar />
          </Suspense>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-emerald-700 focus:px-4 focus:py-2 focus:text-white"
          >
            Bỏ qua điều hướng
          </a>
          <Navbar />
          <div id="main" className="flex-1">
            {children}
          </div>
          <Footer />
          <FloatingSupportWidget />
        </WishlistProvider>
      </body>
    </html>
  );
}
