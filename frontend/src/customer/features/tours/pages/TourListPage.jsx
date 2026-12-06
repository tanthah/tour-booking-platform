import { useState, useEffect, useCallback } from 'react';
import { Container, Row, Col, Form, Button, Spinner } from 'react-bootstrap';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  Home,
  SlidersHorizontal,
  Filter,
  ChevronUp,
  ChevronDown,
  Flame,
  TrendingUp,
  Calendar,
  Briefcase,
} from 'lucide-react';
import TourCard from '../components/TourCard';
import toursApi from '../api/tours.api';
import domesticBanner from '../../../assets/banner_tour_viet_nam.png';
import worldBanner from '../../../assets/banner_tour_world.png';
import '../../../styles/tour.css';

/**
 * TourListPage Component - Trang Danh sách Tour (Tour Trong Nước / Nước Ngoài / Tất cả)
 * Hỗ trợ lọc kết hợp departure_date, khoảng giá, từ khóa an toàn, phân trang hiển thị thêm 12 tour và sắp xếp popular/giá/ngày.
 */
const TourListPage = ({ categoryType }) => {
  const location = useLocation();
  const { region } = useParams();
  const [searchParams] = useSearchParams();
  const categoryIdParam = searchParams.get('category_id') || '';
  const initialSearch = searchParams.get('search') || '';
  const initialDate = searchParams.get('departure_date') || '';

  const isAll = categoryType === 'all' || location.pathname === '/tours';
  const isDomestic = !isAll && (categoryType === 'domestic' || location.pathname.includes('trong-nuoc'));
  const categoryEnum = isAll ? undefined : (isDomestic ? 'DOMESTIC' : 'INTERNATIONAL');
  const pageTitle = isAll ? 'Tất Cả Các Tour' : (isDomestic ? 'Tour Trong Nước' : 'Tour Nước Ngoài');

  const [destination, setDestination] = useState(initialSearch);
  const [departureDate, setDepartureDate] = useState(initialDate);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [babies, setBabies] = useState(0);
  const [priceRange, setPriceRange] = useState('');
  const [activeSort, setActiveSort] = useState('newest');

  useEffect(() => {
    setDestination(searchParams.get('search') || '');
    setDepartureDate(searchParams.get('departure_date') || '');
  }, [searchParams]);

  const [tours, setTours] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const buildQueryParams = useCallback(
    (targetPage) => {
      const params = {
        sort: activeSort,
        page: targetPage,
        limit: 12,
      };
      if (categoryIdParam) {
        params.category_id = categoryIdParam;
      } else if (region) {
        params.category_slug = region;
      } else if (categoryEnum) {
        params.category = categoryEnum;
      }

      if (destination) params.search = destination;
      if (departureDate) params.departure_date = departureDate;

      if (priceRange === 'under-5') {
        params.max_price = 5000000;
      } else if (priceRange === '5-10') {
        params.min_price = 5000000;
        params.max_price = 10000000;
      } else if (priceRange === 'above-10') {
        params.min_price = 10000000;
      }
      return params;
    },
    [categoryIdParam, region, categoryEnum, activeSort, destination, departureDate, priceRange]
  );

  const fetchTours = useCallback(
    async (targetPage = 1, append = false) => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }
        const res = await toursApi.getPublishedTours(buildQueryParams(targetPage));
        if (res?.success) {
          const incoming = res.data.tours || [];
          if (append) {
            setTours((prev) => {
              const seen = new Set(prev.map((item) => String(item._id || item.id)));
              const uniqueNew = incoming.filter((item) => !seen.has(String(item._id || item.id)));
              return [...prev, ...uniqueNew];
            });
          } else {
            setTours(incoming);
          }
          setTotalCount(res.data.pagination?.total || 0);
          setTotalPages(res.data.pagination?.totalPages || 1);
          setPage(targetPage);
        }
      } catch (err) {
        console.error('Lỗi khi tải danh sách tour:', err);
      } finally {
        if (append) {
          setLoadingMore(false);
        } else {
          setLoading(false);
        }
      }
    },
    [buildQueryParams]
  );

  useEffect(() => {
    fetchTours(1, false);
  }, [fetchTours]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    fetchTours(1, false);
  };

  const handleLoadMore = () => {
    if (loading || loadingMore || page >= totalPages || tours.length >= totalCount) return;
    fetchTours(page + 1, true);
  };

  const bannerImage = isDomestic ? domesticBanner : worldBanner;

  return (
    <div className="tour-list-page">
      <div className="tour-detail-breadcrumb-wrap">
        <div className="tour-breadcrumb-clean">
          <Link to="/" className="d-inline-flex align-items-center gap-1">
            <Home size={13} />
            <span>Trang Chủ</span>
          </Link>
          <span className="mx-2 text-muted">/</span>
          <span className="text-dark fw-semibold">{pageTitle}</span>
        </div>
      </div>

      <section className="tour-page-banner">
        <img src={bannerImage} alt={pageTitle} className="tour-page-banner-img" />
        <div className="tour-list-banner-overlay" aria-hidden="true" />
      </section>

      <Container>
        <Row className="gy-4">
          <Col lg={3} md={4} xs={12}>
            <div className="tour-filter-card">
              <div className="tour-filter-title">
                <span className="tour-filter-title-left">
                  <span className="tour-filter-icon-badge">
                    <Briefcase size={17} />
                  </span>
                  <span>Bộ Lọc</span>
                </span>
                <SlidersHorizontal size={17} />
              </div>

              <Form onSubmit={handleApplyFilter}>
                <Form.Group className="mb-3">
                  <Form.Label className="tour-filter-label">Điểm đến</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Nhập địa danh hoặc tên tour..."
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="tour-filter-input"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="tour-filter-label">Ngày khởi hành</Form.Label>
                  <Form.Control
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="tour-filter-input"
                  />
                </Form.Group>

                <div className="mb-3">
                  <div className="tour-filter-label mb-2">Số Lượng Hành Khách</div>
                  <div className="tour-filter-passenger-row">
                    <span>Người lớn:</span>
                    <Form.Control
                      type="number"
                      min="1"
                      max="20"
                      value={adults}
                      onChange={(e) => setAdults(Number(e.target.value))}
                      className="tour-filter-pax-input"
                    />
                  </div>
                  <div className="tour-filter-passenger-row">
                    <span>Trẻ em:</span>
                    <Form.Control
                      type="number"
                      min="0"
                      max="10"
                      value={children}
                      onChange={(e) => setChildren(Number(e.target.value))}
                      className="tour-filter-pax-input"
                    />
                  </div>
                  <div className="tour-filter-passenger-row">
                    <span>Em bé:</span>
                    <Form.Control
                      type="number"
                      min="0"
                      max="10"
                      value={babies}
                      onChange={(e) => setBabies(Number(e.target.value))}
                      className="tour-filter-pax-input"
                    />
                  </div>
                </div>

                <Form.Group className="mb-3">
                  <Form.Label className="tour-filter-label">Mức giá</Form.Label>
                  <Form.Select
                    value={priceRange}
                    onChange={(e) => setPriceRange(e.target.value)}
                    className="tour-filter-select"
                  >
                    <option value="">-- Chọn khoảng giá --</option>
                    <option value="under-5">Dưới 5.000.000đ</option>
                    <option value="5-10">Từ 5.000.000đ - 10.000.000đ</option>
                    <option value="above-10">Trên 10.000.000đ</option>
                  </Form.Select>
                </Form.Group>

                <Button type="submit" className="tour-filter-btn-apply d-flex justify-content-center align-items-center">
                  <Filter size={15} />
                  <span>Áp Dụng</span>
                </Button>
              </Form>
            </div>
          </Col>

          <Col lg={9} md={8} xs={12}>
            <div className="tour-list-header">
              <h2 className="tour-list-heading">{pageTitle}</h2>
              <p className="tour-list-subtitle">
                {isAll
                  ? 'Khám phá tất cả các hành trình du lịch trong nước và quốc tế hấp dẫn với dịch vụ tiêu chuẩn tốt nhất từ TourGo.'
                  : isDomestic
                    ? 'Khám phá những danh lam thắng cảnh tuyệt sắc của đất nước cùng các tour hấp dẫn nhất!'
                    : 'Du lịch Châu Á & Thế Giới: Trải nghiệm những nền văn hóa độc đáo, công trình kiến trúc kỳ vĩ và cảnh quan ngoạn mục năm châu.'}
              </p>
            </div>

            <div className="tour-sort-bar">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="tour-sort-label">Sắp xếp :</span>
                <button
                  type="button"
                  className={`tour-sort-btn ${activeSort === 'popular' ? 'active' : ''}`}
                  onClick={() => setActiveSort('popular')}
                >
                  <span>Phổ biến nhất</span>
                  <TrendingUp size={14} style={{ color: '#ea580c' }} />
                </button>
                <button
                  type="button"
                  className={`tour-sort-btn ${activeSort === 'price_asc' ? 'active' : ''}`}
                  onClick={() => setActiveSort('price_asc')}
                >
                  <span>Giá tăng dần</span>
                  <ChevronUp size={14} />
                </button>
                <button
                  type="button"
                  className={`tour-sort-btn ${activeSort === 'price_desc' ? 'active' : ''}`}
                  onClick={() => setActiveSort('price_desc')}
                >
                  <span>Giá giảm dần</span>
                  <ChevronDown size={14} />
                </button>
                <button
                  type="button"
                  className={`tour-sort-btn ${activeSort === 'newest' ? 'active' : ''}`}
                  onClick={() => setActiveSort('newest')}
                >
                  <span>Mới nhất</span>
                  <Flame size={14} style={{ color: '#f97316' }} />
                </button>
                <button
                  type="button"
                  className={`tour-sort-btn ${activeSort === 'departure_date_asc' ? 'active' : ''}`}
                  onClick={() => setActiveSort('departure_date_asc')}
                >
                  <span>Khởi hành sớm</span>
                  <Calendar size={14} style={{ color: '#0284c7' }} />
                </button>
              </div>

              <div className="tour-total-count">
                Tất cả: <strong>{totalCount} Tour</strong>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" variant="warning" />
              </div>
            ) : tours.length > 0 ? (
              <>
                <Row className="gy-4">
                  {tours.map((tour) => (
                    <Col key={tour._id || tour.id} lg={4} sm={6} xs={12}>
                      <TourCard tour={tour} />
                    </Col>
                  ))}
                </Row>

                {tours.length < totalCount && page < totalPages && (
                  <div className="tour-load-more-wrap">
                    <button
                      type="button"
                      className="tour-load-more-btn"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                    >
                      {loadingMore ? (
                        <>
                          <Spinner animation="border" size="sm" />
                          <span>Đang tải thêm...</span>
                        </>
                      ) : (
                        <>
                          <span>Hiển thị thêm</span>
                          <span className="tour-load-more-count">
                            (còn {totalCount - tours.length} tour)
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-5 text-muted">
                Không tìm thấy tour phù hợp với tiêu chí lọc.
              </div>
            )}
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default TourListPage;
