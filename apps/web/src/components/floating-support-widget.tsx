'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp, MessageCircle } from 'lucide-react';

export function FloatingSupportWidget() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 350);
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
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={scrollToTop}
            title="Cuộn lên đầu trang"
            className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/95 border border-slate-200 text-slate-700 shadow-lg backdrop-blur-md transition hover:bg-emerald-50 hover:text-emerald-800"
          >
            <ArrowUp className="h-4 w-4 stroke-[2.5]" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Nút Hỗ trợ Zalo / Hotline với hiệu ứng sóng lan tỏa Radar (Ping Effect) */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto flex items-center gap-2"
      >
        <a
          href="https://zalo.me/0939123456"
          target="_blank"
          rel="noopener noreferrer"
          title="Chat Zalo hỗ trợ sinh viên Cần Thơ"
          className="group relative flex items-center gap-2.5 rounded-full bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 px-4 py-3 text-xs font-bold text-white shadow-[0_8px_25px_rgba(15,118,110,0.35)] transition-all duration-300 hover:scale-105 hover:shadow-[0_12px_30px_rgba(15,118,110,0.45)]"
        >
          {/* Outer Pulsing Wave Ring */}
          <span className="absolute -inset-1 rounded-full bg-emerald-500 opacity-25 animate-ping pointer-events-none" />

          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-80" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400" />
          </span>

          <MessageCircle className="h-4 w-4 text-emerald-100" />
          <span className="hidden sm:inline font-bold">Hỗ trợ Zalo & Hotline 24/7</span>
          <span className="sm:hidden font-bold">Tư vấn Zalo</span>
        </a>
      </motion.div>
    </div>
  );
}
