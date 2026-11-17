'use client';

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
  // Tạo URL chỉ đường Google Maps đến tọa độ công khai (đã làm lệch tâm 100-200m theo Luật 2)
  const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${publicLocation.lat},${publicLocation.lng}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-ink-100 bg-ink-50/50 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <IconMapPin className="h-5 w-5 text-brand-600" />
          <h3 className="text-base font-bold text-ink-900">Vị trí khu vực trên bản đồ</h3>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
          <IconShieldCheck className="h-3.5 w-3.5" />
          Bán kính bảo mật {publicRadiusM}m
        </span>
      </div>

      {/* SVG Canvas giả lập Bản đồ vệ tinh & vòng tròn an toàn 150m */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 sm:aspect-[21/9]">
        {/* Bản đồ nền OpenStreetMap / Canvas vector */}
        <div className="absolute inset-0 bg-[#e8ecef] opacity-80" />

        {/* Lưới đường sá cách điệu Cần Thơ */}
        <svg className="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#d5dcde" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Một số tuyến đường lớn cách điệu */}
          <path d="M -20 120 Q 300 100 800 240" fill="none" stroke="#ffffff" strokeWidth="8" />
          <path d="M 200 -20 Q 320 180 400 500" fill="none" stroke="#ffffff" strokeWidth="8" />
          <path d="M 50 280 L 700 80" fill="none" stroke="#f6a723" strokeWidth="4" opacity="0.6" />
        </svg>

        {/* Vòng tròn bán kính 150m làm mờ tâm */}
        <div className="absolute inset-0 flex items-center justify-center">
          {/* Vòng tròn tỏa sóng ngoài */}
          <div className="absolute h-48 w-48 animate-ping rounded-full bg-brand-400/20 duration-1000" />

          {/* Vòng tròn bảo mật chính 150m */}
          <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-2 border-dashed border-brand-500 bg-brand-500/20 backdrop-blur-[1px]">
            {/* Điểm tâm mờ */}
            <div className="flex flex-col items-center">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-600 text-white shadow-lg ring-4 ring-brand-200">
                <IconMapPin className="h-5 w-5" />
              </div>
              <span className="mt-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                Khu vực ~{publicRadiusM}m
              </span>
            </div>
          </div>
        </div>

        {/* Nút mở rộng xem trên Google Maps */}
        <div className="absolute bottom-3 right-3">
          <a
            href={gmapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-ink-800 shadow-md transition hover:bg-brand-50 hover:text-brand-700"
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
