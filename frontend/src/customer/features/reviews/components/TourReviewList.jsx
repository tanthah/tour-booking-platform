import { useState } from 'react';
import { Button, Spinner } from 'react-bootstrap';
import { Star } from 'lucide-react';
import { formatDate } from '../../../shared/utils/formatters';
import ReviewImageGallery from './ReviewImageGallery';

const isSafeUrl = (url) => typeof url === 'string' && /^https?:\/\//i.test(url.trim());

const ReviewAvatar = ({ name, avatarUrl }) => {
  const [failed, setFailed] = useState(false);
  const initial = (name || 'K').charAt(0).toUpperCase();

  if (!failed && isSafeUrl(avatarUrl)) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          objectFit: 'cover',
          border: '1px solid #fed7aa',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      style={{
        width: '44px',
        height: '44px',
        borderRadius: 'var(--cust-radius-full)',
        backgroundColor: 'var(--cust-primary)',
        color: 'var(--cust-on-primary)',
        fontWeight: 700,
        fontSize: '0.9375rem',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {initial}
    </div>
  );
};

/**
 * Danh sách đánh giá trong trang chi tiết tour kèm nút "Xem thêm đánh giá" (FIX-04)
 */
const TourReviewList = ({ reviews = [], pagination, loadingMore, onLoadMore }) => {
  if (!reviews.length) {
    return (
      <div className="text-center py-4 text-muted border rounded-3 bg-light">
        <p style={{ fontSize: '13.5px', margin: 0 }}>
          Chưa có đánh giá nào phù hợp cho chuyến đi này. Chúc bạn có một hành trình đáng nhớ!
        </p>
      </div>
    );
  }

  const remaining = Math.max(0, (pagination?.total || 0) - reviews.length);

  return (
    <div>
      {reviews.map((rev) => {
        const reviewerName = rev.user_id?.full_name || 'Khách hàng TourGo';
        const avatarUrl = rev.user_id?.avatar_url;

        return (
          <div key={rev._id} className="p-3 border rounded-3 mb-3 bg-white">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
              <div className="d-flex align-items-center gap-2">
                <ReviewAvatar name={reviewerName} avatarUrl={avatarUrl} />
                <strong className="text-dark">{reviewerName}</strong>
              </div>
              <span className="text-muted tabular-nums" style={{ fontSize: '0.75rem' }}>
                {formatDate(rev.created_at)}
              </span>
            </div>

            <div className="d-flex gap-1 mb-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={14}
                  style={{
                    fill: star <= rev.rating ? '#f59e0b' : 'none',
                    color: star <= rev.rating ? '#f59e0b' : '#d1d5db',
                  }}
                />
              ))}
            </div>

            <p style={{ fontSize: '13.5px', color: '#475569', margin: 0, whiteSpace: 'pre-line' }}>
              {rev.comment}
            </p>

            <ReviewImageGallery images={rev.images} thumbSize={74} />

            {rev.reply?.content && (
              <div
                className="mt-3 p-3 rounded-3"
                style={{
                  backgroundColor: '#fffbeb',
                  borderLeft: '3px solid #f59e0b',
                }}
              >
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <strong style={{ fontSize: '13px', color: '#b45309' }}>
                    Phản hồi từ TourGo
                  </strong>
                  {rev.reply.replied_at && (
                    <span className="text-muted tabular-nums" style={{ fontSize: '0.75rem' }}>
                      {formatDate(rev.reply.replied_at)}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '13px', color: '#475569', margin: 0, whiteSpace: 'pre-line' }}>
                  {rev.reply.content}
                </p>
              </div>
            )}
          </div>
        );
      })}

      {pagination?.hasNextPage && (
        <div className="text-center mt-3">
          <Button
            type="button"
            variant="outline-primary"
            size="sm"
            className="px-4"
            disabled={loadingMore}
            onClick={onLoadMore}
          >
            {loadingMore ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Đang tải thêm...
              </>
            ) : (
              `Xem thêm đánh giá${remaining > 0 ? ` (còn ${remaining})` : ''}`
            )}
          </Button>
        </div>
      )}
    </div>
  );
};

export default TourReviewList;
