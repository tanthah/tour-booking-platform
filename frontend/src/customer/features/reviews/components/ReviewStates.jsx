import { Alert, Button } from 'react-bootstrap';
import { MessageSquareOff, RotateCcw } from 'lucide-react';

/**
 * Skeleton đang tải cho danh sách đánh giá
 */
export const ReviewLoadingSkeleton = ({ count = 3 }) => (
  <div className="d-flex flex-column gap-3" aria-busy="true" aria-label="Đang tải đánh giá">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="review-card">
        <div className="d-flex align-items-center gap-3 mb-3">
          <div className="review-skeleton-box rounded-circle" style={{ width: '44px', height: '44px' }} />
          <div className="flex-grow-1">
            <div className="review-skeleton-box mb-2" style={{ width: '160px', height: '16px' }} />
            <div className="review-skeleton-box" style={{ width: '110px', height: '13px' }} />
          </div>
        </div>
        <div className="review-skeleton-box mb-2" style={{ width: '100%', height: '14px' }} />
        <div className="review-skeleton-box mb-3" style={{ width: '78%', height: '14px' }} />
        <div className="review-skeleton-box" style={{ width: '100%', height: '66px' }} />
      </div>
    ))}
  </div>
);

/**
 * Trạng thái không có đánh giá phù hợp
 */
export const ReviewEmptyState = ({ hasActiveFilters, onResetFilters }) => (
  <div className="bg-white border rounded-4 text-center py-5 px-3">
    <MessageSquareOff size={40} className="text-secondary mb-3" />
    <h3 className="h6 fw-bold text-dark mb-1">Chưa tìm thấy đánh giá phù hợp</h3>
    <p className="text-muted small mb-3">
      {hasActiveFilters
        ? 'Thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt bộ lọc để xem thêm đánh giá.'
        : 'Hiện chưa có đánh giá công khai nào trên hệ thống.'}
    </p>
    {hasActiveFilters && (
      <Button type="button" variant="warning" size="sm" className="text-white fw-semibold" onClick={onResetFilters}>
        Xóa tất cả bộ lọc
      </Button>
    )}
  </div>
);

/**
 * Trạng thái lỗi tải dữ liệu kèm nút thử lại
 */
export const ReviewErrorState = ({ message, onRetry }) => (
  <Alert variant="danger" className="rounded-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
    <div>
      <div className="fw-bold mb-1">Không thể tải danh sách đánh giá</div>
      <div className="small">{message || 'Đã xảy ra lỗi kết nối. Vui lòng thử lại.'}</div>
    </div>
    <Button
      type="button"
      variant="outline-danger"
      size="sm"
      className="d-inline-flex align-items-center gap-1"
      onClick={onRetry}
    >
      <RotateCcw size={14} />
      <span>Thử lại</span>
    </Button>
  </Alert>
);
