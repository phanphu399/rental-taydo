import Link from 'next/link';
import { IconHome, IconMapPin, IconPhone, IconShieldCheck } from './icons';

export function Footer() {
  return (
    <footer className="border-t border-ink-100 bg-white text-ink-700">
      {/* Top Banner: Lợi ích khi tìm phòng tại Tây Đô Rental */}
      <div className="border-b border-ink-100 bg-brand-50/50 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-brand-100 p-2.5 text-brand-700">
                <IconShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-semibold text-ink-900">100% Khảo sát thực tế</h4>
                <p className="mt-1 text-xs text-ink-500">
                  Chuyên viên đến tận nơi quay video, chụp ảnh thật, kiểm tra tiện ích trước khi duyệt tin.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-brand-100 p-2.5 text-brand-700">
                <IconHome className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-semibold text-ink-900">Không lo tin ảo, giá ảo</h4>
                <p className="mt-1 text-xs text-ink-500">
                  Giá chuẩn từ chủ nhà, tình trạng phòng trống được cập nhật định kỳ mỗi 7-10 ngày.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-brand-100 p-2.5 text-brand-700">
                <IconMapPin className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-semibold text-ink-900">Bảo mật vị trí chủ nhà</h4>
                <p className="mt-1 text-xs text-ink-500">
                  Bán kính hiển thị 150m tránh làm phiền chủ nhà. Chuyên viên dẫn xem phòng miễn phí.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-brand-100 p-2.5 text-brand-700">
                <IconPhone className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-semibold text-ink-900">Hỗ trợ sinh viên 24/7</h4>
                <p className="mt-1 text-xs text-ink-500">
                  Tư vấn nhiệt tình, tìm phòng ghép, giải đáp thủ tục tạm trú và hợp đồng thuê an toàn.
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
              <div className="flex h-9 w-9 items-center justify-center rounded-card bg-brand-600 font-bold text-white">
                TD
              </div>
              <span className="text-xl font-bold tracking-tight text-ink-900">
                TayDo<span className="text-brand-600">Rental</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-500">
              Hệ thống tìm kiếm phòng trọ, căn hộ mini và bất động sản thực tế số 1 tại Thành phố Cần Thơ.
              Đồng hành cùng hàng ngàn sinh viên và người đi làm an cư lạc nghiệp tại xứ Tây Đô.
            </p>
            <div className="mt-4 flex flex-col gap-1.5 text-xs text-ink-700">
              <p>
                <strong>Văn phòng:</strong> Đường 3 Tháng 2, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ
              </p>
              <p>
                <strong>Hotline tư vấn:</strong> 0939 123 456 (Zalo hỗ trợ sinh viên)
              </p>
              <p>
                <strong>Email:</strong> hotro@taydorental.vn
              </p>
            </div>
          </div>

          {/* Phòng trọ theo trường ĐH */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-ink-900">
              Gần trường ĐH
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/dia-diem/dai-hoc-can-tho-khu-2"
                  className="transition hover:text-brand-600"
                >
                  Đại học Cần Thơ (Khu 2)
                </Link>
              </li>
              <li>
                <Link
                  href="/dia-diem/dai-hoc-y-duoc-can-tho"
                  className="transition hover:text-brand-600"
                >
                  Đại học Y Dược Cần Thơ
                </Link>
              </li>
              <li>
                <Link
                  href="/dia-diem/dai-hoc-nam-can-tho"
                  className="transition hover:text-brand-600"
                >
                  Đại học Nam Cần Thơ
                </Link>
              </li>
              <li>
                <Link
                  href="/dia-diem/dai-hoc-ky-thuat-cong-nghe-can-tho"
                  className="transition hover:text-brand-600"
                >
                  ĐH Kỹ thuật - Công nghệ
                </Link>
              </li>
              <li>
                <Link
                  href="/dia-diem/dai-hoc-fpt-can-tho"
                  className="transition hover:text-brand-600"
                >
                  Đại học FPT Cần Thơ
                </Link>
              </li>
            </ul>
          </div>

          {/* Phòng trọ theo khu vực */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-ink-900">
              Khu vực Cần Thơ
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/phong-tro?district=ninh-kieu" className="transition hover:text-brand-600">
                  Phòng trọ Ninh Kiều
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?district=cai-rang" className="transition hover:text-brand-600">
                  Phòng trọ Cái Răng
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?district=binh-thuy" className="transition hover:text-brand-600">
                  Phòng trọ Bình Thủy
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?district=o-mon" className="transition hover:text-brand-600">
                  Khu vực Ô Môn
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?district=phong-dien" className="transition hover:text-brand-600">
                  Khu vực Phong Điền
                </Link>
              </li>
            </ul>
          </div>

          {/* Chính sách & Ký gửi */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-ink-900">
              Dành cho bạn
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/ky-gui" className="font-semibold text-brand-700 hover:underline">
                  Chủ nhà ký gửi nhà trọ
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?category=APARTMENT_HOUSE" className="transition hover:text-brand-600">
                  Căn hộ dịch vụ full đồ
                </Link>
              </li>
              <li>
                <Link href="/phong-tro?category=COMMERCIAL_SPACE" className="transition hover:text-brand-600">
                  Mặt bằng kinh doanh F&B
                </Link>
              </li>
              <li>
                <span className="text-xs text-ink-500">
                  Quy định kiểm toán chuỗi băm SHA-256 bảo vệ dữ liệu khách hàng.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright bottom */}
        <div className="mt-10 border-t border-ink-100 pt-6 text-center text-xs text-ink-500">
          <p>© 2026 TayDo Rental (Thành phố Cần Thơ). Bản quyền thuộc về Hệ thống Tây Đô Rental.</p>
          <p className="mt-1">
            Tuân thủ hiến pháp bảo mật: Thông tin tọa độ thật và số điện thoại chủ nhà được bảo vệ nhiều lớp.
          </p>
        </div>
      </div>
    </footer>
  );
}
