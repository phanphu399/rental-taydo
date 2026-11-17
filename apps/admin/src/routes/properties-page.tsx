import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { getProperties, type PropertyDto } from '../lib/api';
import { IconPlus, IconSearch } from '../components/ui/icons';

const CATEGORY_NAMES: Record<string, string> = {
  BOARDING_ROOM: 'Phòng trọ / KTX',
  APARTMENT_HOUSE: 'Căn hộ / Nhà nguyên căn',
  COMMERCIAL_SPACE: 'Mặt bằng kinh doanh',
  SALE_TRANSFER: 'Mua bán / Sang nhượng BĐS',
};

export function PropertiesPage() {
  const [properties, setProperties] = useState<PropertyDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getProperties({ page, pageSize: 20, search: search.trim() || undefined });
      setProperties(res.data);
      setTotal(res.meta.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tải danh sách tài sản');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchProperties();
  }, [page]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    void fetchProperties();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quản lý Tài sản & Bất động sản</h1>
          <p className="text-xs text-slate-500 mt-1">
            Danh mục tài sản thực địa đã khảo sát tại Cần Thơ (Tổng số: {total} tài sản)
          </p>
        </div>
        <Link
          to="/field-collection"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-800 transition"
        >
          <IconPlus />
          Khảo sát thêm tài sản mới
        </Link>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearch} className="relative w-full sm:w-80">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <IconSearch />
          </span>
          <input
            type="text"
            placeholder="Tìm theo tên nhà trọ, địa chỉ…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); }}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs outline-none focus:border-emerald-600 focus:bg-white"
          />
        </form>
        <div className="text-xs text-slate-500">
          Hiển thị trang {page} • {properties.length} bản ghi
        </div>
      </div>

      {/* Table List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Đang tải danh mục tài sản…</div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-rose-600">{error}</div>
        ) : properties.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-slate-800">Chưa có tài sản nào</p>
            <p className="text-xs text-slate-500 mt-1">Bấm nút Khảo sát thêm tài sản mới để tạo.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Mã / Tên tài sản</th>
                  <th className="px-4 py-3 font-semibold">Loại hình</th>
                  <th className="px-4 py-3 font-semibold">Địa chỉ công khai (Lệch tâm 150m)</th>
                  <th className="px-4 py-3 font-semibold">Quy mô</th>
                  <th className="px-4 py-3 font-semibold">Ngày khảo sát</th>
                  <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {properties.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="font-mono text-[10px] text-slate-400">{p.code}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {CATEGORY_NAMES[p.propertyCategory] ?? p.propertyCategory}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate text-slate-600">
                      {p.publicAddress}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {p.totalUnits} phòng/căn
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {new Date(p.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/field-collection?propertyId=${p.id}`}
                        className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Thêm phòng
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
