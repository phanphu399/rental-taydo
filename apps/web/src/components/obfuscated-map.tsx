'use client';

import { useEffect, useRef, useState } from 'react';
import { IconMapPin, IconShieldCheck } from './icons';

interface ObfuscatedMapProps {
  publicLocation: { lat: number; lng: number };
  publicRadiusM?: number;
  publicAddress: string;
}

export function ObfuscatedMap({
  publicLocation,
  publicRadiusM = 150,
  publicAddress,
}: ObfuscatedMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<unknown>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);

  // Chuẩn hóa và bảo đảm tọa độ luôn gắn chặt vào Cần Thơ (Luật 3 & Bounding Guard)
  let safeLat = publicLocation?.lat ?? 10.0301;
  let safeLng = publicLocation?.lng ?? 105.7703;

  // Tự động sửa lỗi nếu bị đảo ngược tọa độ (PostGIS / Frontend swap)
  if (safeLat > 20 && safeLng < 20) {
    const tmp = safeLat;
    safeLat = safeLng;
    safeLng = tmp;
  }

  // Khung ranh giới Cần Thơ: Lat 9.8 - 10.25, Lng 105.5 - 106.0
  // Nếu tọa độ ngoài Cần Thơ, neo về trung tâm Ninh Kiều Cần Thơ (Đại học Cần Thơ)
  if (safeLat < 9.8 || safeLat > 10.25 || safeLng < 105.5 || safeLng > 106.0) {
    safeLat = 10.0301;
    safeLng = 105.7703;
  }

  const styleUrl =
    process.env['NEXT_PUBLIC_MAP_STYLE_URL'] ??
    process.env['NEXT_PUBLIC_MAP_TILE_URL'] ??
    'https://tiles.openfreemap.org/styles/liberty';

  useEffect(() => {
    let isMounted = true;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      if (!mapContainerRef.current) return;

      try {
        const maplibregl = await import('maplibre-gl');
        if (typeof window !== 'undefined' && !maplibregl.getWorkerUrl()) {
          maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
        }

        if (!isMounted || !mapContainerRef.current) return;

        const map = new maplibregl.Map({
          container: mapContainerRef.current,
          style: styleUrl,
          center: [safeLng, safeLat],
          zoom: 15,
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

          // Luôn căn chỉnh tâm về đúng tọa độ Cần Thơ
          map.setCenter([safeLng, safeLat]);
          map.setZoom(15);

          // GeoJSON source cho điểm mờ an toàn
          map.addSource('obfuscated-point', {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: [
                {
                  type: 'Feature',
                  geometry: {
                    type: 'Point',
                    coordinates: [safeLng, safeLat],
                  },
                  properties: {},
                },
              ],
            },
          });

          // Vòng tròn bảo mật 150m (bán kính theo zoom)
          map.addLayer({
            id: 'obfuscated-circle',
            type: 'circle',
            source: 'obfuscated-point',
            paint: {
              'circle-radius': [
                'interpolate',
                ['linear'],
                ['zoom'],
                10,
                15,
                13,
                45,
                15,
                90,
                17,
                180,
              ],
              'circle-color': '#059669',
              'circle-opacity': 0.18,
              'circle-stroke-width': 2,
              'circle-stroke-color': '#059669',
              'circle-stroke-opacity': 0.7,
            },
          });

          // Điểm tâm mờ
          map.addLayer({
            id: 'center-pin-dot',
            type: 'circle',
            source: 'obfuscated-point',
            paint: {
              'circle-radius': 7,
              'circle-color': '#059669',
              'circle-stroke-width': 2.5,
              'circle-stroke-color': '#ffffff',
            },
          });

          // Tự động kích hoạt căn chỉnh kích thước canvas
          map.resize();
        });

        // Theo dõi kích thước container để map luôn fill 100% canvas mượt mà
        if (mapContainerRef.current) {
          resizeObserver = new ResizeObserver(() => {
            if (mapInstanceRef.current) {
              const m = mapInstanceRef.current as { resize: () => void };
              m.resize();
            }
          });
          resizeObserver.observe(mapContainerRef.current);
        }

        // Bắt lỗi WebGL để chuyển fallback tức thì
        map.on('error', (e) => {
          const errMsg = (e as { error?: { message?: string } })?.error?.message ?? '';
          if (errMsg.includes('WebGL') && isMounted) {
            setMapError(true);
          }
        });
      } catch {
        if (isMounted) setMapError(true);
      }
    }

    void initMap();

    return () => {
      isMounted = false;
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (mapInstanceRef.current) {
        const map = mapInstanceRef.current as { remove: () => void };
        map.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [safeLat, safeLng, styleUrl]);

  // Tạo URL chỉ đường Google Maps đến tọa độ công khai Cần Thơ (đã làm lệch tâm 100-200m theo Luật 2)
  const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${safeLat},${safeLng}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-ink-100 bg-ink-50/50 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <IconMapPin className="h-5 w-5 text-brand-600" />
          <h3 className="text-base font-bold text-ink-900">Vị trí khu vực trên bản đồ Cần Thơ</h3>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
          <IconShieldCheck className="h-3.5 w-3.5" />
          Bán kính bảo mật {publicRadiusM}m
        </span>
      </div>

      {/* MapLibre Canvas Container */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 sm:aspect-[21/9]">
        <div ref={mapContainerRef} className="absolute inset-0 h-full w-full" />

        {/* Loading overlay */}
        {!mapLoaded && !mapError && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100/90 backdrop-blur-2xs">
            <div className="flex flex-col items-center gap-2">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
              <span className="text-xs font-medium text-slate-500">Đang tải bản đồ thực địa Cần Thơ...</span>
            </div>
          </div>
        )}

        {/* Error Fallback: Bản đồ OpenStreetMap Iframe tương tác trực tiếp Cần Thơ */}
        {mapError && (
          <iframe
            title="Bản đồ thực địa Cần Thơ"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${safeLng - 0.012}%2C${safeLat - 0.009}%2C${safeLng + 0.012}%2C${safeLat + 0.009}&layer=mapnik&marker=${safeLat}%2C${safeLng}`}
            className="absolute inset-0 h-full w-full border-0"
            loading="lazy"
          />
        )}

        {/* Nút mở rộng xem trên Google Maps */}
        <div className="absolute bottom-3 left-3 z-10">
          <a
            href={gmapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-ink-800 shadow-md backdrop-blur-sm transition hover:bg-brand-50 hover:text-brand-700"
          >
            <IconMapPin className="h-4 w-4 text-brand-600" />
            Mở Google Maps chỉ đường
          </a>
        </div>
      </div>

      {/* Thông điệp giải thích bảo mật theo Luật 2 */}
      <div className="bg-brand-50/40 p-4 text-xs leading-relaxed text-ink-600">
        <p className="flex items-start gap-2">
          <IconShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <span>
            <strong>Bảo vệ an ninh và quyền riêng tư:</strong> Vị trí hiển thị trên bản đồ được làm
            lệch tâm có chủ đích trong bán kính <strong>150 mét</strong> quanh tài sản thực tế. Địa
            chỉ công khai: <em>{publicAddress}</em>. Khi hẹn lịch xem phòng, chuyên viên Tây Đô Rental
            sẽ đón và hướng dẫn bạn tận nơi miễn phí 100%.
          </span>
        </p>
      </div>
    </div>
  );
}
