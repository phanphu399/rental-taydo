'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Calculator,
  Zap,
  Droplets,
  Users,
  Trash2,
  ArrowRight,
  Check,
} from 'lucide-react';

export function RentCostCalculator() {
  const [rentPrice, setRentPrice] = useState<number>(2200000);
  const [occupants, setOccupants] = useState<number>(2);
  const [acUsage, setAcUsage] = useState<'FAN_ONLY' | 'AC_NIGHT' | 'AC_HEAVY'>('AC_NIGHT');
  const [waterMode, setWaterMode] = useState<'METER' | 'FIXED'>('FIXED');
  const includeWifi = true;

  // Tính tiền điện
  const getElectricCost = () => {
    switch (acUsage) {
      case 'FAN_ONLY':
        return 35 * 3500; // ~35 kWh
      case 'AC_NIGHT':
        return 90 * 3500; // ~90 kWh ban đêm
      case 'AC_HEAVY':
        return 160 * 3500; // ~160 kWh ngày & đêm
    }
  };

  // Tính tiền nước
  const getWaterCost = () => {
    if (waterMode === 'FIXED') {
      return occupants * 50000;
    }
    return occupants * 4 * 15000; // 4m3/người x 15k
  };

  const electricCost = getElectricCost();
  const waterCost = getWaterCost();
  const trashCost = 25000;
  const wifiCost = includeWifi ? 0 : 50000; // Thường khu trọ Cần Thơ miễn phí wifi

  const totalMonthlyCost = rentPrice + electricCost + waterCost + trashCost + wifiCost;
  const costPerPerson = Math.round(totalMonthlyCost / occupants);

  // Gợi ý khu vực Cần Thơ thực tế
  const getRecommendation = () => {
    if (rentPrice < 2000000) {
      return {
        area: 'Hẻm 51 Bờ Hồ Bún Xáng, Hẻm 132 Đường 3/2, KDC Thới Nhựt',
        desc: 'Phù hợp phòng trọ sinh viên có gác lửng, toilet riêng, cự ly đi bộ 5-10 phút đến ĐH Cần Thơ hoặc ĐH Y Dược.',
        minPrice: 1500000,
        maxPrice: 2000000,
      };
    }
    if (rentPrice <= 3500000) {
      return {
        area: 'Xuân Khánh, An Khánh, Hưng Lợi (Gần Cổng A & C ĐHCT)',
        desc: 'Đủ ngân sách thuê phòng trọ cao cấp có gác đúc, máy lạnh Inverter, khóa vân tay và bãi xe có camera 24/7.',
        minPrice: 2000000,
        maxPrice: 3500000,
      };
    }
    return {
      area: 'KDC Nam Long (Cái Răng), An Hòa, KDC Hồng Loan',
      desc: 'Có thể thuê Mini house hoặc căn hộ Studio đầy đủ nội thất (tủ lạnh, máy giặt, bếp riêng, giờ tự do 100%).',
      minPrice: 3500000,
      maxPrice: 6000000,
    };
  };

  const rec = getRecommendation();

  return (
    <section id="bang-tinh-chi-phi" className="py-12 sm:py-16 bg-slate-50/70 border-t border-slate-200/80 scroll-mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Header Section */}
        <div className="max-w-3xl mx-auto text-center mb-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-900 mb-2.5">
            <Calculator className="h-3.5 w-3.5 text-emerald-600" />
            <span>Công cụ thực tiễn cho người thuê trọ Cần Thơ</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.02em] text-slate-900">
            Ước tính tổng chi phí sinh hoạt mỗi tháng
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 max-w-xl mx-auto leading-relaxed">
            Ngoài tiền phòng, chi phí sinh hoạt thực tế bao gồm điện, nước và dịch vụ. Hãy chọn nhu cầu của bạn để lên kế hoạch tài chính chuẩn xác trước khi thuê.
          </p>
        </div>

        {/* Main Interactive Grid */}
        <div className="grid gap-8 lg:grid-cols-12 items-start max-w-5xl mx-auto">
          {/* Controls Box (7 cols) */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-sm space-y-6">
            {/* 1. Tiền thuê phòng */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="rent-slider" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  1. Mức giá thuê phòng trọ mong muốn
                </label>
                <span className="text-base font-extrabold text-emerald-700">
                  {rentPrice.toLocaleString('vi-VN')} đ/tháng
                </span>
              </div>
              <input
                id="rent-slider"
                type="range"
                min={1500000}
                max={5000000}
                step={100000}
                value={rentPrice}
                onChange={(e) => setRentPrice(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-100 rounded-lg"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 font-medium">
                <span>1.5 tr (Phòng cơ bản)</span>
                <span>2.5 tr (Có gác + máy lạnh)</span>
                <span>5.0 tr (Căn hộ mini)</span>
              </div>
            </div>

            {/* 2. Số người ở chung */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-2.5">
                2. Số người dọn vào ở chung
              </label>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setOccupants(num)}
                    className={`flex items-center justify-center gap-1 rounded-2xl py-2 px-1 text-[11px] sm:text-xs font-bold transition-all border cursor-pointer ${
                      occupants === num
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-sm'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Users className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                    <span className="truncate">{num} người</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Mức độ sử dụng máy lạnh & Thiết bị điện */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-2.5">
                3. Thói quen sử dụng điện (chuẩn 3.500 đ/kWh)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'FAN_ONLY' as const, title: 'Chỉ dùng quạt', sub: '~35 kWh/tháng' },
                  { id: 'AC_NIGHT' as const, title: 'Máy lạnh ban đêm', sub: '~90 kWh/tháng' },
                  { id: 'AC_HEAVY' as const, title: 'Bật thường xuyên', sub: '~160 kWh/tháng' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAcUsage(item.id)}
                    className={`flex flex-col items-center justify-center rounded-2xl p-3 text-center border transition-all ${
                      acUsage === item.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-sm font-bold'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-xs font-bold">{item.title}</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">{item.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Định mức nước & Tiện ích */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Cách tính nước:</span>
                <button
                  type="button"
                  onClick={() => setWaterMode(waterMode === 'FIXED' ? 'METER' : 'FIXED')}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 font-bold hover:bg-slate-200 transition"
                >
                  {waterMode === 'FIXED' ? 'Trọn gói (50k/người)' : 'Đồng hồ (15k/m³)'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Wifi cáp quang:</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Check className="h-3 w-3" /> Miễn phí
                </span>
              </div>
            </div>
          </div>

          {/* Results Summary Box (5 cols) */}
          <div className="lg:col-span-5 rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 p-6 sm:p-7 text-white shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-emerald-800/80 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                  Dự toán chi phí thực tế
                </span>
                <span className="rounded-full bg-emerald-800/80 border border-emerald-600/70 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  Cần Thơ 2026
                </span>
              </div>

              {/* Số tiền lớn nổi bật */}
              <div className="py-5">
                <span className="text-xs text-emerald-200/80 font-medium block">Tổng tiền phòng + dịch vụ:</span>
                <div className="font-display text-3xl sm:text-4xl font-black text-amber-300 mt-1 break-words">
                  {totalMonthlyCost.toLocaleString('vi-VN')} <span className="text-sm font-bold text-emerald-200">đ/tháng</span>
                </div>

                {occupants > 1 && (
                  <div className="mt-2 text-xs font-semibold text-emerald-100 bg-white/10 px-3 py-1.5 rounded-xl block w-fit max-w-full">
                    👉 Trung bình mỗi bạn trả: <strong className="text-amber-300 whitespace-nowrap">{costPerPerson.toLocaleString('vi-VN')} đ/tháng</strong>
                  </div>
                )}
              </div>

              {/* Chi tiết từng khoản chi */}
              <div className="space-y-2 border-t border-emerald-800/80 pt-4 text-xs">
                <div className="flex justify-between items-center gap-2 text-emerald-100">
                  <span className="truncate">Tiền phòng nguyên căn:</span>
                  <strong className="font-semibold shrink-0">{rentPrice.toLocaleString('vi-VN')} đ</strong>
                </div>
                <div className="flex justify-between items-center gap-2 text-emerald-100">
                  <span className="flex items-center gap-1 truncate">
                    <Zap className="h-3 w-3 text-amber-400 shrink-0" /> Tiền điện sinh hoạt:
                  </span>
                  <strong className="font-semibold shrink-0">{electricCost.toLocaleString('vi-VN')} đ</strong>
                </div>
                <div className="flex justify-between items-center gap-2 text-emerald-100">
                  <span className="flex items-center gap-1 truncate">
                    <Droplets className="h-3 w-3 text-cyan-300 shrink-0" /> Tiền nước ({occupants} người):
                  </span>
                  <strong className="font-semibold shrink-0">{waterCost.toLocaleString('vi-VN')} đ</strong>
                </div>
                <div className="flex justify-between items-center gap-2 text-emerald-100">
                  <span className="flex items-center gap-1 truncate">
                    <Trash2 className="h-3 w-3 text-emerald-400 shrink-0" /> Rác & An ninh:
                  </span>
                  <strong className="font-semibold shrink-0">{trashCost.toLocaleString('vi-VN')} đ</strong>
                </div>
              </div>
            </div>

            {/* Gợi ý khu vực Cần Thơ & CTA */}
            <div className="mt-6 pt-4 border-t border-emerald-800/80">
              <div className="rounded-2xl bg-white/10 p-3 text-xs leading-relaxed mb-4">
                <p className="font-bold text-amber-300 flex items-center gap-1 mb-1">
                  📍 Khu vực phù hợp tại Cần Thơ:
                </p>
                <p className="text-emerald-100 font-semibold">{rec.area}</p>
                <p className="text-[11px] text-emerald-200/80 mt-1">{rec.desc}</p>
              </div>

              <Link
                href={`/phong-tro?minPrice=${rec.minPrice}&maxPrice=${rec.maxPrice}`}
                className="flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold py-3 px-4 text-xs shadow-md transition hover:scale-[1.02] active:scale-95"
              >
                <span>Xem phòng trong tầm giá này</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
