'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, MapPin, Building2, Sparkles, ArrowRight, X, Loader2 } from 'lucide-react';
import type { PublicListingDto, PublicLandmarkDto } from '../lib/api';

interface SearchAutocompleteProps {
  className?: string | undefined;
  placeholder?: string | undefined;
  initialValue?: string | undefined;
  category?: string | undefined;
  landmarks?: PublicLandmarkDto[] | undefined;
  onSelectLandmark?: ((slug: string) => void) | undefined;
  onSearchSubmit?: ((query: string) => void) | undefined;
}

const CANTHO_AREAS = [
  { slug: 'ninh-kieu', label: 'Quận Ninh Kiều', type: 'DISTRICT' as const },
  { slug: 'cai-rang', label: 'Quận Cái Răng', type: 'DISTRICT' as const },
  { slug: 'binh-thuy', label: 'Quận Bình Thủy', type: 'DISTRICT' as const },
  { slug: 'o-mon', label: 'Quận Ô Môn', type: 'DISTRICT' as const },
  { slug: 'phong-dien', label: 'Huyện Phong Điền', type: 'DISTRICT' as const },
];

const POPULAR_SEARCHES = [
  { label: 'Đại học Cần Thơ Khu II', type: 'landmark', slug: 'dai-hoc-can-tho-khu-ii' },
  { label: 'Đại học Y Dược', type: 'landmark', slug: 'dai-hoc-y-duoc-can-tho' },
  { label: 'Phường Xuân Khánh', type: 'query', q: 'Xuân Khánh' },
  { label: 'Phòng trọ dưới 2 triệu', type: 'price', maxPrice: '2000000' },
  { label: 'Phòng có gác lửng', type: 'query', q: 'gác lửng' },
  { label: 'Quận Ninh Kiều', type: 'district', slug: 'ninh-kieu' },
];

