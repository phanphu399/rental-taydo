'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, ChevronDown } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: 'Tôi là người thuê phòng, có phải trả bất kỳ khoản phí nào cho Tây Đô Rental không?',
    answer:
      'Hoàn toàn KHÔNG! 100% dịch vụ từ tìm kiếm, xem video, tư vấn chi tiết đến chuyên viên dẫn xem phòng trực tiếp đều MIỄN PHÍ dành cho người thuê và sinh viên. Bạn không phải trả bất kỳ khoản tiền môi giới nào.',
  },
  {
    question: 'Vòng tròn "Bán kính an toàn 150m" trên bản đồ có ý nghĩa gì?',
    answer:
      'Đây là cơ chế bảo mật vị trí nhằm bảo đảm an ninh cho các bạn sinh viên đang ở trọ và tránh việc cò mồi quấy rối chủ nhà. Hệ thống hiển thị bán kính 150m để bạn hình dung rõ cự ly đi lại và tiện ích xung quanh. Khi bạn đặt lịch xem phòng, chuyên viên Tây Đô Rental sẽ đón bạn tại đầu hẻm hoặc cổng trường và dẫn vào xem phòng trực tiếp.',
  },
  {
    question: 'Mùa triều cường tháng 9-10 âm lịch tại Cần Thơ có ảnh hưởng việc thuê phòng không?',
    answer:
      'Một số tuyến đường trũng tại Ninh Kiều có thể ngập nhẹ trong các ngày rằm triều cường. Chuyên viên Tây Đô khi khảo sát luôn đo đạc độ cao nền trọ so với mặt đường và ghi chú cụ thể. Bạn có thể ưu tiên các khu vực nền cao ráo như Bờ Hồ Bún Xáng, KDC Thới Nhựt (An Khánh) hoặc KDC Nam Long (Cái Răng).',
  },
  {
    question: 'Tôi là tân sinh viên chưa rành đường sá Cần Thơ, nên chọn thuê khu vực nào?',
    answer:
      'Nếu bạn theo học tại Đại học Cần Thơ (Khu 2), bạn nên chọn phòng tại khu vực Bờ hồ Bún Xáng (Hẻm 51), Đường 3/2 hoặc Xuân Khánh để có thể đi bộ hoặc đạp xe tới trường. Nếu theo học tại ĐH Y Dược Cần Thơ hoặc ĐH FPT, khu vực Phường An Khánh và đường Nguyễn Văn Cừ là lựa chọn tiện lợi nhất.',
  },
  {
    question: 'Nếu đến xem phòng trực tiếp mà không ưng ý thì có sao không?',
    answer:
      'Hoàn toàn không sao cả! Chuyên viên Tây Đô đồng hành với vai trò tư vấn viên khách quan. Nếu căn phòng chưa đúng kỳ vọng, chuyên viên sẽ lắng nghe góp ý và sẵn sàng giới thiệu 2-3 căn phòng khác cùng khu vực và mức giá để bạn lựa chọn cho đến khi tìm được nơi ở thực sự ưng ý.',
  },
  {
    question: 'Làm thế nào để đặt lịch hẹn xem phòng?',
    answer:
      'Rất đơn giản! Trên mỗi tin đăng, bạn chỉ cần bấm nút "Đặt lịch xem phòng", điền họ tên, số điện thoại và thời gian rảnh. Hệ thống sẽ ghi nhận và chuyên viên Tây Đô sẽ gọi điện xác nhận lịch hẹn trong vòng 5-15 phút.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section className="py-14 sm:py-20 bg-slate-50/70 border-t border-slate-200/80">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900 mb-2">
            <HelpCircle className="h-3.5 w-3.5 text-emerald-600" />
            <span>Giải đáp thắc mắc</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900">
            Hỏi đáp thường gặp khi tìm phòng tại Cần Thơ
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
            Những thông tin cần biết để bạn thuê được căn phòng trọ ưng ý, an toàn và đúng ngân sách.
          </p>
        </div>

        {/* Accordion list */}
        <div className="space-y-3.5">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all hover:border-emerald-500/40"
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="flex w-full items-center justify-between p-5 text-left transition-colors"
                >
                  <span className="font-display text-sm sm:text-base font-bold text-slate-900 pr-4">
                    {faq.question}
                  </span>
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-transform duration-200 ${
                      isOpen ? 'rotate-180 bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                    >
                      <div className="border-t border-slate-100 px-5 pb-5 pt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* Still have questions? */}
        <div className="mt-10 text-center">
          <p className="text-xs text-slate-500">
            Bạn vẫn còn thắc mắc cần giải đáp thêm?{' '}
            <a href="tel:0939123456" className="font-bold text-emerald-700 hover:underline">
              Gọi hotline tư vấn miễn phí 0939 123 456
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
