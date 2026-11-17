import { describe, expect, it } from 'vitest';

import {
  defaultCommissionRule,
  isValidCommissionRule,
  resolveCommission,
} from '../src/commission.js';

describe('defaultCommissionRule (D-04)', () => {
  it('phòng trọ: 50% tháng đầu, sàn 500.000 VND', () => {
    expect(defaultCommissionRule('BOARDING_ROOM')).toEqual({
      type: 'PERCENT_FIRST_MONTH',
      value: 50,
      minAmount: 500_000,
    });
  });

  it('nhà nguyên căn: 100% khi hợp đồng từ 12 tháng', () => {
    expect(defaultCommissionRule('APARTMENT_HOUSE', 12).value).toBe(100);
    expect(defaultCommissionRule('APARTMENT_HOUSE', 18).value).toBe(100);
  });

  it('nhà nguyên căn: 50% khi hợp đồng 6-11 tháng', () => {
    expect(defaultCommissionRule('APARTMENT_HOUSE', 6).value).toBe(50);
    expect(defaultCommissionRule('APARTMENT_HOUSE', 11).value).toBe(50);
  });

  it('mặt bằng: 100% tháng đầu', () => {
    expect(defaultCommissionRule('COMMERCIAL_SPACE').value).toBe(100);
  });

  it('sang nhượng: 2% tổng giá trị', () => {
    expect(defaultCommissionRule('SALE_TRANSFER')).toEqual({
      type: 'PERCENT_TOTAL',
      value: 2,
      minAmount: null,
    });
  });
});

describe('resolveCommission', () => {
  it('áp dụng sàn 500.000 cho phòng trọ giá thấp', () => {
    const result = resolveCommission({ category: 'BOARDING_ROOM', rentPrice: 800_000 });
    expect(result.amount).toBe(500_000);
    expect(result.source).toBe('DEFAULT');
  });

  it('tính 50% và làm tròn 1.000 VND', () => {
    const result = resolveCommission({ category: 'BOARDING_ROOM', rentPrice: 2_500_000 });
    expect(result.amount).toBe(1_250_000);
  });

  it('nhà nguyên căn 12 tháng: 100% tháng đầu', () => {
    const result = resolveCommission({
      category: 'APARTMENT_HOUSE',
      rentPrice: 7_000_000,
      minLeaseMonths: 12,
    });
    expect(result.amount).toBe(7_000_000);
  });

  it('nhà nguyên căn 6 tháng: 50% tháng đầu', () => {
    const result = resolveCommission({
      category: 'APARTMENT_HOUSE',
      rentPrice: 7_000_000,
      minLeaseMonths: 6,
    });
    expect(result.amount).toBe(3_500_000);
  });

  it('sang nhượng: 2% tổng giá trị', () => {
    const result = resolveCommission({
      category: 'SALE_TRANSFER',
      dealValue: 2_450_000_000,
    });
    expect(result.amount).toBe(49_000_000);
  });

  it('override FIXED_AMOUNT thắng mặc định', () => {
    const result = resolveCommission({
      category: 'SALE_TRANSFER',
      dealValue: 2_450_000_000,
      rule: { type: 'FIXED_AMOUNT', value: 30_000_000 },
    });
    expect(result.amount).toBe(30_000_000);
    expect(result.source).toBe('OVERRIDE');
  });

  it('thiếu cơ sở tính thì trả null, không bịa số', () => {
    const result = resolveCommission({ category: 'APARTMENT_HOUSE', rentPrice: null });
    expect(result.amount).toBeNull();
  });

  it('giá 0 không tạo hoa hồng', () => {
    const result = resolveCommission({ category: 'COMMERCIAL_SPACE', rentPrice: 0 });
    expect(result.amount).toBeNull();
  });
});

describe('isValidCommissionRule', () => {
  it('chấp nhận phần trăm 0-100', () => {
    expect(isValidCommissionRule({ type: 'PERCENT_TOTAL', value: 2 })).toBe(true);
    expect(isValidCommissionRule({ type: 'PERCENT_FIRST_MONTH', value: 100 })).toBe(true);
  });

  it('từ chối phần trăm ngoài 0-100', () => {
    expect(isValidCommissionRule({ type: 'PERCENT_TOTAL', value: 101 })).toBe(false);
    expect(isValidCommissionRule({ type: 'PERCENT_TOTAL', value: -1 })).toBe(false);
  });

  it('từ chối FIXED_AMOUNT vượt 5 tỷ', () => {
    expect(isValidCommissionRule({ type: 'FIXED_AMOUNT', value: 5_000_000_001 })).toBe(false);
  });
});
