import type { CommissionType, PropertyCategory } from './enums.js';

/** Một quy tắc hoa hồng đã được lưu ở partner, property hoặc listing. */
export interface CommissionRule {
  type: CommissionType;
  value: number;
  minAmount?: number | null;
}

export interface CommissionContext {
  category: PropertyCategory;
  /** Tiền thuê tháng đầu (VND), dùng cho PERCENT_FIRST_MONTH. */
  rentPrice?: number | null;
  /** Tổng giá trị giao dịch (VND), dùng cho PERCENT_TOTAL. */
  dealValue?: number | null;
  /** Số tháng hợp đồng tối thiểu, dùng để chọn 100% hay 50% với nhà nguyên căn. */
  minLeaseMonths?: number | null;
  /** Quy tắc override đã phân giải từ listing → property → partner. */
  rule?: CommissionRule | null;
}

export interface ResolvedCommission {
  type: CommissionType;
  value: number;
  minAmount: number | null;
  baseAmount: number | null;
  /** Số tiền hoa hồng VND; null khi thiếu cơ sở tính. */
  amount: number | null;
  /** Nguồn của quy tắc đã dùng. */
  source: 'OVERRIDE' | 'DEFAULT';
}

/** Mức mặc định theo dòng sản phẩm — Quyết định D-04 / ADR-009. */
export function defaultCommissionRule(
  category: PropertyCategory,
  minLeaseMonths?: number | null,
): CommissionRule {
  switch (category) {
    case 'BOARDING_ROOM':
      return { type: 'PERCENT_FIRST_MONTH', value: 50, minAmount: 500_000 };
    case 'APARTMENT_HOUSE':
      return {
        type: 'PERCENT_FIRST_MONTH',
        value: (minLeaseMonths ?? 12) >= 12 ? 100 : 50,
        minAmount: null,
      };
    case 'COMMERCIAL_SPACE':
      return { type: 'PERCENT_FIRST_MONTH', value: 100, minAmount: null };
    case 'SALE_TRANSFER':
      return { type: 'PERCENT_TOTAL', value: 2, minAmount: null };
  }
}

/** Làm tròn hiển thị tới 1.000 VND, không làm tròn dữ liệu lưu khác. */
export function roundToThousand(value: number): number {
  return Math.round(value / 1_000) * 1_000;
}

/**
 * Phân giải và tính hoa hồng.
 * Thứ tự override (listing → property → partner) do tầng service thực hiện;
 * hàm này chỉ nhận quy tắc cuối cùng đã chọn.
 */
export function resolveCommission(context: CommissionContext): ResolvedCommission {
  const rule =
    context.rule ?? defaultCommissionRule(context.category, context.minLeaseMonths ?? null);
  const source: ResolvedCommission['source'] = context.rule ? 'OVERRIDE' : 'DEFAULT';
  const minAmount = rule.minAmount ?? null;

  if (rule.type === 'FIXED_AMOUNT') {
    return {
      type: rule.type,
      value: rule.value,
      minAmount,
      baseAmount: null,
      amount: roundToThousand(rule.value),
      source,
    };
  }

  const base =
    rule.type === 'PERCENT_FIRST_MONTH' ? (context.rentPrice ?? null) : (context.dealValue ?? null);

  if (base === null || base <= 0) {
    return {
      type: rule.type,
      value: rule.value,
      minAmount,
      baseAmount: base,
      amount: null,
      source,
    };
  }

  const raw = roundToThousand((base * rule.value) / 100);
  const amount = minAmount !== null ? Math.max(raw, minAmount) : raw;

  return {
    type: rule.type,
    value: rule.value,
    minAmount,
    baseAmount: base,
    amount,
    source,
  };
}

/** Kiểm tra tính hợp lệ của một quy tắc trước khi ghi DB. */
export function isValidCommissionRule(rule: CommissionRule): boolean {
  if (!Number.isFinite(rule.value) || rule.value < 0) return false;
  if (rule.type === 'FIXED_AMOUNT') return rule.value <= 5_000_000_000;
  return rule.value <= 100;
}
