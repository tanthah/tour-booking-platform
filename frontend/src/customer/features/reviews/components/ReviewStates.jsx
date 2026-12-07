import { MessageSquareOff } from 'lucide-react';
import EmptyState from '../../../shared/components/EmptyState';
import ErrorState from '../../../shared/components/ErrorState';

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
  <EmptyState
    icon={<MessageSquareOff size={40} />}
    title="Chưa tìm thấy đánh giá phù hợp"
    description={
      hasActiveFilters
        ? 'Thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt bộ lọc để xem thêm đánh giá.'
        : 'Hiện chưa có đánh giá công khai nào trên hệ thống.'
    }
    actionLabel={hasActiveFilters ? 'Xóa tất cả bộ lọc' : ''}
    onAction={hasActiveFilters ? onResetFilters : null}
  />
);

/**
 * Trạng thái lỗi tải dữ liệu kèm nút thử lại
 */
export const ReviewErrorState = ({ message, onRetry }) => (
  <ErrorState
    title="Không thể tải danh sách đánh giá"
    message={message || 'Đã xảy ra lỗi kết nối. Vui lòng thử lại.'}
    onRetry={onRetry}
  />
);
