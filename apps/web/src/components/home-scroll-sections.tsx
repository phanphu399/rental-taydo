'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Building2, Store } from 'lucide-react';
import type { PublicListingDto } from '../lib/api';
import { ListingCardProptech } from './listing-card-proptech';

interface HomeScrollSectionsProps {
  boardingRooms: PublicListingDto[];
  apartments: PublicListingDto[];
  commercialAndSales: PublicListingDto[];
}

export function HomeScrollSections({
  boardingRooms,
  apartments,
  commercialAndSales,
}: HomeScrollSectionsProps) {
  return (
    <div className="space-y-16 sm:space-y-24 py-12 sm:py-16">
      {/* ─── SECTION 1: PHÒNG TRỌ SINH VIÊN NỔI BẬT ─────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="mx-auto max-w-7xl px-4 sm:px-6"
      >
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 mb-2">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>Dành cho sinh viên & tân sinh viên Cần Thơ</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.02em] text-slate-900">
              Phòng trọ sinh viên giá tốt & an ninh
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
              Mức giá từ 1.6 - 2.8 triệu/tháng, có gác lửng đúc, máy lạnh, khóa vân tay và camera 24/7.
              Đã đo đạc công tơ điện và áp lực nước thực tế.
            </p>
          </div>
          <Link
            href="/phong-tro?category=BOARDING_ROOM"
            className="group flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 transition shrink-0"
          >
            <span>Xem thêm 120+ phòng trọ</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {boardingRooms.slice(0, 6).map((listing, idx) => (
            <ListingCardProptech key={listing.id} listing={listing} index={idx} />
          ))}
        </div>
      </motion.section>

      {/* ─── SECTION 2: CĂN HỘ MINI & CĂN HỘ DỊCH VỤ ───────────────────────── */}
      {apartments.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="mx-auto max-w-7xl px-4 sm:px-6"
        >
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900 mb-2">
                <Building2 className="h-3.5 w-3.5 text-teal-600" />
                <span>Dành cho người đi làm, chuyên gia & gia đình trẻ</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.02em] text-slate-900">
                Căn hộ mini & Căn hộ dịch vụ tiện nghi
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
                Đầy đủ nội thất cao cấp: giường nệm, tủ lạnh, máy giặt riêng, bếp nấu ăn và giờ giấc tự do tại Ninh Kiều & Cái Răng.
              </p>
            </div>
            <Link
              href="/phong-tro?category=APARTMENT_HOUSE"
              className="group flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 transition shrink-0"
            >
              <span>Xem tất cả căn hộ</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {apartments.slice(0, 3).map((listing, idx) => (
              <ListingCardProptech key={listing.id} listing={listing} index={idx + 6} />
            ))}
          </div>
        </motion.section>
      )}

      {/* ─── SECTION 3: MẶT BẰNG KINH DOANH & BĐS MUA BÁN ───────────────────── */}
      {commercialAndSales.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="mx-auto max-w-7xl px-4 sm:px-6"
        >
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-purple-300/60 bg-purple-50 px-3 py-1 text-xs font-bold text-purple-900 mb-2">
                <Store className="h-3.5 w-3.5 text-purple-600" />
                <span>Cơ hội khởi nghiệp F&B & Đầu tư BĐS Cần Thơ</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.02em] text-slate-900">
                Mặt bằng kinh doanh & Nhà nguyên căn chuyển nhượng
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
                Vị trí mặt tiền đắc địa, lưu lượng sinh viên và cư dân đông đúc, pháp lý rõ ràng được đối chiếu trực tiếp.
              </p>
            </div>
            <Link
              href="/phong-tro?category=COMMERCIAL_SPACE"
              className="group flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 transition shrink-0"
            >
              <span>Xem mặt bằng & Nhà bán</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {commercialAndSales.slice(0, 3).map((listing, idx) => (
              <ListingCardProptech key={listing.id} listing={listing} index={idx + 9} />
            ))}
          </div>
        </motion.section>
      )}
    </div>
  );
}
