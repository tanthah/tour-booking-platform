import { useState } from 'react';
import { Row, Col, Button, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Star, CheckCircle2 } from 'lucide-react';
import TourReviewList from '../../reviews/components/TourReviewList';
import ReviewImagePicker from '../../reviews/components/ReviewImagePicker';
import reviewService from '../../reviews/api/reviews.api';
import { getCustomerToken } from '../../../shared/constants/storageKeys';

/**
 * TourReviewsSection — Tab Đánh giá trong trang Chi tiết Tour (thống kê sao, lọc, gửi đánh giá & danh sách).
 */
const TourReviewsSection = ({
  tourId,
  reviewsData,
  setReviewsData,
  reviewEligibility,
  setReviewEligibility,
}) => {
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFiles, setReviewFiles] = useState([]);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState(null);
  const [ratingFilter, setRatingFilter] = useState(null);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);

  const totalReviews = reviewsData.stats?.totalReviews || 0;
  const hasReviews = totalReviews > 0;
  const averageRating = hasReviews ? Number(reviewsData.stats?.averageRating || 0).toFixed(1) : null;

  const handleFilterReviews = async (star) => {
    setRatingFilter(star);
    if (!tourId) return;
    try {
      const params = { page: 1, limit: 10, ...(star ? { rating: star } : {}) };
      const revRes = await reviewService.getTourReviews(tourId, params);
      if (revRes?.success && revRes.data) {
        setReviewsData(revRes.data);
      }
    } catch {
      // Bỏ qua nếu lỗi mạng tạm thời
    }
  };

  const handleLoadMoreReviews = async () => {
    if (!tourId || loadingMoreReviews || !reviewsData.pagination?.hasNextPage) return;
    try {
      setLoadingMoreReviews(true);
      const nextPage = (reviewsData.pagination?.page || 1) + 1;
      const params = { page: nextPage, limit: 10, ...(ratingFilter ? { rating: ratingFilter } : {}) };
      const revRes = await reviewService.getTourReviews(tourId, params);
      if (revRes?.success && revRes.data) {
        setReviewsData((prev) => {
          const existingIds = new Set((prev.reviews || []).map((r) => r._id));
          const merged = [
            ...(prev.reviews || []),
            ...(revRes.data.reviews || []).filter((r) => !existingIds.has(r._id)),
          ];
          return { ...revRes.data, reviews: merged };
        });
      }
    } catch {
      // Bỏ qua nếu lỗi mạng tạm thời
    } finally {
      setLoadingMoreReviews(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewFeedback(null);

    if (!getCustomerToken()) {
      window.dispatchEvent(new Event('tourgo:open-login'));
      return;
    }

    const trimmedComment = reviewComment.trim();
    if (!trimmedComment) {
      setReviewFeedback({ type: 'danger', text: 'Vui lòng nhập nội dung đánh giá của bạn.' });
      return;
    }
    if (trimmedComment.length > 1000) {
      setReviewFeedback({ type: 'danger', text: 'Nội dung đánh giá không được vượt quá 1000 ký tự.' });
      return;
    }

    try {
      setSubmittingReview(true);
      await reviewService.createReview({
        tour_id: tourId,
        order_id: reviewEligibility?.eligibleOrderId || undefined,
        rating: reviewRating,
        comment: trimmedComment,
        files: reviewFiles,
      });

      setReviewComment('');
      setReviewFiles([]);
      setReviewRating(5);
      setReviewFeedback({ type: 'success', text: 'Gửi đánh giá thành công! Cảm ơn bạn đã phản hồi.' });

      const params = ratingFilter ? { rating: ratingFilter } : {};
      const [revRes, eligRes] = await Promise.all([
        reviewService.getTourReviews(tourId, params),
        reviewService.checkEligibility(tourId).catch(() => null),
      ]);
      if (revRes?.success && revRes.data) setReviewsData(revRes.data);
      if (eligRes?.success && eligRes.data) setReviewEligibility(eligRes.data);
    } catch (err) {
      setReviewFeedback({
        type: 'danger',
        text: err?.message || 'Không thể gửi đánh giá. Vui lòng thử lại.',
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="tour-tab-content-card">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--cust-text)', margin: 0 }}>
            Đánh giá của khách hàng
          </h3>
          <div className="text-muted mt-1" style={{ fontSize: '12.5px' }}>
            Chỉ khách đã hoàn thành tour mới có thể đánh giá
          </div>
        </div>
        <Link
          to={`/reviews?tourId=${tourId}`}
          className="btn btn-outline-primary btn-sm"
        >
          Xem tất cả đánh giá
        </Link>
      </div>

      {/* Thống kê đánh giá tổng quan */}
      <div className="tour-review-summary-card mb-4">
        <Row className="align-items-center g-3">
          <Col md={4} className="text-center border-end-md">
            {hasReviews ? (
              <>
                <div className="tour-review-rating-huge">{averageRating}</div>
                <div className="d-flex justify-content-center gap-1 my-2">
                  {[1, 2, 3, 4, 5].map((s) => {
                    const filled = s <= Math.round(Number(reviewsData.stats?.averageRating || 0));
                    return (
                      <Star
                        key={s}
                        size={20}
                        style={{
                          fill: filled ? 'var(--cust-star)' : 'none',
                          color: filled ? 'var(--cust-star)' : 'var(--cust-border-strong)',
                        }}
                      />
                    );
                  })}
                </div>
                <div className="text-muted" style={{ fontSize: '13px' }}>
                  Dựa trên {totalReviews} lượt trải nghiệm dịch vụ
                </div>
              </>
            ) : (
              <div className="py-2">
                <div className="fw-bold text-secondary" style={{ fontSize: '18px' }}>
                  Chưa có đánh giá
                </div>
                <div className="text-muted mt-1" style={{ fontSize: '13px' }}>
                  Hãy là người đầu tiên chia sẻ trải nghiệm tour này
                </div>
              </div>
            )}
          </Col>

          <Col md={8}>
            <div className="d-flex flex-column gap-2 px-md-3">
              {[5, 4, 3, 2, 1].map((starLevel) => {
                const count = reviewsData.stats?.distribution?.[starLevel] || 0;
                const percent = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                return (
                  <div key={starLevel} className="d-flex align-items-center gap-2" style={{ fontSize: '13px' }}>
                    <span className="text-nowrap fw-semibold" style={{ width: '42px', color: 'var(--cust-text-secondary)' }}>
                      {starLevel} <Star size={12} style={{ fill: 'var(--cust-star)', color: 'var(--cust-star)', marginTop: '-2px' }} />
                    </span>
                    <div className="progress flex-grow-1" style={{ height: '8px', backgroundColor: 'var(--cust-border)' }}>
                      <div
                        className="progress-bar bg-warning"
                        role="progressbar"
                        style={{ width: `${percent}%` }}
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      />
                    </div>
                    <span className="text-muted text-end" style={{ width: '62px', fontSize: '12px' }}>
                      {percent}% ({count})
                    </span>
                  </div>
                );
              })}
            </div>
          </Col>
        </Row>
      </div>

      {/* Bộ lọc đánh giá theo số sao */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
        <span className="text-muted me-1" style={{ fontSize: '13px', fontWeight: 600 }}>Lọc theo:</span>
        <button
          type="button"
          className={`btn btn-sm ${ratingFilter === null ? 'btn-primary' : 'btn-outline-secondary'}`}
          onClick={() => handleFilterReviews(null)}
        >
          Tất cả ({totalReviews})
        </button>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = reviewsData.stats?.distribution?.[star] || 0;
          return (
            <button
              key={star}
              type="button"
              className={`btn btn-sm ${ratingFilter === star ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => handleFilterReviews(star)}
            >
              {star} sao ({count})
            </button>
          );
        })}
      </div>

      {/* Form gửi đánh giá */}
      <div className="p-3 border rounded-3 mb-4 bg-light">
        <h4 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--cust-text)', marginBottom: '12px' }}>
          Viết đánh giá của bạn
        </h4>
        {!getCustomerToken() ? (
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span className="text-muted" style={{ fontSize: '13.5px' }}>
              Bạn cần đăng nhập để gửi đánh giá cho tour này.
            </span>
            <Button
              type="button"
              variant="outline-primary"
              size="sm"
              onClick={() => window.dispatchEvent(new Event('tourgo:open-login'))}
            >
              Đăng nhập ngay
            </Button>
          </div>
        ) : reviewEligibility && !reviewEligibility.canReview ? (
          <Alert
            variant={reviewEligibility.reason === 'ALREADY_REVIEWED' ? 'success' : 'info'}
            className="py-2 mb-0"
            style={{ fontSize: '13.5px' }}
          >
            {reviewEligibility.message}
          </Alert>
        ) : (
          <form onSubmit={handleSubmitReview}>
            {reviewEligibility?.orderCode && (
              <div className="mb-2 d-inline-flex align-items-center gap-1 text-success" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Đang đánh giá cho đơn hàng đã hoàn thành: {reviewEligibility.orderCode}</span>
              </div>
            )}
            <div className="mb-3">
              <label className="form-label mb-1" style={{ fontSize: '13.5px', fontWeight: 600 }}>
                Chọn số sao:
              </label>
              <div className="d-flex align-items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (reviewHoverRating || reviewRating);
                  return (
                    <button
                      key={star}
                      type="button"
                      className="btn btn-link p-0 border-0"
                      onClick={() => setReviewRating(star)}
                      onMouseEnter={() => setReviewHoverRating(star)}
                      onMouseLeave={() => setReviewHoverRating(0)}
                      aria-label={`Đánh giá ${star} sao`}
                    >
                      <Star
                        size={22}
                        style={{
                          fill: active ? 'var(--cust-star)' : 'none',
                          color: active ? 'var(--cust-star)' : 'var(--cust-border-strong)',
                          cursor: 'pointer',
                        }}
                      />
                    </button>
                  );
                })}
                <span className="ms-2 text-muted" style={{ fontSize: '13px' }}>
                  ({reviewRating}/5 sao)
                </span>
              </div>
            </div>

            <div className="mb-3">
              <label htmlFor="reviewCommentInput" className="form-label mb-1" style={{ fontSize: '13.5px', fontWeight: 600 }}>
                Nhận xét của bạn:
              </label>
              <textarea
                id="reviewCommentInput"
                className="form-control"
                rows={3}
                maxLength={1000}
                placeholder="Chia sẻ trải nghiệm của bạn về chuyến đi này..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                disabled={submittingReview}
              />
              <div className="text-end text-muted mt-1" style={{ fontSize: '12px' }}>
                {reviewComment.length}/1000 ký tự
              </div>
            </div>

            <ReviewImagePicker
              files={reviewFiles}
              onChange={setReviewFiles}
              disabled={submittingReview}
              onError={(msg) => {
                if (msg) setReviewFeedback({ type: 'danger', text: msg });
              }}
            />

            {reviewFeedback && (
              <Alert variant={reviewFeedback.type} className="py-2 mb-3" style={{ fontSize: '13.5px' }}>
                {reviewFeedback.text}
              </Alert>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={submittingReview}
            >
              {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
            </Button>
          </form>
        )}
      </div>

      <TourReviewList
        reviews={reviewsData.reviews}
        pagination={reviewsData.pagination}
        loadingMore={loadingMoreReviews}
        onLoadMore={handleLoadMoreReviews}
      />
    </div>
  );
};

export default TourReviewsSection;
