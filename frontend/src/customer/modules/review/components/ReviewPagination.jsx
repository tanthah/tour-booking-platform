import { Pagination } from 'react-bootstrap';

/**
 * Phân trang số cho trang /reviews (giữ nguyên toàn bộ bộ lọc khi chuyển trang)
 */
const ReviewPagination = ({ pagination, onPageChange }) => {
  const page = pagination?.page || 1;
  const totalPages = pagination?.totalPages || 0;
  const totalItems = pagination?.totalItems || 0;

  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const pages = [];
    const delta = 1;
    const left = Math.max(2, page - delta);
    const right = Math.min(totalPages - 1, page + delta);

    pages.push(1);
    if (left > 2) pages.push('ellipsis-left');
    for (let i = left; i <= right; i += 1) {
      pages.push(i);
    }
    if (right < totalPages - 1) pages.push('ellipsis-right');
    if (totalPages > 1) pages.push(totalPages);

    return pages;
  };

  const handleSelect = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    onPageChange(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-3 mt-4">
      <div className="text-muted small">
        Trang <strong>{page}</strong> / <strong>{totalPages}</strong> ({totalItems} đánh giá)
      </div>
      <Pagination className="mb-0">
        <Pagination.Prev
          disabled={!pagination?.hasPrevPage}
          onClick={() => handleSelect(page - 1)}
        />
        {getPageNumbers().map((item) => {
          if (typeof item === 'string') {
            return <Pagination.Ellipsis key={item} disabled />;
          }
          return (
            <Pagination.Item
              key={item}
              active={item === page}
              onClick={() => handleSelect(item)}
            >
              {item}
            </Pagination.Item>
          );
        })}
        <Pagination.Next
          disabled={!pagination?.hasNextPage}
          onClick={() => handleSelect(page + 1)}
        />
      </Pagination>
    </div>
  );
};

export default ReviewPagination;
