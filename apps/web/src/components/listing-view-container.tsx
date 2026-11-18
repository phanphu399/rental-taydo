'use client';

import { useEffect, useRef, useState } from 'react';
import type { PublicLandmarkDto, PublicListingDto } from '../lib/api';
import { ListingCard } from './listing-card';
import { IconMapPin, IconShieldCheck } from './icons';

function toSafeCanThoCoords(lng?: number, lat?: number): [number, number] {
  let safeLng = lng ?? 105.7703;
  let safeLat = lat ?? 10.0301;
  if (safeLat > 20 && safeLng < 20) {
    const tmp = safeLat;
    safeLat = safeLng;
    safeLng = tmp;
  }
  if (safeLat < 9.8 || safeLat > 10.25 || safeLng < 105.5 || safeLng > 106.0) {
    safeLng = 105.7703;
    safeLat = 10.0301;
  }
  return [safeLng, safeLat];
}

interface ListingViewContainerProps {
  listings: PublicListingDto[];
  landmarks: PublicLandmarkDto[];
}

export function ListingViewContainer({ listings, landmarks }: ListingViewContainerProps) {
  const [viewMode, setViewMode] = useState<'GRID' | 'MAP'>('GRID');
  const [hoveredListingId, setHoveredListingId] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<unknown>(null);
  const markersRef = useRef<unknown[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);

  const styleUrl =
    process.env['NEXT_PUBLIC_MAP_STYLE_URL'] ??
    process.env['NEXT_PUBLIC_MAP_TILE_URL'] ??
    'https://tiles.openfreemap.org/styles/liberty';

  // Khởi tạo bản đồ khi ở chế độ MAP lần đầu tiên
  useEffect(() => {
    if (viewMode !== 'MAP' || !mapContainerRef.current || mapInstanceRef.current) return;

    let isMounted = true;

    async function initSplitMap() {
      if (!mapContainerRef.current) return;

      try {
        const maplibregl = await import('maplibre-gl');
        if (typeof window !== 'undefined' && !maplibregl.getWorkerUrl()) {
          maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
        }
        if (!isMounted || !mapContainerRef.current) return;

        // Tọa độ trung tâm: Ninh Kiều, Cần Thơ hoặc điểm hợp lệ đầu tiên
        const defaultCenter: [number, number] = [105.7703, 10.0301];
        const center =
          listings.length > 0 && listings[0]
            ? toSafeCanThoCoords(listings[0].publicLocation.lng, listings[0].publicLocation.lat)
            : defaultCenter;

        const map = new maplibregl.Map({
          container: mapContainerRef.current,
          style: styleUrl,
          center,
          zoom: 13,
          attributionControl: false,
        });

        mapInstanceRef.current = map;

        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
        map.addControl(
          new maplibregl.AttributionControl({ compact: true, customAttribution: '© OpenStreetMap' }),
          'bottom-right',
        );

        map.on('load', () => {
          if (!isMounted) return;
          setMapLoaded(true);

          // Thêm GeoJSON vòng tròn 150m cho tất cả các phòng trọ
          const features = listings.map((l) => {
            const coords = toSafeCanThoCoords(l.publicLocation.lng, l.publicLocation.lat);
            return {
              type: 'Feature' as const,
              geometry: {
                type: 'Point' as const,
                coordinates: coords,
              },
              properties: {
                id: l.id,
                title: l.title,
                price: l.priceAmount ? `${Math.round((l.priceAmount / 1_000_000) * 10) / 10}tr` : 'Thương lượng',
                slug: l.slug,
              },
            };
          });

          map.addSource('all-listings', {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features,
            },
          });

          // Lớp vòng tròn an toàn 150m
          map.addLayer({
            id: 'listings-radius-circle',
            type: 'circle',
            source: 'all-listings',
            paint: {
              'circle-radius': [
                'interpolate',
                ['linear'],
                ['zoom'],
                11,
                20,
                13,
                50,
                15,
                100,
                17,
                200,
              ],
              'circle-color': '#059669',
              'circle-opacity': 0.15,
              'circle-stroke-width': 1.5,
              'circle-stroke-color': '#059669',
              'circle-stroke-opacity': 0.6,
            },
          });

          // Markers HTML tương tác cho từng phòng
          markersRef.current.forEach((m) => {
            const marker = m as { remove: () => void };
            marker.remove();
          });
          markersRef.current = [];

          listings.forEach((l) => {
            const el = document.createElement('div');
            el.className = 'listing-map-marker cursor-pointer transition-transform duration-200 hover:scale-110';
            const priceText = l.priceAmount
              ? `${Math.round((l.priceAmount / 1_000_000) * 10) / 10}tr`
              : 'Thỏa thuận';

            el.innerHTML = `
              <div class="rounded-full px-2.5 py-1 text-[11px] font-extrabold shadow-md border border-emerald-300 bg-white text-emerald-800 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition flex items-center gap-1">
                <span>📍</span>
                <span>${priceText}</span>
              </div>
            `;

            const popup = new maplibregl.Popup({ offset: 25, closeButton: false }).setHTML(`
              <div class="p-2 max-w-[200px] text-xs font-sans">
                <p class="font-bold text-slate-900 line-clamp-2">${l.title}</p>
                <p class="mt-1 font-extrabold text-emerald-700">${priceText}/tháng</p>
                <a href="/phong-tro/${l.slug}" class="mt-1.5 inline-block text-[11px] font-semibold text-emerald-600 hover:underline">
                  Xem chi tiết phòng →
                </a>
              </div>
            `);

            const marker = new maplibregl.Marker({ element: el })
              .setLngLat(toSafeCanThoCoords(l.publicLocation.lng, l.publicLocation.lat))
              .setPopup(popup)
              .addTo(map);

            markersRef.current.push(marker);
          });

          // Thêm marker mốc trường Đại học / Landmark
          landmarks.forEach((lm) => {
            if (!Number.isFinite(lm.lat) || !Number.isFinite(lm.lng)) return;
            const el = document.createElement('div');
            el.className = 'landmark-map-marker pointer-events-none';
            el.innerHTML = `
              <span class="rounded-lg bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-white shadow-md whitespace-nowrap">
                🎓 ${lm.name}
              </span>
            `;
            const marker = new maplibregl.Marker({ element: el })
              .setLngLat(toSafeCanThoCoords(lm.lng, lm.lat))
              .addTo(map);
            markersRef.current.push(marker);
          });
          map.resize();
        });
      } catch {
        // Fallback gracefully
      }
    }

    void initSplitMap();

    return () => {
      isMounted = false;
    };
  }, [viewMode, listings, landmarks, styleUrl]);

  // Tự động resize map khi chuyển sang chế độ MAP (0ms delay)
  useEffect(() => {
    if (viewMode === 'MAP' && mapInstanceRef.current) {
      const map = mapInstanceRef.current as { resize: () => void };
      map.resize();
      const timer = setTimeout(() => {
        map.resize();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [viewMode]);

  // Dọn dẹp map khi unmount component
  useEffect(() => {
    return () => {
      markersRef.current.forEach((m) => {
        const marker = m as { remove: () => void };
        marker.remove();
      });
      markersRef.current = [];
      if (mapInstanceRef.current) {
        const map = mapInstanceRef.current as { remove: () => void };
        map.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Khi hover vào listing bên trái -> highlight & flyTo marker trên bản đồ
  useEffect(() => {
    if (!hoveredListingId || !mapInstanceRef.current) return;
    const target = listings.find((l) => l.id === hoveredListingId);
    if (!target) return;

    const map = mapInstanceRef.current as {
      easeTo: (opts: { center: [number, number]; duration: number }) => void;
    };
    map.easeTo({
      center: toSafeCanThoCoords(target.publicLocation.lng, target.publicLocation.lat),
      duration: 600,
    });
  }, [hoveredListingId, listings]);

  return (
    <div className="space-y-4">
      {/* View Switcher: Nút chuyển chế độ xem */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 font-medium">
          Tìm thấy <strong className="text-slate-900">{listings.length}</strong> phòng trọ phù hợp
        </span>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setViewMode('GRID')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'GRID'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect width="7" height="7" x="3" y="3" rx="1" />
              <rect width="7" height="7" x="14" y="3" rx="1" />
              <rect width="7" height="7" x="14" y="14" rx="1" />
              <rect width="7" height="7" x="3" y="14" rx="1" />
            </svg>
            <span>Lưới tin</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('MAP')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'MAP'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <IconMapPin className="h-3.5 w-3.5" />
            <span>Bản đồ thực địa (Split Map)</span>
          </button>
        </div>
      </div>

      {/* Chế độ Grid Thường: 100% full-width, 3-4 cột thoáng đãng */}
      <div className={viewMode === 'GRID' ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'hidden'}>
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>

      {/* Chế độ Split Map View Chuẩn PropTech Airbnb */}
      <div className={viewMode === 'MAP' ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[680px]' : 'hidden'}>
        {/* Cột trái: Danh sách phòng cuộn */}
        <div className="lg:col-span-6 overflow-y-auto max-h-[780px] pr-2 space-y-4">
          {listings.map((listing) => (
            <div
              key={listing.id}
              onMouseEnter={() => setHoveredListingId(listing.id)}
              onMouseLeave={() => setHoveredListingId(null)}
              className={`transition-all ${hoveredListingId === listing.id ? 'ring-2 ring-emerald-600 rounded-2xl' : ''}`}
            >
              <ListingCard listing={listing} />
            </div>
          ))}
        </div>

        {/* Cột phải: Bản đồ tương tác Sticky với Vòng tròn an toàn 150m */}
        <div className="lg:col-span-6 sticky top-20 h-[780px] rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-slate-800">
              <IconMapPin className="h-4 w-4 text-emerald-700" />
              Bản đồ thực tế Cần Thơ (MapLibre OpenStreetMap)
            </span>
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
              <IconShieldCheck className="h-3 w-3" />
              Bán kính bảo mật 150m
            </span>
          </div>

          {/* MapLibre Canvas Container */}
          <div className="relative flex-1 bg-slate-100 overflow-hidden">
            <div ref={mapContainerRef} className="absolute inset-0 h-full w-full" />

            {!mapLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-100/90 backdrop-blur-2xs">
                <div className="flex flex-col items-center gap-2">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                  <span className="text-xs font-medium text-slate-500">Đang tải bản đồ Cần Thơ...</span>
                </div>
              </div>
            )}

            {/* Note bảo vệ an toàn 150m dưới góc bản đồ */}
            <div className="absolute bottom-3 left-3 right-3 z-10 rounded-xl bg-white/95 p-2.5 text-[11px] text-slate-600 shadow-md backdrop-blur-md border border-slate-200">
              <p className="flex items-center gap-1.5 font-medium">
                <IconShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>
                  Vị trí hiển thị được làm lệch tâm có chủ đích trong bán kính <strong>150m</strong> để bảo mật số nhà chủ trọ (Luật 2). Chuyên viên Tây Đô Rental sẽ dẫn bạn xem phòng miễn phí.
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
