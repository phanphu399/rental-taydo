'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  MapPin,
  Building2,
  Coins,
  SlidersHorizontal,
  Sparkles,
  X,
  ChevronDown,
  Check,
  RotateCcw,
  Loader2,
  GraduationCap,
} from 'lucide-react';
import type { PublicLandmarkDto, PublicListingDto, PropertyCategory } from '../lib/api';

const DEFAULT_CANTHO_LANDMARKS: PublicLandmarkDto[] = [
  {
    id: 'lm-1',
    name: 'Đại học Cần Thơ (Khu II)',
    slug: 'dai-hoc-can-tho',
    category: 'UNIVERSITY',
    lat: 10.0301,
    lng: 105.7703,
    address: 'Đường 3 Tháng 2, Xuân Khánh, Ninh Kiều, Cần Thơ',
  },
  {
    id: 'lm-2',
    name: 'ĐH Y Dược Cần Thơ',
    slug: 'dai-hoc-y-duoc-can-tho',
    category: 'UNIVERSITY',
    lat: 10.0345,
    lng: 105.7592,
    address: '179 Nguyễn Văn Cừ, An Khánh, Ninh Kiều, Cần Thơ',
  },
  {
    id: 'lm-3',
    name: 'Đại học FPT Cần Thơ',
    slug: 'dai-hoc-fpt-can-tho',
    category: 'UNIVERSITY',
    lat: 10.0065,
    lng: 105.7332,
    address: 'Cầu Rau Răm, An Bình, Ninh Kiều, Cần Thơ',
  },
  {
    id: 'lm-4',
    name: 'Đại học Nam Cần Thơ',
    slug: 'dai-hoc-nam-can-tho',
    category: 'UNIVERSITY',
    lat: 10.0097,
    lng: 105.7423,
    address: '168 Nguyễn Văn Cừ nối dài, An Bình, Ninh Kiều, Cần Thơ',
  },
  {
    id: 'lm-5',
    name: 'Bến Ninh Kiều & Cầu Đi Bộ',
    slug: 'ben-ninh-kieu',
    category: 'TOURIST_ATTRACTION',
    lat: 10.0336,
    lng: 105.7876,
    address: 'Hai Bà Trưng, Tân An, Ninh Kiều, Cần Thơ',
  },
];

interface UnifiedFilterBarProps {
  landmarks?: PublicLandmarkDto[] | undefined;
  className?: string | undefined;
}

const CATEGORIES: { id: PropertyCategory | ''; label: string; icon: string }[] = [
  { id: '', label: 'Tất cả loại hình', icon: '🏠' },
  { id: 'BOARDING_ROOM', label: 'Phòng trọ / KTX', icon: '🚪' },
  { id: 'APARTMENT_HOUSE', label: 'Căn hộ mini', icon: '🏢' },
  { id: 'COMMERCIAL_SPACE', label: 'Mặt bằng kinh doanh', icon: '🏬' },
  { id: 'SALE_TRANSFER', label: 'Nhà bán / Sang nhượng', icon: '🏡' },
];

const DISTRICTS = [
  { slug: '', label: 'Tất cả quận / huyện' },
  { slug: 'ninh-kieu', label: 'Quận Ninh Kiều' },
  { slug: 'cai-rang', label: 'Quận Cái Răng' },
  { slug: 'binh-thuy', label: 'Quận Bình Thủy' },
  { slug: 'o-mon', label: 'Quận Ô Môn' },
  { slug: 'phong-dien', label: 'Huyện Phong Điền' },
];

const PRICE_PRESETS = [
  { label: 'Tất cả mức giá', min: undefined, max: undefined },
  { label: 'Dưới 1.5 triệu', min: undefined, max: 1500000 },
  { label: '1.5 - 2.5 triệu', min: 1500000, max: 2500000 },
  { label: '2.5 - 4.0 triệu', min: 2500000, max: 4000000 },
  { label: '4.0 - 7.0 triệu', min: 4000000, max: 7000000 },
  { label: 'Trên 7.0 triệu', min: 7000000, max: undefined },
];

