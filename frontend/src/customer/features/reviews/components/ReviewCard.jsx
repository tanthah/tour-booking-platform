import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, ArrowUpRight, MessageSquare } from 'lucide-react';
import ReviewImageGallery from './ReviewImageGallery';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatDate } from '../../../shared/utils/formatters';

const MAX_PREVIEW_LENGTH = 350;

const isSafeImageUrl = (url) => {
  if (typeof url !== 'string') return false;
  return /^https?:\/\//i.test(url.trim());
};

/**
 * Thẻ hiển thị 1 đánh giá công khai kèm thông tin tour liên kết
 */
const ReviewCard = ({ review }) => {
  const [expanded, setExpanded] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const reviewerName = review?.user?.full_name || 'Khách hàng TourGo';
  const avatarUrl = !avatarFailed && isSafeImageUrl(review?.user?.avatar_url)
    ? review.user.avatar_url
    : null;
  const rating = Math.min(5, Math.max(1, Number(review?.rating) || 1));
  const reviewDate = review?.created_at ? formatDate(review.created_at) : '';
  const commentText = String(review?.comment || '').trim();
  const isLongComment = commentText.length > MAX_PREVIEW_LENGTH;
  const displayComment =
    isLongComment && !expanded
      ? `${commentText.slice(0, MAX_PREVIEW_LENGTH)}...`
      : commentText;

  const validImages = Array.isArray(review?.images)
    ? review.images.filter(isSafeImageUrl)
    : [];

  const tour = review?.tour || null;

  useEffect(() => {
    if (!tour && review?._id) {
      console.warn(`[ReviewCard] Không tìm thấy thông tin tour cho review ${review._id}`);
    }
  }, [tour, review?._id]);

  const renderTourChip = () => {
    if (!tour) return null;

    const innerContent = (
      <>
        {isSafeImageUrl(tour.thumbnail) ? (
          <img
            src={tour.thumbnail}
            alt={tour.title}
            className="review-tour-thumb"
            loading="lazy"
          />
        ) : (
          <div className="review-tour-thumb d-flex align-items-center justify-content-center text-muted small">
            Tour
          </div>
        )}
        <div className="flex-grow-1 min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            {tour.code && (
              <StatusBadge tone="neutral" variant="tag">
                {tour.code}
              </StatusBadge>
            )}
            {!tour.isAvailable && (
              <StatusBadge tone="neutral">
                Tour tạm ngừng kinh doanh
              </StatusBadge>
            )}
          </div>
          <div className="fw-semibold text-dark text-truncate" style={{ fontSize: '0.875rem' }}>
            {tour.title}
          </div>
          {tour.destination_location && (
            <div className="text-muted d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }}>
              <MapPin size={12} aria-hidden="true" />
              <span className="text-truncate">{tour.destination_location}</span>
            </div>
          )}
        </div>
        {tour.isAvailable && (
          <span
            className="fw-semibold d-none d-sm-inline-flex align-items-center gap-1 flex-shrink-0"
            style={{ fontSize: '0.8125rem', color: 'var(--cust-primary-text)' }}
          >
            Xem tour
            <ArrowUpRight size={15} aria-hidden="true" />
          </span>
        )}
      </>
    );

    if (tour.isAvailable && tour._id) {
      return (
        <Link to={`/tour/${tour._id}`} className="review-tour-chip is-clickable mt-3">
          {innerContent}
        </Link>
      );
    }

    return <div className="review-tour-chip mt-3">{innerContent}</div>;
  };

  return (
    <article className="review-card">
      {/* Header: Avatar, Tên khách, Sao & Ngày */}
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div className="d-flex align-items-center gap-3">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={reviewerName}
              className="review-avatar"
              loading="lazy"
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <div className="review-avatar-fallback" aria-hidden="true">
              {reviewerName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <div className="fw-bold text-dark" style={{ fontSize: '15px' }}>
              {reviewerName}
            </div>
            <div className="d-flex align-items-center gap-1 mt-1" aria-label={`${rating} trên 5 sao`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={15}
                  style={{
                    fill: star <= rating ? '#f59e0b' : 'none',
                    color: star <= rating ? '#f59e0b' : '#cbd5e1',
                  }}
                />
              ))}
              <span className="text-muted ms-1" style={{ fontSize: '12.5px' }}>
                ({rating}/5)
              </span>
            </div>
          </div>
        </div>

        {reviewDate && (
          <time className="text-muted" style={{ fontSize: '12.5px' }}>
            {reviewDate}
          </time>
        )}
      </div>

      {/* Nội dung đánh giá (React tự escape để chống XSS) */}
      <p className="review-comment-text mb-1">
        {displayComment || 'Khách hàng đã để lại đánh giá cho chuyến đi.'}
      </p>
      {isLongComment && (
        <button
          type="button"
          className="btn btn-link p-0 fw-semibold text-decoration-none"
          style={{ fontSize: '0.8125rem', color: 'var(--cust-primary-text)' }}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}

      {/* Ảnh đính kèm có phóng to xem ảnh */}
      <ReviewImageGallery images={validImages} thumbSize={84} />

      {/* Phản hồi chính thức từ TourGo */}
      {review?.reply?.content && (
        <div className="review-reply-box mt-3">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <strong className="d-inline-flex align-items-center gap-1" style={{ fontSize: '0.8125rem', color: 'var(--cust-primary-text-strong)' }}>
              <MessageSquare size={13} aria-hidden="true" />
              <span>Phản hồi từ TourGo</span>
            </strong>
            {review.reply.replied_at && (
              <span className="text-muted tabular-nums" style={{ fontSize: '0.75rem' }}>
                {formatDate(review.reply.replied_at)}
              </span>
            )}
          </div>
          <p className="mb-0" style={{ fontSize: '0.85rem', color: 'var(--cust-text-secondary)', whiteSpace: 'pre-line' }}>
            {review.reply.content}
          </p>
        </div>
      )}

      {/* Thẻ tour liên kết */}
      {renderTourChip()}
    </article>
  );
};

export default ReviewCard;