export function SearchAutocomplete({
  className = '',
  placeholder = 'Tìm theo trường ĐH, khu vực, tên đường hoặc tiện ích (VD: ĐH Cần Thơ, gác lửng)...',
  initialValue = '',
  category,
  landmarks = [],
  onSelectLandmark,
  onSearchSubmit,
}: SearchAutocompleteProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialValue);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roomSuggestions, setRoomSuggestions] = useState<PublicListingDto[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Lọc landmarks theo từ khóa
  const cleanQ = query.trim().toLowerCase();
  const matchingLandmarks = cleanQ
    ? landmarks.filter(
        (l) =>
          l.name.toLowerCase().includes(cleanQ) ||
          l.slug.includes(cleanQ) ||
          (l.address && l.address.toLowerCase().includes(cleanQ)),
      ).slice(0, 3)
    : [];

  // Lọc quận huyện
  const matchingAreas = cleanQ
    ? CANTHO_AREAS.filter((a) => a.label.toLowerCase().includes(cleanQ) || a.slug.includes(cleanQ))
    : [];

  // Debounced fetch room listings khi gõ từ khóa
  useEffect(() => {
    if (!cleanQ || cleanQ.length < 2) {
      setRoomSuggestions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const apiUrl = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://127.0.0.1:3001/api/v1';
        const params = new URLSearchParams({
          q: cleanQ,
          pageSize: '4',
        });
        if (category) params.set('propertyCategory', category);

        const res = await fetch(`${apiUrl}/public/listings?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const json = (await res.json()) as { data?: PublicListingDto[] };
          setRoomSuggestions(json.data ?? []);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [cleanQ, category]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(query.trim());
      return;
    }
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (category) params.set('category', category);
    router.push(`/phong-tro${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleSelectLandmark = (lm: PublicLandmarkDto) => {
    setIsOpen(false);
    setQuery(lm.name);
    if (onSelectLandmark) {
      onSelectLandmark(lm.slug);
      return;
    }
    const params = new URLSearchParams({ landmark: lm.slug });
    if (category) params.set('category', category);
    router.push(`/phong-tro?${params.toString()}`);
  };

  const handleSelectArea = (area: (typeof CANTHO_AREAS)[number]) => {
    setIsOpen(false);
    setQuery(area.label);
    const params = new URLSearchParams({ district: area.slug });
    if (category) params.set('category', category);
    router.push(`/phong-tro?${params.toString()}`);
  };

  const handlePopularClick = (item: (typeof POPULAR_SEARCHES)[number]) => {
    setIsOpen(false);
    setQuery(item.label);
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (item.type === 'landmark' && item.slug) params.set('landmark', item.slug);
    if (item.type === 'district' && item.slug) params.set('district', item.slug);
    if (item.type === 'price' && item.maxPrice) params.set('maxPrice', item.maxPrice);
    if (item.type === 'query' && item.q) params.set('q', item.q);
    router.push(`/phong-tro?${params.toString()}`);
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form onSubmit={handleSubmit} className="relative flex items-center w-full gap-2">
        <div className="relative flex-1 flex items-center rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-xs transition-all focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/15">
          <Search className="h-4 w-4 text-emerald-700 shrink-0 mr-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={placeholder}
            className="w-full bg-transparent text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-emerald-600 shrink-0 mr-1.5" />}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setIsOpen(true);
              }}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition mr-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="flex items-center gap-1.5 rounded-2xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 shrink-0 active:scale-95 cursor-pointer"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Tìm kiếm</span>
        </button>
      </form>

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[420px] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/98 p-3 shadow-xl backdrop-blur-xl animate-in fade-in-0 zoom-in-95 duration-150">
          {/* Khi ô tìm kiếm rỗng: Hiện gợi ý phổ biến */}
          {!cleanQ && (
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>Tìm kiếm phổ biến tại Cần Thơ</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 px-1">
                {POPULAR_SEARCHES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handlePopularClick(item)}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Khi đang gõ: Hiện kết quả phù hợp */}
          {cleanQ && (
            <div className="space-y-3">
              {/* Mục 1: Địa điểm & Trường ĐH */}
              {matchingLandmarks.length > 0 && (
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 py-0.5">
                    <Building2 className="h-3 w-3 text-emerald-600" />
                    <span>Trường Đại học & Mốc địa danh</span>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {matchingLandmarks.map((lm) => (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => handleSelectLandmark(lm)}
                        className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-slate-800 transition hover:bg-emerald-50 hover:text-emerald-900"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{lm.name}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">Bán kính 5km</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Mục 2: Quận / Huyện */}
              {matchingAreas.length > 0 && (
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 py-0.5">
                    <MapPin className="h-3 w-3 text-blue-600" />
                    <span>Khu vực</span>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {matchingAreas.map((area) => (
                      <button
                        key={area.slug}
                        type="button"
                        onClick={() => handleSelectArea(area)}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-slate-800 transition hover:bg-blue-50 hover:text-blue-900"
                      >
                        <MapPin className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                        <span>{area.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Mục 3: Phòng trọ gợi ý trực tiếp */}
              {roomSuggestions.length > 0 && (
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 py-0.5">
                    <Building2 className="h-3 w-3 text-amber-600" />
                    <span>Phòng trọ gợi ý trực tiếp</span>
                  </div>
                  <div className="mt-1 space-y-1">
                    {roomSuggestions.map((room) => {
                      const priceText = room.priceAmount
                        ? `${Math.round((room.priceAmount / 1_000_000) * 10) / 10}tr`
                        : 'Thương lượng';
                      return (
                        <div
                          key={room.id}
                          onClick={() => {
                            setIsOpen(false);
                            router.push(`/phong-tro/${room.slug}`);
                          }}
                          className="flex items-center justify-between rounded-xl p-2 cursor-pointer transition hover:bg-slate-50 border border-transparent hover:border-slate-100"
                        >
                          <div className="min-w-0 flex-1 pr-3">
                            <p className="text-xs font-bold text-slate-900 truncate">{room.title}</p>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              📍 {room.publicAddress}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-black text-emerald-700">
                            {priceText}/tháng
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Nút tìm kiếm theo từ khóa đã nhập */}
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 border border-emerald-200/60"
              >
                <span>Xem tất cả kết quả cho &quot;{query}&quot;</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
