import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { normalizePagination } from '../lib/pagination';

/**
 * AdminPagination — Component phân trang chuẩn cho Admin.
 * Hỗ trợ đồng thời prop rời và object `pagination` (`totalPages` hoặc `total_pages`).
 */
function AdminPagination({
  pagination = null,
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 10,
  pageSizeOptions = [10, 20, 50],
  onPageChange,
  onPageSizeChange,
  className = '',
}) {
  const normalized = normalizePagination(
    pagination || {
      page: currentPage,
      limit: pageSize,
      total: totalItems,
      totalPages,
    },
    { page: currentPage, limit: pageSize }
  );

  const page = normalized.page;
  const pagesTotal = normalized.totalPages;
  const itemsTotal = normalized.total;
  const limit = normalized.limit;

  if (itemsTotal === 0 && pagesTotal <= 1) return null;

  const startRecord = itemsTotal === 0 ? 0 : Math.min((page - 1) * limit + 1, itemsTotal);
  const endRecord = Math.min(page * limit, itemsTotal);

  const delta = 2;
  const pages = [];
  for (let i = Math.max(1, page - delta); i <= Math.min(pagesTotal, page + delta); i += 1) {
    pages.push(i);
  }

  return (
    <div className={`admin-pagination ${className}`.trim()}>
      <div className="admin-pagination-info">
        Hiển thị <strong>{startRecord} - {endRecord}</strong> trên tổng <strong>{itemsTotal}</strong> bản ghi
      </div>

      <div className="admin-pagination-controls">
        {onPageSizeChange && (
          <div className="admin-pagination-size">
            <span>Số dòng:</span>
            <select
              className="admin-pagination-select"
              value={limit}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Số dòng mỗi trang"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / trang
                </option>
              ))}
            </select>
          </div>
        )}

        <nav className="admin-pagination-buttons" aria-label="Phân trang">
          <button
            type="button"
            className="btn btn-secondary btn-sm admin-pagination-btn"
            onClick={() => onPageChange(1)}
            disabled={page <= 1}
            title="Trang đầu"
            aria-label="Trang đầu"
          >
            <ChevronsLeft size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm admin-pagination-btn"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            title="Trang trước"
            aria-label="Trang trước"
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </button>

          {pages[0] > 1 && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm admin-pagination-btn"
                onClick={() => onPageChange(1)}
              >
                1
              </button>
              {pages[0] > 2 && <span className="admin-pagination-ellipsis">...</span>}
            </>
          )}

          {pages.map((p) => {
            const isActive = p === page;
            return (
              <button
                key={p}
                type="button"
                className={`${isActive ? 'btn btn-primary' : 'btn btn-secondary'} btn-sm admin-pagination-btn ${isActive ? 'is-active' : ''}`.trim()}
                onClick={() => onPageChange(p)}
                aria-current={isActive ? 'page' : undefined}
              >
                {p}
              </button>
            );
          })}

          {pages[pages.length - 1] < pagesTotal && (
            <>
              {pages[pages.length - 1] < pagesTotal - 1 && (
                <span className="admin-pagination-ellipsis">...</span>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm admin-pagination-btn"
                onClick={() => onPageChange(pagesTotal)}
              >
                {pagesTotal}
              </button>
            </>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm admin-pagination-btn"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pagesTotal}
            title="Trang sau"
            aria-label="Trang sau"
          >
            <ChevronRight size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm admin-pagination-btn"
            onClick={() => onPageChange(pagesTotal)}
            disabled={page >= pagesTotal}
            title="Trang cuối"
            aria-label="Trang cuối"
          >
            <ChevronsRight size={14} aria-hidden="true" />
          </button>
        </nav>
      </div>
    </div>
  );
}

export default AdminPagination;
