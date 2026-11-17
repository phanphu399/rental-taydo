import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'TayDo Rental — Thuê nhà, phòng trọ Cần Thơ có kiểm duyệt',
    template: '%s | TayDo Rental',
  },
  description:
    'Nền tảng trung bày bất động sản Cần Thơ: phòng trọ, căn hộ, mặt bằng kinh doanh và nhà bán — thông tin được kiểm duyệt, vị trí hiển thị trong bán kính 150 m.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: 'TayDo Rental',
    url: siteUrl,
    title: 'TayDo Rental — Thuê nhà, phòng trọ Cần Thơ',
    description:
      'Tìm phòng trọ, căn hộ và mặt bằng kinh doanh tại Cần Thơ. Tin đăng có kiểm duyệt, không lộ địa chỉ chính xác.',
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
    <html lang="vi">
      <body className="min-h-full">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-pill focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white"
        >
          Bỏ qua điều hướng
        </a>
        {children}
      </body>
    </html>
  );
}
