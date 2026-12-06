import AdminPagination from './AdminPagination';
import LoadingState from './LoadingState';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import GlobalAlert from './GlobalAlert';
import { normalizePagination } from '../lib/pagination';

/**
 * AdminDataTable — Bảng dữ liệu dùng chung chuẩn cho toàn bộ Admin.
 * Hỗ trợ cả prop phân trang rời (currentPage/pageSize/totalItems/totalPages)
 * lẫn object `pagination` (hỗ trợ cả `totalPages` và `total_pages`),
 * cùng `emptyText` hoặc `emptyMessage`.
 */
function AdminDataTable({
  columns = [],
  data = [],
  loading = false,
  error = null,
  onRetry,
  emptyText,
  emptyMessage,
  pagination = null,
  currentPage = 1,
  pageSize = 10,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
  rowKey = '_id',
  hideStt = false,
  className = '',
}) {
  const visibleColumns = columns.filter((col) => col && !col.hidden);

  const hasPaginationData = Boolean(
    pagination || totalPages !== undefined || totalItems !== undefined
  );
  const resolvedPagination = normalizePagination(
    pagination || {
      page: currentPage,
      limit: pageSize,
      total: totalItems !== undefined ? totalItems : data.length,
      totalPages,
    },
    { page: currentPage, limit: pageSize }
  );

  const allColumns = hideStt
    ? visibleColumns
    : [
        {
          key: '__stt__',
          title: 'STT',
          width: '60px',
          align: 'center',
          render: (_row, index) =>
            (resolvedPagination.page - 1) * resolvedPagination.limit + index + 1,
        },
        ...visibleColumns,
      ];

  const totalColSpan = Math.max(1, allColumns.length);
  const resolvedEmptyText = emptyText || emptyMessage || 'Chưa có dữ liệu nào.';

  const getRowKey = (row, index) => {
    if (typeof rowKey === 'function') return rowKey(row, index);
    if (typeof rowKey === 'string' && row[rowKey] !== undefined) return row[rowKey];
    return row._id || row.id || index;
  };

  const hasPagination = Boolean(onPageChange && hasPaginationData);
  const showInlineAlert = Boolean(error && data.length > 0);
  const showErrorState = Boolean(error && !loading && data.length === 0);

  return (
    <div className={`card admin-card-flush admin-data-table-card ${className}`.trim()}>
      {showInlineAlert && (
        <div className="admin-data-table-alert">
          <GlobalAlert
            variant="danger"
            message={typeof error === 'string' ? error : error?.message}
            onRetry={onRetry}
            className="admin-data-table-alert-inner"
          />
        </div>
      )}

      <div className="table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              {allColumns.map((col) => (
                <th
                  key={col.key || col.title}
                  className="admin-table-th"
                  style={
                    col.width || col.align
                      ? { width: col.width || undefined, textAlign: col.align || undefined }
                      : undefined
                  }
                >
                  {col.title}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={totalColSpan} className="admin-table-state-cell">
                  <LoadingState message="Đang tải dữ liệu..." />
                </td>
              </tr>
            ) : showErrorState ? (
              <tr>
                <td colSpan={totalColSpan} className="admin-table-state-cell">
                  <ErrorState error={error} onRetry={onRetry} />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={totalColSpan} className="admin-table-state-cell">
                  <EmptyState title={resolvedEmptyText} />
                </td>
              </tr>
            ) : (
              data.map((row, index) => {
                const k = getRowKey(row, index);
                return (
                  <tr key={k} className="admin-table-row">
                    {allColumns.map((col) => {
                      const colKey = col.key;
                      let content = null;

                      if (typeof col.render === 'function') {
                        content = col.render(row, index);
                      } else if (colKey) {
                        content =
                          row[colKey] !== undefined && row[colKey] !== null
                            ? String(row[colKey])
                            : '-';
                      }

                      return (
                        <td
                          key={colKey || col.title}
                          className="admin-table-td"
                          style={col.align ? { textAlign: col.align } : undefined}
                        >
                          {content}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {hasPagination && (
        <AdminPagination
          currentPage={resolvedPagination.page}
          totalPages={resolvedPagination.totalPages}
          totalItems={resolvedPagination.total}
          pageSize={resolvedPagination.limit}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </div>
  );
}

export default AdminDataTable;