const AREA_PRESETS = [
  { label: 'Tất cả diện tích', min: undefined, max: undefined },
  { label: 'Dưới 20 m²', min: undefined, max: 20 },
  { label: '20 - 30 m²', min: 20, max: 30 },
  { label: '30 - 50 m²', min: 30, max: 50 },
  { label: 'Trên 50 m²', min: 50, max: undefined },
];

const AMENITY_TAGS = [
  { id: 'gac-lung', label: 'Có gác lửng', q: 'gác lửng' },
  { id: 'may-lanh', label: 'Có máy lạnh', q: 'máy lạnh' },
  { id: 'tu-do', label: 'Giờ giấc tự do', q: 'tự do' },
  { id: 'wc-rieng', label: 'Toilet riêng', q: 'toilet riêng' },
  { id: 'tu-lanh', label: 'Tủ lạnh', q: 'tủ lạnh' },
  { id: 'may-giat', label: 'Máy giặt', q: 'máy giặt' },
  { id: 'wifi', label: 'Wifi tốc độ cao', q: 'wifi' },
  { id: 'pccc', label: 'An toàn PCCC', q: 'pccc' },
];

const POPULAR_SUGGESTIONS = [
  { label: '🎓 ĐH Cần Thơ (Khu II)', type: 'landmark' as const, slug: 'dai-hoc-can-tho' },
  { label: '🏥 ĐH Y Dược Cần Thơ', type: 'landmark' as const, slug: 'dai-hoc-y-duoc-can-tho' },
  { label: '💻 ĐH FPT Cần Thơ', type: 'landmark' as const, slug: 'dai-hoc-fpt-can-tho' },
  { label: '🏛️ ĐH Nam Cần Thơ', type: 'landmark' as const, slug: 'dai-hoc-nam-can-tho' },
  { label: '📍 Phường Xuân Khánh', type: 'query' as const, q: 'Xuân Khánh' },
  { label: '📍 Phường An Khánh', type: 'query' as const, q: 'An Khánh' },
  { label: '💰 Dưới 2 triệu', type: 'price' as const, max: 2000000 },
  { label: '💰 Dưới 3 triệu', type: 'price' as const, max: 3000000 },
  { label: '✨ Có gác lửng', type: 'query' as const, q: 'gác lửng' },
  { label: '❄️ Có máy lạnh', type: 'query' as const, q: 'máy lạnh' },
];

