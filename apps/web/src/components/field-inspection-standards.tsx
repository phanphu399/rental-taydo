'use client';

import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Zap,
  Droplets,
  Waves,
  Flame,
  KeyRound,
  Wifi,
  CheckCircle2,
  PhoneCall,
} from 'lucide-react';

const STANDARDS = [
  {
    icon: Zap,
    title: '1. Công tơ điện riêng & Giá chuẩn',
    desc: 'Chuyên viên kiểm tra đồng hồ điện riêng biệt cho từng phòng, niêm phong rõ ràng, không bị câu chung nguồn và đúng giá thỏa thuận.',
    tag: 'Đo kiểm công tơ',
  },
  {
    icon: Droplets,
    title: '2. Áp lực nước máy sinh hoạt',
    desc: 'Mở thử vòi sen và lavabo ở các phòng lầu 2 - lầu 3 vào giờ cao điểm, kiểm tra hệ thống bồn chứa nước và máy bơm tăng áp của dãy trọ.',
    tag: 'Test nước giờ cao điểm',
  },
  {
    icon: Waves,
    title: '3. Cao độ nền chống ngập triều cường',
    desc: 'Đánh giá độ cao nền nhà và lối vào hẻm, đảm bảo phòng trọ không bị nước tràn vào nhà trong các đợt triều cường Cần Thơ tháng 9-10 âm lịch.',
    tag: 'Đặc thù Cần Thơ',
  },
  {
    icon: Flame,
    title: '4. An toàn PCCC & Lối thoát nạn',
    desc: 'Kiểm tra trang bị bình chữa cháy bột/CO2 còn hạn sử dụng, cửa sổ thông gió và hành lang thoát hiểm không bị vật cản bịt kín.',
    tag: 'An toàn tính mạng',
  },
  {
    icon: KeyRound,
    title: '5. Cửa khóa vân tay & An ninh xe máy',
    desc: 'Kiểm tra cửa cổng khóa vân tay tự động đóng chốt, camera giám sát bãi để xe máy hoạt động 24/7 và giờ giấc ra vào tự do.',
    tag: 'An tâm 100%',
  },
  {
    icon: Wifi,
    title: '6. Tốc độ Wifi & Sóng di động',
    desc: 'Đo kiểm tốc độ mạng cáp quang tối thiểu 30-50 Mbps và độ phủ sóng di động bên trong phòng kín cho sinh viên học tập online.',
    tag: 'Học tập & Làm việc',
  },
];

export function FieldInspectionStandards() {
  return (
    <section id="tieu-chuan-kiem-duyet" className="py-14 sm:py-20 bg-white border-t border-slate-200/80 scroll-mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-12">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-900 mb-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Quy chuẩn thực tế của Tây Đô Rental</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.02em] text-slate-900">
            6 Tiêu chuẩn chúng tôi kiểm tra tận phòng trước khi đăng tin
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto leading-relaxed">
            Khác với các trang đăng tin rao vặt tự do, chuyên viên của Tây Đô Rental trực tiếp đến từng phòng trọ tại Cần Thơ để đo đạc và đối chiếu 6 tiêu chí kỹ thuật này.
          </p>
        </div>

        {/* 6 Grid Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {STANDARDS.map((std, idx) => {
            const Icon = std.icon;
            return (
              <motion.div
                key={std.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                className="group rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm hover:border-emerald-500/50 hover:shadow-md transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-100 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-200">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                    {std.tag}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-slate-900 mb-2">
                  {std.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {std.desc}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Cam kết đền bù thời gian */}
        <div className="mt-12 rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6 sm:p-8 flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-sm mt-0.5">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-emerald-950">
                Cam kết bồi thường nếu thông tin phòng không khớp thực tế
              </h4>
              <p className="mt-1 text-xs text-emerald-800/90 leading-relaxed max-w-2xl">
                Nếu bạn được chuyên viên Tây Đô dẫn đi xem phòng và phát hiện phòng không đúng như hình ảnh, mức giá hoặc tiện nghi đã mô tả trên website, chúng tôi gửi tặng <strong>200.000 đ tiền mặt</strong> để xin lỗi và đền bù thời gian di chuyển của bạn.
              </p>
            </div>
          </div>

          <a
            href="tel:0939123456"
            className="flex items-center gap-2 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white px-5 py-3 text-xs font-bold shrink-0 shadow-sm transition hover:scale-105 active:scale-95"
          >
            <PhoneCall className="h-4 w-4 text-amber-300" />
            <span>Hotline hỗ trợ: 0939 123 456</span>
          </a>
        </div>
      </div>
    </section>
  );
}
