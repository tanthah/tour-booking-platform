import { Row, Col } from 'react-bootstrap';
import { Star, ShieldCheck } from 'lucide-react';

/**
 * Thống kê tổng quan đánh giá (điểm trung bình, tổng lượt, phân bố 1–5 sao)
 * Phạm vi thống kê phản ánh tour/từ khóa đang lọc, KHÔNG áp bộ lọc sao (AC-17)
 */
const ReviewOverview = ({
  stats,
  activeRating,
  onSelectRating,
  selectedTour,
  searchQuery,
}) => {
  const totalReviews = stats?.totalReviews || 0;
  const hasReviews = totalReviews > 0;
  const averageRating = hasReviews ? Number(stats?.averageRating || 0).toFixed(1) : null;
  const roundedStars = hasReviews ? Math.round(Number(stats?.averageRating || 0)) : 0;

  let scopeLabel = 'Tổng quan đánh giá toàn hệ thống TourGo';
  if (selectedTour?.title) {
    scopeLabel = `Tổng quan cho tour: ${selectedTour.title}`;
  } else if (searchQuery) {
    scopeLabel = `Tổng quan cho từ khóa: "${searchQuery}"`;
  }

  return (
    <div className="reviews-overview-card">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <span className="fw-semibold text-dark" style={{ fontSize: '14.5px' }}>
          {scopeLabel}
        </span>
        <span className="reviews-verified-banner">
          <ShieldCheck size={15} />
          <span>Chỉ khách đã hoàn thành tour mới có thể đánh giá</span>
        </span>
      </div>

      <Row className="align-items-center g-4">
        <Col md={4} className="text-center border-end-md">
          {hasReviews ? (
            <>
              <div className="reviews-score-huge">{averageRating}</div>
              <div className="d-flex justify-content-center gap-1 my-2" aria-label={`${averageRating} trên 5 sao`}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={20}
                    style={{
                      fill: s <= roundedStars ? '#f59e0b' : 'none',
                      color: s <= roundedStars ? '#f59e0b' : '#cbd5e1',
                    }}
                  />
                ))}
              </div>
              <div className="text-muted" style={{ fontSize: '13.5px' }}>
                Dựa trên <strong>{totalReviews}</strong> đánh giá công khai
              </div>
            </>
          ) : (
            <div className="py-3">
              <div className="fw-bold text-secondary" style={{ fontSize: '20px' }}>
                Chưa có đánh giá
              </div>
              <div className="text-muted mt-1" style={{ fontSize: '13.5px' }}>
                Chưa ghi nhận đánh giá công khai trong phạm vi này
              </div>
            </div>
          )}
        </Col>

        <Col md={8}>
          <div className="d-flex flex-column gap-1 px-md-2">
            {[5, 4, 3, 2, 1].map((starLevel) => {
              const count = stats?.distribution?.[starLevel] || 0;
              const percent = hasReviews ? Math.round((count / totalReviews) * 100) : 0;
              const isActive = activeRating === starLevel;

              return (
                <div
                  key={starLevel}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectRating(isActive ? null : starLevel)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRating(isActive ? null : starLevel);
                    }
                  }}
                  className={`d-flex align-items-center gap-2 reviews-dist-row ${isActive ? 'is-active' : ''}`}
                  style={{ fontSize: '13.5px' }}
                  aria-label={`Lọc ${starLevel} sao (${count} đánh giá)`}
                >
                  <span className="text-nowrap fw-semibold d-inline-flex align-items-center gap-1" style={{ width: '44px', color: '#334155' }}>
                    {starLevel}
                    <Star size={12} style={{ fill: '#f59e0b', color: '#f59e0b' }} />
                  </span>
                  <div className="progress flex-grow-1" style={{ height: '9px', backgroundColor: '#e2e8f0' }}>
                    <div
                      className="progress-bar bg-warning"
                      role="progressbar"
                      style={{ width: `${percent}%` }}
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    />
                  </div>
                  <span className="text-muted text-end" style={{ width: '76px', fontSize: '12.5px' }}>
                    {percent}% ({count})
                  </span>
                </div>
              );
            })}
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default ReviewOverview;
