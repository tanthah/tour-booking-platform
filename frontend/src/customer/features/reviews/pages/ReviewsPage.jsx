import { useState, useEffect, useCallback } from 'react';
import { Container } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { Home } from 'lucide-react';
import reviewService from '../api/reviews.api';
import ReviewOverview from '../components/ReviewOverview';
import ReviewFilters from '../components/ReviewFilters';
import ReviewCard from '../components/ReviewCard';
import ReviewPagination from '../components/ReviewPagination';
import {
  ReviewLoadingSkeleton,
  ReviewEmptyState,
  ReviewErrorState,
} from '../components/ReviewStates';
import '../styles/review.css';

const PAGE_LIMIT = 10;
const VALID_SORTS = ['newest', 'highest', 'lowest'];

const parsePositiveInt = (val, fallback) => {
  const num = Number(val);
  return Number.isInteger(num) && num >= 1 ? num : fallback;
};

const parseRating = (val) => {
  const num = Number(val);
  return Number.isInteger(num) && num >= 1 && num <= 5 ? num : null;
};

/**
 * Trang công khai /reviews — Xem tất cả đánh giá tour toàn hệ thống
 * Đồng bộ hoàn toàn state (page, rating, sort, search, tourId) với URL query string
 */
const ReviewsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parsePositiveInt(searchParams.get('page'), 1);
  const rating = parseRating(searchParams.get('rating'));
  const rawSort = searchParams.get('sort') || 'newest';
  const sort = VALID_SORTS.includes(rawSort) ? rawSort : 'newest';
  const urlSearch = (searchParams.get('search') || '').slice(0, 100);
  const tourId = (searchParams.get('tourId') || '').trim();

  // Lưu draft gắn với urlSearch hiện tại để đồng bộ Back/Forward mà không cần setState trong effect
  const [searchDraft, setSearchDraft] = useState({ base: urlSearch, value: urlSearch });
  const searchInput = searchDraft.base === urlSearch ? searchDraft.value : urlSearch;
  const setSearchInput = useCallback(
    (nextVal) => setSearchDraft({ base: urlSearch, value: nextVal }),
    [urlSearch]
  );

  const [retryTick, setRetryTick] = useState(0);
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [selectedTour, setSelectedTour] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    totalItems: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Đặt tiêu đề trang phù hợp (DEC-12)
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Đánh giá từ khách hàng | TourGo';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const updateQueryParams = useCallback(
    (patch, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(patch).forEach(([key, value]) => {
        if (value === null || value === undefined || value === '') {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      });
      if (resetPage) {
        next.delete('page');
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  // Debounce từ khóa tìm kiếm 400ms trước khi cập nhật URL & gọi API
  useEffect(() => {
    const trimmedInput = searchInput.trim().slice(0, 100);
    if (trimmedInput === urlSearch.trim()) return undefined;

    const timer = setTimeout(() => {
      updateQueryParams({ search: trimmedInput || null }, true);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, updateQueryParams]);

  useEffect(() => {
    let active = true;

    const loadPublicReviews = async () => {
      try {
        setLoading(true);
        setErrorMsg('');

        const res = await reviewService.getPublicReviews({
          page,
          limit: PAGE_LIMIT,
          rating,
          sort,
          search: urlSearch,
          tourId: tourId || undefined,
          includeStats: true,
        });

        if (!active) return;

        const data = res?.data || {};
        setItems(Array.isArray(data.items) ? data.items : []);
        if (data.stats) setStats(data.stats);
        setSelectedTour(data.selectedTour || null);
        if (data.pagination) setPagination(data.pagination);
      } catch (err) {
        if (!active) return;
        setErrorMsg(err?.message || 'Không thể tải danh sách đánh giá.');
        setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPublicReviews();
    return () => {
      active = false;
    };
  }, [page, rating, sort, urlSearch, tourId, retryTick]);

  const hasActiveFilters = Boolean(rating !== null || urlSearch || tourId || sort !== 'newest');

  const handleResetAll = () => {
    setSearchDraft({ base: '', value: '' });
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="reviews-page">
      <Container>
        {/* Breadcrumb */}
        <nav aria-label="breadcrumb" className="mb-3 small text-muted d-flex align-items-center gap-2">
          <Link to="/" className="text-decoration-none text-muted d-inline-flex align-items-center gap-1">
            <Home size={13} />
            <span>Trang Chủ</span>
          </Link>
          <span>/</span>
          <span className="text-dark fw-semibold">Đánh giá từ khách hàng</span>
        </nav>

        {/* A. Tiêu đề trang */}
        <header className="reviews-hero">
          <h1 className="reviews-hero-title">Đánh giá từ khách hàng</h1>
          <p className="reviews-hero-subtitle">
            Khám phá trải nghiệm thực tế của du khách trên mọi hành trình cùng TourGo.
          </p>
        </header>

        {/* B. Thống kê tổng quan */}
        <ReviewOverview
          stats={stats}
          activeRating={rating}
          onSelectRating={(star) => updateQueryParams({ rating: star }, true)}
          selectedTour={selectedTour}
          searchQuery={urlSearch}
        />

        {/* C, D, E. Tìm kiếm, Lọc sao, Sắp xếp */}
        <ReviewFilters
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          onClearSearch={() => {
            setSearchInput('');
            updateQueryParams({ search: null }, true);
          }}
          rating={rating}
          onRatingChange={(star) => updateQueryParams({ rating: star }, true)}
          sort={sort}
          onSortChange={(nextSort) => updateQueryParams({ sort: nextSort === 'newest' ? null : nextSort }, true)}
          stats={stats}
          selectedTour={selectedTour}
          tourId={tourId}
          onClearTourFilter={() => updateQueryParams({ tourId: null }, true)}
          hasActiveFilters={hasActiveFilters}
          onResetAll={handleResetAll}
        />

        {/* F & G. Danh sách đánh giá */}
        {loading ? (
          <ReviewLoadingSkeleton count={4} />
        ) : errorMsg ? (
          <ReviewErrorState message={errorMsg} onRetry={() => setRetryTick((t) => t + 1)} />
        ) : items.length === 0 ? (
          <ReviewEmptyState hasActiveFilters={hasActiveFilters} onResetFilters={handleResetAll} />
        ) : (
          <>
            <div className="d-flex flex-column gap-3">
              {items.map((review) => (
                <ReviewCard key={review._id} review={review} />
              ))}
            </div>

            {/* H. Phân trang */}
            <ReviewPagination
              pagination={pagination}
              onPageChange={(nextPage) => updateQueryParams({ page: nextPage === 1 ? null : nextPage }, false)}
            />
          </>
        )}
      </Container>
    </div>
  );
};

export default ReviewsPage;
