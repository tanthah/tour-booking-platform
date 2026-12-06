import { describe, it, expect } from 'vitest';
import { normalizePagination } from '../shared/lib/pagination';

describe('pagination — normalizePagination', () => {
  it('supports camelCase totalPages format (Tours / Orders / Coupons)', () => {
    expect(
      normalizePagination({ page: 2, limit: 15, total: 42, totalPages: 3 })
    ).toEqual({ page: 2, limit: 15, total: 42, totalPages: 3 });
  });

  it('supports snake_case total_pages format (Staff / Customers / Audit / Souvenirs)', () => {
    expect(
      normalizePagination({ page: 3, limit: 20, total: 95, total_pages: 5 })
    ).toEqual({ page: 3, limit: 20, total: 95, totalPages: 5 });
  });

  it('computes totalPages from total and limit when omitted, and handles empty/null input', () => {
    expect(normalizePagination({ page: 1, limit: 10, total: 25 })).toEqual({
      page: 1,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
    expect(normalizePagination(null, { page: 1, limit: 15 })).toEqual({
      page: 1,
      limit: 15,
      total: 0,
      totalPages: 1,
    });
  });
});
