'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { PublicListingDto } from '../lib/api';
import { formatPrice } from '../lib/api';
import { IconHeart, IconMapPin, IconX } from '../components/icons';

interface WishlistContextType {
  savedIds: string[];
  savedListings: PublicListingDto[];
  toggleSave: (listing: PublicListingDto) => void;
  isSaved: (id: string) => boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
}

const WishlistContext = createContext<WishlistContextType | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [savedListings, setSavedListings] = useState<PublicListingDto[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem('taydo_wishlist');
      if (stored) {
        setSavedListings(JSON.parse(stored) as PublicListingDto[]);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleSave = (listing: PublicListingDto) => {
    setSavedListings((prev) => {
      const exists = prev.some((l) => l.id === listing.id);
      let updated: PublicListingDto[];
      if (exists) {
        updated = prev.filter((l) => l.id !== listing.id);
      } else {
        updated = [listing, ...prev];
      }
      try {
        localStorage.setItem('taydo_wishlist', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const isSaved = (id: string) => {
    if (!mounted) return false;
    return savedListings.some((l) => l.id === id);
  };

  const savedIds = mounted ? savedListings.map((l) => l.id) : [];

  return (
    <WishlistContext.Provider
      value={{
        savedIds,
        savedListings,
        toggleSave,
        isSaved,
        drawerOpen,
        setDrawerOpen,
      }}
    >
      {children}

      {/* Drawer xem danh sách phòng yêu thích */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs transition-opacity animate-in fade-in">
          <div className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            {/* Header Drawer */}
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-rose-50 text-rose-600">
                  <IconHeart className="h-4 w-4 fill-rose-600" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Phòng trọ đã lưu</h3>
                  <p className="text-[11px] text-slate-400">{savedListings.length} phòng đang theo dõi</p>
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <IconX className="h-5 w-5" />
              </button>
            </div>

            {/* List saved items */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {savedListings.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400 mb-3">
                    <IconHeart className="h-6 w-6" />
                  </span>
                  <p className="text-sm font-bold text-slate-800">Chưa có phòng nào được lưu</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs">
                    Bấm vào biểu tượng trái tim ở góc thẻ tin để lưu lại các phòng bạn ưng ý nhất.
                  </p>
                </div>
              ) : (
                savedListings.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 rounded-xl border border-slate-100 p-2.5 transition hover:border-emerald-200 hover:bg-emerald-50/20"
                  >
                    <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      <Image
                        src={
                          item.mediaAssets?.[0]?.url ??
                          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80'
                        }
                        alt={item.title}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <h4 className="line-clamp-1 text-xs font-bold text-slate-900">
                          {item.title}
                        </h4>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                          <IconMapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{item.publicAddress}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs font-bold text-emerald-700">
                          {formatPrice(item.priceAmount, item.priceUnit)}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleSave(item)}
                            className="text-[11px] text-slate-400 hover:text-rose-600"
                          >
                            Xóa
                          </button>
                          <Link
                            href={`/phong-tro/${item.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                          >
                            Xem phòng
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {savedListings.length > 0 && (
              <div className="border-t border-slate-100 p-4">
                <Link
                  href="/phong-tro"
                  onClick={() => setDrawerOpen(false)}
                  className="block w-full rounded-xl bg-slate-100 py-2.5 text-center text-xs font-bold text-slate-700 hover:bg-slate-200 transition"
                >
                  Tiếp tục tìm thêm phòng khác
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within WishlistProvider');
  }
  return context;
}
