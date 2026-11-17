import Link from 'next/link';
import { IconHome, IconMapPin, IconPhone, IconShieldCheck } from './icons';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      {/* 4 Trụ Cột Cam Kết Của Tây Đô Rental */}
      <div className="border-b border-slate-100 bg-slate-50/70 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800 shrink-0">
                <IconShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">100% Khảo sát thực tế</h4>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Chuyên viên bản địa đến tận nơi kiểm tra phòng, quay video, xác minh áp lực nước và PCCC trước khi đăng.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800 shrink-0">
                <IconHome className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Cam kết giá chuẩn chủ nhà</h4>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Giá niêm yết minh bạch, tiền cọc rõ ràng. Cập nhật phòng trống thực tế định kỳ, không để tin ảo.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800 shrink-0">
                <IconMapPin className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Bán kính an toàn 150m</h4>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Bảo vệ số nhà và số điện thoại chủ trọ. Chuyên viên đón và hướng dẫn sinh viên xem phòng hoàn toàn miễn phí.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800 shrink-0">
                <IconPhone className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Đồng hành cùng sinh viên</h4>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Hỗ trợ tìm phòng trọ gần trường ĐH Cần Thơ, ĐH Y Dược, ĐH FPT... Hướng dẫn thủ tục đăng ký tạm trú an tâm.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand Info */}
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 font-bold text-white shadow-sm">
                TĐ
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900">
                TayDo<span className="text-emerald-700">Rental</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-500">
              Nền tảng tìm kiếm phòng trọ, căn hộ mini và nhà đất cho thuê thực tế tại Thành phố Cần Thơ.
              Đồng hành cùng hàng chục ngàn sinh viên Đại học Cần Thơ, Y Dược, FPT và người đi làm an cư tại Tây Đô.
            </p>
            <div className="mt-4 flex flex-col gap-1.5 text-xs text-slate-600">
              <p>
                <strong>Văn phòng Tây Đô:</strong> Đường 3 Tháng 2, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ
              </p>
              <p>
                <strong>Hotline & Zalo:</strong> 0939 123 456 (Hỗ trợ 8:00 - 21:00 hàng ngày)
              </p>
              <p>
                <strong>Email:</strong> hotro@taydorental.vn
              </p>
            </div>
          </div>

          {/* Gần trường ĐH */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Gần trường Đại Học
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/dia-diem/dai-hoc-can-tho-khu-2" className="transition hover:text-emerald-700">
                  Đại học Cần Thơ (Khu II)
                </Link>
              </li>
              <li>
                <Link href="/dia-diem/dai-hoc-y-duoc-can-tho" className="transition hover:text-emerald-700">
                  Đại học Y Dược Cần Thơ
                </Link>
              </li>
              <li>
                <Link href="/dia-diem/dai-hoc-fpt-can-tho" className="transition hover:text-emerald-700">
                  Đại học FPT Cần Thơ
                </Link>
              </li>
              <li>
                <Link href="/dia-diem/dai-hoc-nam-can-tho" className="transition hover:text-emerald-700">
                  Đại học Nam Cần Thơ
                </Link>
              </li>
              <li>
                <Link href="/dia-diem/dai-hoc-ky-thuat-cong-nghe-can-tho" className="transition hover:text-emerald-700">
                  ĐH Kỹ thuật - Công nghệ
                </Link>
              </li>
            </ul>
          </div>

          {/* Theo Quận Huyện */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Khu vực Cần Thơ
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/phong-tro?district=ninh-kieu" className="transition hover:text-emerald-700">
                  Phòng trọ Quận Ninh Kiều
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?district=cai-rang" className="transition hover:text-emerald-700">
                  Phòng trọ Quận Cái Răng
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?district=binh-thuy" className="transition hover:text-emerald-700">
                  Phòng trọ Quận Bình Thủy
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?category=APARTMENT_HOUSE" className="transition hover:text-emerald-700">
                  Căn hộ mini KDC 91B & Hưng Phú
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?category=COMMERCIAL_SPACE" className="transition hover:text-emerald-700">
                  Mặt bằng kinh doanh F&B
                </Link>
              </li>
            </ul>
          </div>

          {/* Dành cho Chủ Nhà & Tra Cứu */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Dịch vụ & Tiện ích
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/ky-gui" className="font-bold text-emerald-800 hover:underline">
                  + Chủ nhà đăng tin ký gửi (Miễn phí)
                </Link>
              </li>
              <li>
                <Link href="/tra-cuu" className="transition hover:text-emerald-700">
                  Tra cứu tiến độ lịch hẹn xem phòng
                </Link>
              </li>
              <li>
                <Link href="/phong-tro" className="transition hover:text-emerald-700">
                  Tất cả phòng trọ đang trống
                </Link>
              </li>
              <li className="pt-2">
                <span className="inline-block rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-[11px] text-emerald-900 leading-snug">
                  🛡️ <strong>Bảo mật thông tin:</strong> Tọa độ thật và số điện thoại chủ nhà được bảo vệ đa lớp, chỉ cấp khi có lịch hẹn thực tế.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright Bottom */}
        <div className="mt-10 border-t border-slate-100 pt-6 text-center text-[11px] text-slate-400">
          <p>© 2026 TayDo Rental. Bản quyền thuộc về Hệ thống Bất động sản Tây Đô Cần Thơ.</p>
          <p className="mt-1">
            Cam kết 100% hình ảnh thực tế • Bán kính an toàn 150m • Dẫn xem phòng miễn phí.
          </p>
        </div>
      </div>
    </footer>
  );
}
