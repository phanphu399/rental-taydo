import { useEffect, useState } from 'react';

import {
  type CommissionType,
  type CreatePartnerInput,
  type PartnerDto,
  type PartnerType,
  createPartner,
  getPartners,
  getProvinces,
  type ProvinceDto,
} from '../lib/api';

const PARTNER_TYPE_LABELS: Record<PartnerType, string> = {
  OWNER: 'Chủ nhà',
  BROKER: 'Môi giới',
  BOTH: 'Chủ nhà & Môi giới',
};

const COMMISSION_TYPE_LABELS: Record<CommissionType, string> = {
  PERCENT_FIRST_MONTH: '% Tiền thuê tháng đầu',
  PERCENT_TOTAL: '% Tổng giá trị giao dịch',
  FIXED_AMOUNT: 'Số tiền cố định (VND)',
};

export function PartnersPage() {
  const [partners, setPartners] = useState<PartnerDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<PartnerType | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [provinces, setProvinces] = useState<ProvinceDto[]>([]);

  // Form state
  const [type, setType] = useState<PartnerType>('OWNER');
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [idCardNumber, setIdCardNumber] = useState('');
  const [provinceId, setProvinceId] = useState('');
  const [commissionType, setCommissionType] = useState<CommissionType>('PERCENT_FIRST_MONTH');
  const [commissionValue, setCommissionValue] = useState<number>(50);
  const [source, setSource] = useState('FIELD_VISIT');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getPartners({
        type: filterType === 'ALL' ? undefined : filterType,
        search: searchTerm.trim() || undefined,
        pageSize: 50,
      });
      setPartners(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách đối tác');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    void getProvinces()
      .then((provs) => {
        setProvinces(provs);
        if (provs.length > 0 && !provinceId) {
          setProvinceId(provs[0]?.id ?? '');
        }
      })
      .catch(() => {});
  }, [filterType]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadData();
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!fullName.trim() || !displayName.trim() || !phone.trim() || !provinceId) {
      setFormError('Vui lòng điền đầy đủ thông tin bắt buộc (*)');
      return;
    }

    try {
      setSubmitting(true);
      const payload: CreatePartnerInput = {
        type,
        fullName: fullName.trim(),
        displayName: displayName.trim(),
        phone: phone.trim(),
        provinceId,
        source,
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(idCardNumber.trim() ? { idCardNumber: idCardNumber.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        commission: {
          type: commissionType,
          value: commissionValue,
        },
      };

      await createPartner(payload);
      setShowModal(false);
      // Reset form
      setFullName('');
      setDisplayName('');
      setPhone('');
      setEmail('');
      setIdCardNumber('');
      setNotes('');
      void loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Lỗi khi tạo đối tác');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-ink-900">Quản lý Đối tác nguồn cung</h1>
          <p className="text-sm text-ink-600">
            Danh bạ Chủ nhà và Môi giới liên kết. Số điện thoại được bảo vệ theo chuẩn phân quyền.
          </p>
        </div>
        <button
          onClick={() => { setShowModal(true); }}
          className="inline-flex items-center justify-center rounded-card bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-700"
        >
          + Thêm đối tác
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-card border border-ink-100 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'OWNER', 'BROKER', 'BOTH'] as const).map((t) => (
            <button
              key={t}
              onClick={() => { setFilterType(t); }}
              className={`rounded-card px-3 py-1.5 text-xs font-medium ${
                filterType === t
                  ? 'bg-brand-600 text-white'
                  : 'bg-ink-50 text-ink-700 hover:bg-ink-100'
              }`}
            >
              {t === 'ALL' ? 'Tất cả' : PARTNER_TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); }}
            placeholder="Tìm theo mã, tên..."
            className="w-56 rounded-card border border-ink-200 px-3 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-card border border-ink-200 bg-ink-50 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-ink-100"
          >
            Tìm
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-card bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Partner List */}
      <div className="overflow-hidden rounded-card border border-ink-100 bg-white shadow-card">
        {loading ? (
          <div className="py-12 text-center text-sm text-ink-500">Đang tải danh sách đối tác…</div>
        ) : partners.length === 0 ? (
          <div className="py-12 text-center text-sm text-ink-500">
            Chưa có đối tác nào phù hợp với bộ lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-ink-100 text-left text-sm">
              <thead className="bg-ink-50 text-xs font-semibold text-ink-700">
                <tr>
                  <th className="px-4 py-3">Mã đối tác</th>
                  <th className="px-4 py-3">Tên đối tác</th>
                  <th className="px-4 py-3">Phân loại</th>
                  <th className="px-4 py-3">Số điện thoại</th>
                  <th className="px-4 py-3">Hoa hồng mặc định</th>
                  <th className="px-4 py-3 text-center">Tài sản</th>
                  <th className="px-4 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {partners.map((p) => (
                  <tr key={p.id} className="hover:bg-ink-50/50">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-brand-700">
                      {p.code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink-900">{p.displayName}</div>
                      <div className="text-xs text-ink-500">{p.fullName}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-block rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-800">
                        {PARTNER_TYPE_LABELS[p.type]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink-800">
                      {p.phoneMasked}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-600">
                      {p.commission ? (
                        <span>
                          {p.commission.value}
                          {p.commission.type === 'FIXED_AMOUNT' ? ' ₫' : '%'} ({COMMISSION_TYPE_LABELS[p.commission.type]})
                        </span>
                      ) : (
                        <span className="text-ink-400">Chưa đặt</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-center text-xs font-medium text-ink-700">
                      {p.activePropertyCount}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Thêm đối tác */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-card bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-ink-900">Thêm đối tác mới</h2>
            <p className="mt-1 text-xs text-ink-500">
              Nhập thông tin chủ nhà hoặc môi giới. Số điện thoại sẽ được mã hóa và băm tự động.
            </p>

            {formError && (
              <div className="mt-3 rounded-card bg-red-50 p-3 text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreatePartner} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-ink-700">Phân loại *</label>
                <div className="mt-1 flex gap-2">
                  {(['OWNER', 'BROKER', 'BOTH'] as const).map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => { setType(t); }}
                      className={`flex-1 rounded-card py-1.5 text-xs font-medium ${
                        type === t
                          ? 'bg-brand-600 text-white'
                          : 'border border-ink-200 bg-white text-ink-700'
                      }`}
                    >
                      {PARTNER_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-700">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (!displayName) setDisplayName(e.target.value);
                    }}
                    placeholder="Nguyễn Văn A"
                    className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-700">Tên gọi / Hiển thị *</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => { setDisplayName(e.target.value); }}
                    placeholder="Anh A (Chủ nhà)"
                    className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-700">Số điện thoại *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => { setPhone(e.target.value); }}
                    placeholder="0912345678"
                    className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-700">Số CCCD (tùy chọn)</label>
                  <input
                    type="text"
                    value={idCardNumber}
                    onChange={(e) => { setIdCardNumber(e.target.value); }}
                    placeholder="12 chữ số"
                    className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-700">Tỉnh/Thành phố *</label>
                <select
                  value={provinceId}
                  onChange={(e) => { setProvinceId(e.target.value); }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                >
                  {provinces.map((prov) => (
                    <option key={prov.id} value={prov.id}>
                      {prov.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-700">Loại hoa hồng mặc định</label>
                  <select
                    value={commissionType}
                    onChange={(e) => { setCommissionType(e.target.value as CommissionType); }}
                    className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                  >
                    <option value="PERCENT_FIRST_MONTH">% Tháng đầu</option>
                    <option value="PERCENT_TOTAL">% Tổng giá trị</option>
                    <option value="FIXED_AMOUNT">Số tiền cố định (VND)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-700">Mức hoa hồng</label>
                  <input
                    type="number"
                    min="0"
                    value={commissionValue}
                    onChange={(e) => { setCommissionValue(Number(e.target.value)); }}
                    className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-700">Nguồn tiếp cận</label>
                <select
                  value={source}
                  onChange={(e) => { setSource(e.target.value); }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                >
                  <option value="FIELD_VISIT">Khảo sát thực địa (Field Visit)</option>
                  <option value="REFERRAL">Giới thiệu (Referral)</option>
                  <option value="ZALO">Zalo</option>
                  <option value="FACEBOOK">Facebook</option>
                  <option value="WEBSITE">Website</option>
                  <option value="WALK_IN">Trực tiếp</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-700">Ghi chú nội bộ</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => { setNotes(e.target.value); }}
                  placeholder="Ghi chú về thói quen, thời gian liên hệ thích hợp..."
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                />
              </div>

              <div className="mt-4 flex justify-end gap-2 border-t border-ink-100 pt-3">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); }}
                  className="rounded-card border border-ink-200 px-4 py-2 text-xs font-medium text-ink-700 hover:bg-ink-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-card bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu…' : 'Lưu đối tác'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
