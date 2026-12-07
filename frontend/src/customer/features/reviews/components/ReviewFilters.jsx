import { Row, Col, Form, InputGroup, Button } from 'react-bootstrap';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import StatusBadge from '../../../shared/components/StatusBadge';

/**
 * Thanh tìm kiếm tour, lọc theo mức sao (1–5) và sắp xếp cho trang /reviews
 */
const ReviewFilters = ({
  searchInput,
  onSearchChange,
  onClearSearch,
  rating,
  onRatingChange,
  sort,
  onSortChange,
  stats,
  selectedTour,
  tourId,
  onClearTourFilter,
  hasActiveFilters,
  onResetAll,
}) => {
  const totalReviews = stats?.totalReviews || 0;

  return (
    <div className="reviews-filter-bar">
      <Row className="g-3 align-items-end mb-3">
        <Col lg={7} md={7} xs={12}>
          <Form.Label htmlFor="publicReviewSearch" className="small fw-semibold text-secondary mb-1">
            Tìm theo tên hoặc mã tour
          </Form.Label>
          <InputGroup>
            <InputGroup.Text className="bg-white text-muted">
              <Search size={16} />
            </InputGroup.Text>
            <Form.Control
              id="publicReviewSearch"
              type="text"
              maxLength={100}
              placeholder="Nhập tên tour hoặc mã tour (VD: Đà Nẵng, TOUR001)..."
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchInput && (
              <Button
                type="button"
                variant="outline-secondary"
                onClick={onClearSearch}
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X size={15} />
              </Button>
            )}
          </InputGroup>
        </Col>

        <Col lg={3} md={3} xs={8}>
          <Form.Label htmlFor="publicReviewSort" className="small fw-semibold text-secondary mb-1 d-flex align-items-center gap-1">
            <SlidersHorizontal size={13} />
            <span>Sắp xếp</span>
          </Form.Label>
          <Form.Select
            id="publicReviewSort"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
          >
            <option value="newest">Mới nhất</option>
            <option value="highest">Điểm cao nhất</option>
            <option value="lowest">Điểm thấp nhất</option>
          </Form.Select>
        </Col>

        <Col lg={2} md={2} xs={4} className="d-grid">
          {hasActiveFilters && (
            <Button type="button" variant="outline-secondary" size="sm" className="py-2" onClick={onResetAll}>
              Đặt lại
            </Button>
          )}
        </Col>
      </Row>

      {/* Chip lọc tour đang chọn từ URL (?tourId=...) */}
      {tourId && (
        <div className="mb-3 d-flex align-items-center gap-2 flex-wrap">
          <span className="small text-muted">Đang lọc theo tour:</span>
          <StatusBadge tone="primary" className="px-3 py-1">
            <span>
              {selectedTour?.code ? `[${selectedTour.code}] ` : ''}
              {selectedTour?.title || tourId}
            </span>
            <button
              type="button"
              onClick={onClearTourFilter}
              className="btn btn-link p-0 border-0 d-inline-flex ms-1"
              aria-label="Bỏ lọc theo tour"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </StatusBadge>
        </div>
      )}

      {/* Nút lọc mức sao */}
      <div className="d-flex flex-wrap align-items-center gap-2">
        <span className="small fw-semibold text-secondary me-1">Mức sao:</span>
        <button
          type="button"
          className={`btn btn-sm ${rating === null ? 'btn-primary' : 'btn-outline-secondary'}`}
          onClick={() => onRatingChange(null)}
        >
          Tất cả ({totalReviews})
        </button>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = stats?.distribution?.[star] || 0;
          const isActive = rating === star;
          return (
            <button
              key={star}
              type="button"
              className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => onRatingChange(star)}
            >
              {star} sao ({count})
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ReviewFilters;
