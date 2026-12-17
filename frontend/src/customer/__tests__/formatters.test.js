import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatDateTime,
  formatRelativeTime,
} from '../shared/utils/formatters';
import { checkDepositEligibility } from '../features/booking/components/checkoutHelpers';

describe('Customer shared formatters (v2.0)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('formats Vietnamese currency with dot separator and space before đ', () => {
    expect(formatCurrency(1500000)).toBe('1.500.000 đ');
    expect(formatCurrency(0)).toBe('0 đ');
    expect(formatCurrency('2490000')).toBe('2.490.000 đ');
    expect(formatCurrency(null)).toBe('0 đ');
    expect(formatCurrency(undefined, { fallback: 'Liên hệ' })).toBe('Liên hệ');
    expect(formatCurrency('not-a-number', { fallback: '—' })).toBe('—');
  });

  it('formats date, time, and datetime in Asia/Ho_Chi_Minh timezone', () => {
    // 2026-05-15T01:30:00Z -> 08:30, 15/05/2026 in GMT+7
    const iso = '2026-05-15T01:30:00.000Z';
    expect(formatDate(iso)).toBe('15/05/2026');
    expect(formatTime(iso)).toBe('08:30');
    expect(formatDateTime(iso)).toBe('08:30, 15/05/2026');

    expect(formatDate('')).toBe('');
    expect(formatDate('invalid', '—')).toBe('—');
    expect(formatTime(null, '—')).toBe('—');
    expect(formatDateTime(undefined, '—')).toBe('—');
  });

  it('formats relative time accurately', () => {
    vi.useFakeTimers();
    const now = new Date('2026-05-15T08:00:00.000Z');
    vi.setSystemTime(now);

    expect(formatRelativeTime(new Date(now.getTime() - 20 * 1000))).toBe('Vừa xong');
    expect(formatRelativeTime(new Date(now.getTime() - 5 * 60 * 1000))).toBe('5 phút trước');
    expect(formatRelativeTime(new Date(now.getTime() - 3 * 3600 * 1000))).toBe('3 giờ trước');
    expect(formatRelativeTime(new Date(now.getTime() - 2 * 24 * 3600 * 1000))).toBe('2 ngày trước');
    expect(formatRelativeTime(new Date(now.getTime() - 10 * 24 * 3600 * 1000))).toBe(
      formatDateTime(new Date(now.getTime() - 10 * 24 * 3600 * 1000)),
    );
  });

  it('enforces deposit eligibility (>= 19 days), full-only (6–18 days), cutoff (<= 5 days), and D-16 deadline', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 1, 10, 0, 0)); // 01/05/2026 local

    const makeItem = (daysAhead) => [
      { departure_date: new Date(2026, 4, 1 + daysAhead, 8, 0, 0).toISOString() },
    ];

    const res19 = checkDepositEligibility(makeItem(19));
    expect(res19.canBook).toBe(true);
    expect(res19.allowed).toBe(true);
    expect(res19.paymentDeadline.getDate()).toBe(4); // 20/05 - 16 = 04/05 (D-16)

    const res18 = checkDepositEligibility(makeItem(18));
    expect(res18.canBook).toBe(true);
    expect(res18.allowed).toBe(false);

    const res16 = checkDepositEligibility(makeItem(16));
    expect(res16.canBook).toBe(true);
    expect(res16.allowed).toBe(false);

    const res6 = checkDepositEligibility(makeItem(6));
    expect(res6.canBook).toBe(true);
    expect(res6.allowed).toBe(false);

    const res5 = checkDepositEligibility(makeItem(5));
    expect(res5.canBook).toBe(false);
    expect(res5.allowed).toBe(false);
  });
});
