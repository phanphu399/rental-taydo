'use client';

import { useState } from 'react';
import { formatArea, formatPrice } from '../lib/api';
import { IconCheck, IconHome } from './icons';

interface UnitItem {
  id: string;
  code: string;
  name: string;
  areaM2: number;
  standardRentPrice: number | null;
  availableRoomCount: number;
  furnishedLevel: string;
  amenities: Record<string, boolean>;
}

interface UnitTableProps {
  units: UnitItem[];
  onSelectUnit?: (unit: UnitItem) => void;
}

export function UnitTable({ units, onSelectUnit }: UnitTableProps) {
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);

  if (!units || units.length === 0) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-xs">
      <div className="border-b border-ink-100 bg-brand-50/50 px-5 py-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconHome className="h-5 w-5 text-brand-700" />
            <h3 className="text-base font-bold text-ink-900">
              Các hạng phòng còn trống trong khu trọ
            </h3>
          </div>
          <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
            {units.length} hạng phòng
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 bg-ink-50/60 text-xs font-semibold text-ink-500 uppercase">
            <tr>
              <th className="px-5 py-3">Hạng phòng</th>
              <th className="px-4 py-3">Diện tích</th>
              <th className="px-4 py-3">Nội thất</th>
              <th className="px-4 py-3">Giá thuê</th>
              <th className="px-4 py-3">Tình trạng</th>
              <th className="px-5 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 text-ink-700">
            {units.map((unit) => {
              const isSelected = selectedUnitId === unit.id;
              const hasRoom = unit.availableRoomCount > 0;

              return (
                <tr
                  key={unit.id}
                  className={`transition ${isSelected ? 'bg-brand-50/60' : 'hover:bg-ink-50/50'}`}
                >
                  <td className="px-5 py-3.5 font-medium text-ink-900">
                    <div>{unit.name}</div>
                    <div className="text-xs text-ink-400">Mã: {unit.code}</div>
                  </td>
                  <td className="px-4 py-3.5 font-medium">{formatArea(unit.areaM2)}</td>
                  <td className="px-4 py-3.5">
                    <span className="inline-block rounded-md bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-700">
                      {unit.furnishedLevel === 'FULL'
                        ? 'Full nội thất'
                        : unit.furnishedLevel === 'BASIC'
                          ? 'Cơ bản'
                          : 'Trống'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-bold text-accent-600">
                    {formatPrice(unit.standardRentPrice)}
                  </td>
                  <td className="px-4 py-3.5">
                    {hasRoom ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <IconCheck className="h-3 w-3" />
                        Còn {unit.availableRoomCount} phòng
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-600">
                        Hết phòng
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      disabled={!hasRoom}
                      onClick={() => {
                        setSelectedUnitId(unit.id);
                        if (onSelectUnit) onSelectUnit(unit);
                      }}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        !hasRoom
                          ? 'cursor-not-allowed bg-ink-100 text-ink-400'
                          : isSelected
                            ? 'bg-brand-700 text-white'
                            : 'border border-brand-300 bg-white text-brand-700 hover:bg-brand-50'
                      }`}
                    >
                      {isSelected ? 'Đã chọn ✓' : 'Chọn xem phòng'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