function UnifiedFilterBarInner({
  landmarks,
  className = '',
}: UnifiedFilterBarProps) {
  const safeLandmarks = Array.isArray(landmarks) && landmarks.length > 0 ? landmarks : DEFAULT_CANTHO_LANDMARKS;
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL States
  const currentQ = searchParams.get('q') ?? '';
  const currentCategory = (searchParams.get('category') as PropertyCategory) ?? '';
  const currentLandmark = searchParams.get('landmark') ?? '';
  const currentDistrict = searchParams.get('district') ?? '';
  const currentMinPrice = searchParams.get('minPrice') ?? '';
  const currentMaxPrice = searchParams.get('maxPrice') ?? '';
  const currentMinArea = searchParams.get('minArea') ?? '';
  const currentMaxArea = searchParams.get('maxArea') ?? '';
  const currentSort = searchParams.get('sort') ?? '';

  // Local Form States
  const [query, setQuery] = useState(currentQ);
  const [selectedCategory, setSelectedCategory] = useState<PropertyCategory | ''>(currentCategory);
  const [selectedLandmark, setSelectedLandmark] = useState(currentLandmark);
  const [selectedDistrict, setSelectedDistrict] = useState(currentDistrict);
  const [minPrice, setMinPrice] = useState(currentMinPrice);
  const [maxPrice, setMaxPrice] = useState(currentMaxPrice);
  const [minArea, setMinArea] = useState(currentMinArea);
  const [maxArea, setMaxArea] = useState(currentMaxArea);

  // Popover States
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isPriceOpen, setIsPriceOpen] = useState(false);
  const [isAdvancedModalOpen, setIsAdvancedModalOpen] = useState(false);

  // Autocomplete Async Fetch State
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [roomSuggestions, setRoomSuggestions] = useState<PublicListingDto[]>([]);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const priceBoxRef = useRef<HTMLDivElement>(null);

  // Đồng bộ state khi URL thay đổi
  useEffect(() => {
    setQuery(currentQ);
    setSelectedCategory(currentCategory);
    setSelectedLandmark(currentLandmark);
    setSelectedDistrict(currentDistrict);
    setMinPrice(currentMinPrice);
    setMaxPrice(currentMaxPrice);
    setMinArea(currentMinArea);
    setMaxArea(currentMaxArea);
  }, [
    currentQ,
    currentCategory,
    currentLandmark,
    currentDistrict,
    currentMinPrice,
    currentMaxPrice,
    currentMinArea,
    currentMaxArea,
  ]);

  // Click outside listener cho dropdowns
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (priceBoxRef.current && !priceBoxRef.current.contains(e.target as Node)) {
        setIsPriceOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Lọc gợi ý landmarks
  const cleanQ = query.trim().toLowerCase();
  const matchingLandmarks = cleanQ
    ? safeLandmarks.filter(
        (l) =>
          l.name.toLowerCase().includes(cleanQ) ||
          l.slug.includes(cleanQ) ||
          (l.address && l.address.toLowerCase().includes(cleanQ)),
      ).slice(0, 4)
    : [];

  // Lọc gợi ý quận
  const matchingDistricts = cleanQ
    ? DISTRICTS.filter(
        (d) => d.slug && (d.label.toLowerCase().includes(cleanQ) || d.slug.includes(cleanQ)),
      )
    : [];

  // Debounced fetch room listings khi gõ từ khóa
  useEffect(() => {
    if (!cleanQ || cleanQ.length < 2) {
      setRoomSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    setLoadingSuggestions(true);
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const apiUrl = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://127.0.0.1:3001/api/v1';
        const sp = new URLSearchParams({ q: cleanQ, pageSize: '4' });
        if (selectedCategory) sp.set('propertyCategory', selectedCategory);

        const res = await fetch(`${apiUrl}/public/listings?${sp.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const json = (await res.json()) as { data?: PublicListingDto[] };
          setRoomSuggestions(json.data ?? []);
        }
      } catch {
        // ignore abort
      } finally {
        setLoadingSuggestions(false);
      }
    }, 250);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [cleanQ, selectedCategory]);

  // Đếm số bộ lọc đang được kích hoạt
  const activeFilterCount = [
    selectedCategory,
    selectedLandmark,
    selectedDistrict,
    minPrice,
    maxPrice,
    minArea,
    maxArea,
  ].filter(Boolean).length;

  // Thực hiện điều hướng tìm kiếm với các tham số đã chọn
  const applyAllFilters = (customParams: Record<string, string | undefined> = {}) => {
    setIsSearchOpen(false);
    setIsPriceOpen(false);
    setIsAdvancedModalOpen(false);

    const sp = new URLSearchParams();

    // Query text
    const finalQ = customParams['q'] !== undefined ? customParams['q'] : query.trim();
    if (finalQ) sp.set('q', finalQ);

    // Category
    const finalCat = customParams['category'] !== undefined ? customParams['category'] : selectedCategory;
    if (finalCat) sp.set('category', finalCat);

    // Landmark
    const finalLm = customParams['landmark'] !== undefined ? customParams['landmark'] : selectedLandmark;
    if (finalLm) sp.set('landmark', finalLm);

    // District
    const finalDist = customParams['district'] !== undefined ? customParams['district'] : selectedDistrict;
    if (finalDist) sp.set('district', finalDist);

    // Price
    const finalMinPrice = customParams['minPrice'] !== undefined ? customParams['minPrice'] : minPrice;
    if (finalMinPrice) sp.set('minPrice', finalMinPrice);

    const finalMaxPrice = customParams['maxPrice'] !== undefined ? customParams['maxPrice'] : maxPrice;
    if (finalMaxPrice) sp.set('maxPrice', finalMaxPrice);

    // Area
    const finalMinArea = customParams['minArea'] !== undefined ? customParams['minArea'] : minArea;
    if (finalMinArea) sp.set('minArea', finalMinArea);

    const finalMaxArea = customParams['maxArea'] !== undefined ? customParams['maxArea'] : maxArea;
    if (finalMaxArea) sp.set('maxArea', finalMaxArea);

    // Preserve sort if present
    if (currentSort) sp.set('sort', currentSort);

    router.push(`/phong-tro${sp.toString() ? `?${sp.toString()}` : ''}`);
  };

  const handleResetFilters = () => {
    setQuery('');
    setSelectedCategory('');
    setSelectedLandmark('');
    setSelectedDistrict('');
    setMinPrice('');
    setMaxPrice('');
    setMinArea('');
    setMaxArea('');
    setIsSearchOpen(false);
    setIsPriceOpen(false);
    setIsAdvancedModalOpen(false);
    router.push('/phong-tro');
  };

  // Label hiển thị khoảng giá hiện tại trên nút bấm
  const getPriceLabel = () => {
    if (!minPrice && !maxPrice) return 'Mức giá';
    if (!minPrice && maxPrice) {
      const maxTr = Number(maxPrice) / 1_000_000;
      return `< ${maxTr}tr`;
    }
    if (minPrice && !maxPrice) {
      const minTr = Number(minPrice) / 1_000_000;
      return `> ${minTr}tr`;
    }
    return `${Number(minPrice) / 1_000_000} - ${Number(maxPrice) / 1_000_000}tr`;
  };

  // Tên địa danh hiện tại nếu đang chọn
  const currentLandmarkObj = safeLandmarks.find((l) => l.slug === selectedLandmark);

  return (
    <div className={`w-full space-y-3 ${className}`}>
      {/* ─── THANH TÌM KIẾM HỢP NHẤT DẠNG CAPSULE CAO CẤP (AIRBNB STYLE) ─── */}
      <div className="relative z-30 rounded-3xl border border-slate-200/90 bg-white/95 p-2 shadow-[0_8px_30px_rgb(0,0,0,0.06)] backdrop-blur-xl transition-all duration-200 focus-within:border-emerald-600 focus-within:shadow-[0_10px_35px_rgba(16,185,129,0.12)]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyAllFilters();
          }}
          className="flex flex-col md:flex-row items-stretch md:items-center gap-2"
        >
          {/* PHÂN ĐOẠN 1: Ô nhập từ khóa, trường ĐH & Gợi ý tức thì */}
          <div ref={searchBoxRef} className="relative flex-1 z-30">
            <div
              className={`flex items-center rounded-2xl px-3.5 py-2.5 transition cursor-text ${
                isSearchOpen ? 'bg-slate-50 ring-2 ring-emerald-600/20' : 'hover:bg-slate-50/70'
              }`}
              onClick={() => setIsSearchOpen(true)}
            >
              <Search className="h-4 w-4 text-emerald-700 shrink-0 mr-3" />
              <div className="flex-1 min-w-0 flex items-center">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setIsSearchOpen(true);
                  }}
                  onFocus={() => setIsSearchOpen(true)}
                  placeholder="Tìm theo trường ĐH, tuyến đường, khu vực... (VD: ĐH Cần Thơ, 3/2, Xuân Khánh)"
                  className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal outline-none truncate py-1"
                />
              </div>
              {loadingSuggestions && (
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600 shrink-0 mr-1.5" />
              )}
              {query && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuery('');
                    setIsSearchOpen(true);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/70 transition mr-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* POPUP AUTOCOMPLETE GỢI Ý ĐỀ XUẤT THÔNG MINH (Spacious, Zero-Collision) */}
            {isSearchOpen && (
              <div className="absolute left-0 top-full z-50 mt-2.5 w-full md:w-[620px] max-w-[calc(100vw-32px)] max-h-[500px] overflow-y-auto rounded-3xl border border-slate-200/90 bg-white p-4 shadow-[0_20px_50px_rgba(0,0,0,0.15)] ring-1 ring-slate-900/5 animate-in fade-in-0 zoom-in-95 duration-150 divide-y divide-slate-100">
                {/* Khi ô tìm kiếm rỗng: Hiện gợi ý phổ biến 1-click */}
                {!cleanQ && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1 mb-2">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        <span>Tìm kiếm phổ biến tại Cần Thơ</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {POPULAR_SUGGESTIONS.map((item) => (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => {
                              if (item.type === 'landmark') {
                                setSelectedLandmark(item.slug);
                                applyAllFilters({ landmark: item.slug, q: '' });
                              } else if (item.type === 'price') {
                                setMaxPrice(String(item.max));
                                applyAllFilters({ maxPrice: String(item.max) });
                              } else if (item.type === 'query') {
                                setQuery(item.q);
                                applyAllFilters({ q: item.q });
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                          >
                            <span>{item.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Danh sách các trường Đại học trọng điểm */}
                    <div className="pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1 mb-2">
                        <GraduationCap className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>Trường Đại học trọng điểm</span>
                      </div>
                      <div className="space-y-1">
                        {safeLandmarks.slice(0, 5).map((lm) => (
                          <button
                            key={lm.id}
                            type="button"
                            onClick={() => {
                              setSelectedLandmark(lm.slug);
                              setQuery(lm.name);
                              applyAllFilters({ landmark: lm.slug, q: '' });
                            }}
                            className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-left transition hover:bg-emerald-50/70 group cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0 pr-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100/70 text-emerald-700 shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition">
                                <GraduationCap className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 group-hover:text-emerald-950 truncate">
                                  {lm.name}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate">
                                  {lm.address ? lm.address : 'Thành phố Cần Thơ'}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-md bg-emerald-100/60 px-2 py-0.5 text-[10px] font-bold text-emerald-800 whitespace-nowrap">
                              Bán kính 5km
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Khi đang nhập từ khóa: Hiển thị kết quả tương thích tức thì */}
                {cleanQ && (
                  <div className="space-y-4 pt-1">
                    {/* Mục 1: Trường ĐH & Mốc địa danh */}
                    {matchingLandmarks.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1 mb-2">
                          <Building2 className="h-3 w-3 text-emerald-600" />
                          <span>Trường Đại học & Mốc địa danh</span>
                        </div>
                        <div className="space-y-1">
                          {matchingLandmarks.map((lm) => (
                            <button
                              key={lm.id}
                              type="button"
                              onClick={() => {
                                setSelectedLandmark(lm.slug);
                                setQuery(lm.name);
                                applyAllFilters({ landmark: lm.slug, q: '' });
                              }}
                              className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-left transition hover:bg-emerald-50/70 group cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0 pr-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                                  <MapPin className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-900 truncate">{lm.name}</p>
                                  <p className="text-[11px] text-slate-400 truncate">
                                    {lm.address ? lm.address : 'Cần Thơ'}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                Điểm mốc
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Mục 2: Quận / Huyện */}
                    {matchingDistricts.length > 0 && (
                      <div className="pt-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1 mb-2">
                          <MapPin className="h-3 w-3 text-blue-600" />
                          <span>Khu vực</span>
                        </div>
                        <div className="space-y-1">
                          {matchingDistricts.map((district) => (
                            <button
                              key={district.slug}
                              type="button"
                              onClick={() => {
                                setSelectedDistrict(district.slug);
                                setQuery(district.label);
                                applyAllFilters({ district: district.slug, q: '' });
                              }}
                              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-semibold text-slate-800 transition hover:bg-blue-50 hover:text-blue-900 cursor-pointer"
                            >
                              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-700 shrink-0">
                                <MapPin className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-bold text-slate-900">{district.label}</p>
                                <p className="text-[11px] text-slate-400">Khu vực trung tâm Cần Thơ</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Mục 3: Phòng trọ gợi ý trực tiếp */}
                    {roomSuggestions.length > 0 && (
                      <div className="pt-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1 mb-2">
                          <Building2 className="h-3.5 w-3.5 text-amber-600" />
                          <span>Phòng trọ phù hợp trực tiếp</span>
                        </div>
                        <div className="space-y-1.5">
                          {roomSuggestions.map((room) => {
                            const priceText = room.priceAmount
                              ? `${Math.round((room.priceAmount / 1_000_000) * 10) / 10}tr`
                              : 'Thương lượng';
                            return (
                              <div
                                key={room.id}
                                onClick={() => {
                                  setIsSearchOpen(false);
                                  router.push(`/phong-tro/${room.slug}`);
                                }}
                                className="flex items-center justify-between rounded-2xl p-2.5 cursor-pointer transition hover:bg-slate-50 border border-slate-100 group"
                              >
                                <div className="flex items-center gap-3 min-w-0 pr-3">
                                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 shrink-0">
                                    <Building2 className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 truncate">
                                      {room.title}
                                    </p>
                                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                      📍 {room.publicAddress}
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right shrink-0 whitespace-nowrap">
                                  <span className="block text-xs font-black text-emerald-700">
                                    {priceText}/tháng
                                  </span>
                                  <span className="text-[10px] text-slate-400">Đã khảo sát</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Nút tìm kiếm theo từ khóa đã nhập */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => applyAllFilters()}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-md transition hover:bg-emerald-800 active:scale-98 cursor-pointer"
                      >
                        <Search className="h-4 w-4" />
                        <span>Xem tất cả kết quả cho &quot;{query}&quot;</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Đường phân cách dọc trên desktop */}
          <div className="hidden md:block h-8 w-px bg-slate-200 my-auto" />

          {/* PHÂN ĐOẠN 2: Bộ chọn Loại hình BĐS */}
          <div className="relative shrink-0">
            <select
              value={selectedCategory}
              onChange={(e) => {
                const cat = e.target.value as PropertyCategory | '';
                setSelectedCategory(cat);
                applyAllFilters({ category: cat });
              }}
              className="w-full md:w-auto h-full flex items-center gap-1.5 rounded-2xl border-0 bg-slate-50/80 px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 transition outline-none cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Đường phân cách dọc trên desktop */}
          <div className="hidden md:block h-8 w-px bg-slate-200 my-auto" />

          {/* PHÂN ĐOẠN 3: Bộ chọn Mức giá Popover */}
          <div ref={priceBoxRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsPriceOpen(!isPriceOpen)}
              className={`w-full md:w-auto flex items-center justify-between md:justify-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                minPrice || maxPrice
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300/60'
                  : 'bg-slate-50/80 text-slate-800 hover:bg-slate-100'
              }`}
            >
              <Coins className="h-4 w-4 text-amber-600 shrink-0" />
              <span>{getPriceLabel()}</span>
              <ChevronDown className="h-3 w-3 text-slate-400 shrink-0" />
            </button>

            {/* POPOVER CHỌN MỨC GIÁ */}
            {isPriceOpen && (
              <div className="absolute left-0 md:left-auto md:right-0 top-full z-50 mt-2.5 w-72 max-w-[calc(100vw-32px)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl backdrop-blur-xl animate-in fade-in-0 zoom-in-95 duration-150 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                  <span>Khoảng giá thuê tháng</span>
                  {(minPrice || maxPrice) && (
                    <button
                      type="button"
                      onClick={() => {
                        setMinPrice('');
                        setMaxPrice('');
                        applyAllFilters({ minPrice: '', maxPrice: '' });
                      }}
                      className="text-[11px] text-emerald-700 hover:underline"
                    >
                      Bỏ chọn
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  {PRICE_PRESETS.map((p) => {
                    const isSelected =
                      (p.min === undefined ? '' : String(p.min)) === minPrice &&
                      (p.max === undefined ? '' : String(p.max)) === maxPrice;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          const newMin = p.min !== undefined ? String(p.min) : '';
                          const newMax = p.max !== undefined ? String(p.max) : '';
                          setMinPrice(newMin);
                          setMaxPrice(newMax);
                          applyAllFilters({ minPrice: newMin, maxPrice: newMax });
                        }}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-100/80 font-bold text-emerald-950 border border-emerald-300'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <span>{p.label}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-emerald-700" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* PHÂN ĐOẠN 4: Nút Mở Bộ Lọc Nâng Cao (Modal Tiện ích) */}
          <button
            type="button"
            onClick={() => setIsAdvancedModalOpen(true)}
            className={`w-full md:w-auto flex items-center justify-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
              activeFilterCount > 0
                ? 'bg-emerald-100/80 text-emerald-950 border border-emerald-400'
                : 'bg-slate-50/80 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 text-emerald-700" />
            <span>Bộ lọc nâng cao</span>
            {activeFilterCount > 0 && (
              <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-700 text-[10px] font-black text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* PHÂN ĐOẠN 5: Nút Tìm Kiếm Chính (Emerald CTA Button) */}
          <button
            type="submit"
            className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-6 py-2.5 text-xs font-bold text-white shadow-md transition-all duration-200 hover:bg-emerald-800 hover:shadow-lg active:scale-95 cursor-pointer shrink-0"
          >
            <Search className="h-4 w-4" />
            <span>Tìm kiếm</span>
          </button>
        </form>
      </div>

      {/* ─── HÀNG CHIP GỢI Ý 1-CLICK & CHIP TIÊU CHÍ ĐANG CHỌN ─── */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 text-xs">
        <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-amber-500" />
            Gợi ý nhanh:
          </span>

          {/* Chip đang kích hoạt (có thể xóa nhanh) */}
          {selectedCategory && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900">
              <span>{CATEGORIES.find((c) => c.id === selectedCategory)?.label}</span>
              <button
                type="button"
                onClick={() => applyAllFilters({ category: '' })}
                className="hover:text-emerald-700"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {currentLandmarkObj && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900">
              <span>🎓 {currentLandmarkObj.name}</span>
              <button
                type="button"
                onClick={() => applyAllFilters({ landmark: '' })}
                className="hover:text-emerald-700"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {selectedDistrict && (
            <span className="inline-flex items-center gap-1 rounded-full border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-900">
              <span>📍 {DISTRICTS.find((d) => d.slug === selectedDistrict)?.label}</span>
              <button
                type="button"
                onClick={() => applyAllFilters({ district: '' })}
                className="hover:text-blue-700"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {/* Chip gợi ý phổ biến có sẵn */}
          <button
            type="button"
            onClick={() => applyAllFilters({ landmark: 'dai-hoc-can-tho' })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer active:scale-95 whitespace-nowrap ${
              selectedLandmark === 'dai-hoc-can-tho'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'border-slate-200 bg-white/80 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            🎓 ĐH Cần Thơ Khu II
          </button>

          <button
            type="button"
            onClick={() => applyAllFilters({ landmark: 'dai-hoc-y-duoc-can-tho' })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer active:scale-95 whitespace-nowrap ${
              selectedLandmark === 'dai-hoc-y-duoc-can-tho'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'border-slate-200 bg-white/80 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            🏥 ĐH Y Dược
          </button>

          <button
            type="button"
            onClick={() => applyAllFilters({ district: 'ninh-kieu' })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer active:scale-95 whitespace-nowrap ${
              selectedDistrict === 'ninh-kieu'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'border-slate-200 bg-white/80 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            📍 Q. Ninh Kiều
          </button>

          <button
            type="button"
            onClick={() => applyAllFilters({ maxPrice: '2000000', minPrice: '' })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer active:scale-95 whitespace-nowrap ${
              maxPrice === '2000000' && !minPrice
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'border-slate-200 bg-white/80 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            💰 Dưới 2 triệu
          </button>

          <button
            type="button"
            onClick={() => applyAllFilters({ q: 'gác lửng' })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer active:scale-95 whitespace-nowrap ${
              query === 'gác lửng'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'border-slate-200 bg-white/80 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            ✨ Có gác lửng
          </button>

          <button
            type="button"
            onClick={() => applyAllFilters({ q: 'máy lạnh' })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer active:scale-95 whitespace-nowrap ${
              query === 'máy lạnh'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'border-slate-200 bg-white/80 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            ❄️ Có máy lạnh
          </button>

          <button
            type="button"
            onClick={() => applyAllFilters({ q: 'tự do' })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer active:scale-95 whitespace-nowrap ${
              query === 'tự do'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'border-slate-200 bg-white/80 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            🛵 Giờ tự do
          </button>
        </div>

        {/* Nút đặt lại toàn bộ bộ lọc nếu có tiêu chí đang chọn */}
        {(activeFilterCount > 0 || query) && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-800 transition whitespace-nowrap shrink-0 hover:underline cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Xóa lọc</span>
          </button>
        )}
      </div>

      {/* ─── MODAL BỘ LỌC NÂNG CAO (SLIDE-OVER / MODAL CHI TIẾT) ─── */}
      {isAdvancedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in-0 duration-200">
          <div className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-5 w-5 text-emerald-700" />
                <h3 className="text-base font-bold text-slate-900">Bộ lọc tìm kiếm chi tiết</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAdvancedModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 1. Loại hình BĐS */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Loại hình bất động sản
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex items-center gap-2 rounded-xl p-2.5 text-xs font-medium border text-left transition cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span className="truncate">{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Trường Đại học & Điểm mốc */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Gần trường Đại học / Điểm mốc
              </label>
              <select
                value={selectedLandmark}
                onChange={(e) => setSelectedLandmark(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-600"
              >
                <option value="">Tất cả các trường ĐH & khu vực</option>
                {safeLandmarks.map((lm) => (
                  <option key={lm.id} value={lm.slug}>
                    {lm.name} ({lm.category === 'UNIVERSITY' ? 'Trường ĐH' : 'Điểm mốc'})
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Quận / Huyện */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Quận / Huyện Cần Thơ
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DISTRICTS.map((d) => (
                  <button
                    key={d.slug}
                    type="button"
                    onClick={() => setSelectedDistrict(d.slug)}
                    className={`rounded-xl p-2.5 text-xs font-medium border text-center transition cursor-pointer truncate ${
                      selectedDistrict === d.slug
                        ? 'border-blue-600 bg-blue-50 text-blue-950 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Khoảng diện tích (m²) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Diện tích phòng (m²)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AREA_PRESETS.map((a) => {
                  const isSelected =
                    (a.min === undefined ? '' : String(a.min)) === minArea &&
                    (a.max === undefined ? '' : String(a.max)) === maxArea;
                  return (
                    <button
                      key={a.label}
                      type="button"
                      onClick={() => {
                        setMinArea(a.min !== undefined ? String(a.min) : '');
                        setMaxArea(a.max !== undefined ? String(a.max) : '');
                      }}
                      className={`rounded-xl p-2 text-xs font-medium border text-center transition cursor-pointer ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      {a.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Tiện ích mong muốn */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Tiện ích & Yêu cầu thực tế
              </label>
              <div className="flex flex-wrap gap-2">
                {AMENITY_TAGS.map((amenity) => {
                  const isChecked = query.toLowerCase().includes(amenity.q.toLowerCase());
                  return (
                    <button
                      key={amenity.id}
                      type="button"
                      onClick={() => {
                        if (isChecked) {
                          setQuery(query.replace(new RegExp(amenity.q, 'gi'), '').trim());
                        } else {
                          setQuery(query ? `${query} ${amenity.q}` : amenity.q);
                        }
                      }}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        isChecked
                          ? 'border-emerald-600 bg-emerald-700 text-white font-bold'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      {isChecked ? `✓ ${amenity.label}` : `+ ${amenity.label}`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 transition underline cursor-pointer"
              >
                Đặt lại toàn bộ
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdvancedModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => applyAllFilters()}
                  className="rounded-xl bg-emerald-700 px-6 py-2 text-xs font-bold text-white shadow hover:bg-emerald-800 transition cursor-pointer"
                >
                  Áp dụng bộ lọc
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function UnifiedFilterBar(props: UnifiedFilterBarProps) {
  return (
    <Suspense
      fallback={
        <div
          className={`w-full rounded-2xl bg-white border border-slate-200/90 p-4 shadow-md animate-pulse h-[72px] ${
            props.className ?? ''
          }`}
        />
      }
    >
      <UnifiedFilterBarInner {...props} />
    </Suspense>
  );
}
