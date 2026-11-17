'use client';

import { useEffect, useState } from 'react';
import { IconPhone } from './icons';

export function FloatingSupportWidget() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3 pointer-events-none">
      {/* Nút Cuộn Lên Đầu Trang */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          title="Lên đầu trang"
          className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white border border-slate-200 text-slate-600 shadow-md transition hover:bg-slate-50 hover:text-emerald-700 animate-in fade-in"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="m18 15-6-6-6 6" />
          </svg>
        </button>
      )}

      {/* Nút Hỗ trợ Zalo / Hotline */}
      <a
        href="https://zalo.me/0939123456"
        target="_blank"
        rel="noopener noreferrer"
        title="Chat Zalo hỗ trợ sinh viên"
        className="pointer-events-auto flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:scale-105 hover:bg-emerald-800"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
        </span>
        <IconPhone className="h-4 w-4" />
        <span className="hidden sm:inline">Tư vấn xem phòng (Zalo)</span>
        <span className="sm:hidden">Zalo</span>
      </a>
    </div>
  );
}
