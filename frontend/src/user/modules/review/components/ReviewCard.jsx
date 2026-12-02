import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from 'react-bootstrap';
import { Star, MapPin, ArrowUpRight, MessageSquare } from 'lucide-react';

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
  const reviewDate = review?.created_at
    ? new Date(review.created_at).toLocaleDateString('vi-VN')
    : '';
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
              <Badge bg="light" text="dark" className="border fw-semibold" style={{ fontSize: '11px' }}>
                {tour.code}
              </Badge>
            )}
            {!tour.isAvailable && (
              <Badge bg="secondary" style={{ fontSize: '11px' }}>
                Tour tạm ngừng kinh doanh
              </Badge>
            )}
          </div>
          <div className="fw-semibold text-dark text-truncate" style={{ fontSize: '14px' }}>
            {tour.title}
          </div>
          {tour.destination_location && (
            <div className="text-muted d-inline-flex align-items-center gap-1" style={{ fontSize: '12px' }}>
              <MapPin size={12} />
              <span className="text-truncate">{tour.destination_location}</span>
            </div>
          )}
        </div>
        {tour.isAvailable && (
          <span className="text-warning fw-semibold d-none d-sm-inline-flex align-items-center gap-1 flex-shrink-0" style={{ fontSize: '13px' }}>
            Xem tour
            <ArrowUpRight size={15} />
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
          className="btn btn-link p-0 text-warning fw-semibold text-decoration-none"
          style={{ fontSize: '13px' }}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}

      {/* Ảnh đính kèm nếu có dữ liệu hợp lệ */}
      {validImages.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mt-3">
          {validImages.map((imgUrl, idx) => (
            <img
              key={`${review._id}-img-${idx}`}
              src={imgUrl}
              alt={`Ảnh đánh giá ${idx + 1}`}
              loading="lazy"
              style={{
                width: '84px',
                height: '84px',
                objectFit: 'cover',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
              }}
            />
          ))}
        </div>
      )}

      {/* Phản hồi chính thức từ TourGo */}
      {review?.reply?.content && (
        <div className="review-reply-box mt-3">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <strong className="d-inline-flex align-items-center gap-1" style={{ fontSize: '13px', color: '#b45309' }}>
              <MessageSquare size={13} />
              <span>Phản hồi từ TourGo</span>
            </strong>
            {review.reply.replied_at && (
              <span className="text-muted" style={{ fontSize: '11.5px' }}>
                {new Date(review.reply.replied_at).toLocaleDateString('vi-VN')}
              </span>
            )}
          </div>
          <p className="mb-0" style={{ fontSize: '13.5px', color: '#475569', whiteSpace: 'pre-line' }}>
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
