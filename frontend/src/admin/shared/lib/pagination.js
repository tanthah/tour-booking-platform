/**
 * Chuẩn hóa metadata phân trang từ Backend (hỗ trợ cả `totalPages` và `total_pages`).
 * Không thay đổi response Backend (Q12).
 */
export function normalizePagination(input, defaults = {}) {
  const defaultPage = Number(defaults.page ?? defaults.currentPage ?? 1) || 1;
  const defaultLimit = Number(defaults.limit ?? defaults.pageSize ?? 10) || 10;

  if (!input || typeof input !== 'object') {
    return {
      page: defaultPage,
      limit: defaultLimit,
      total: 0,
      totalPages: 1,
    };
  }

  const rawPage = input.page ?? input.currentPage ?? input.current_page ?? defaultPage;
  const rawLimit = input.limit ?? input.pageSize ?? input.page_size ?? defaultLimit;
  const rawTotal = input.total ?? input.totalItems ?? input.total_items ?? 0;
  const rawTotalPages = input.totalPages ?? input.total_pages;

  const page = Math.max(1, Number(rawPage) || defaultPage);
  const limit = Math.max(1, Number(rawLimit) || defaultLimit);
  const total = Math.max(0, Number(rawTotal) || 0);

  let totalPages;
  if (rawTotalPages !== undefined && rawTotalPages !== null && rawTotalPages !== '') {
    totalPages = Math.max(1, Number(rawTotalPages) || 1);
  } else {
    totalPages = Math.max(1, Math.ceil(total / limit));
  }

  return {
    page,
    limit,
    total,
    totalPages,
  };
}

export default normalizePagination;
