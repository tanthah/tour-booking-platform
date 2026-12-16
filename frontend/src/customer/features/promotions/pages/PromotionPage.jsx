import { useState, useEffect, useCallback } from 'react';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { Flame, Percent, ArrowUpRight, ArrowDownRight, Gift, Tag } from 'lucide-react';
import TourCard from '../../tours/components/TourCard';
import CouponSection from '../components/CouponSection';
import promotionsApi from '../api/promotions.api';
import axiosClient from '../../../shared/lib/api-client';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import StatusBadge from '../../../shared/components/StatusBadge';
import LoadingState from '../../../shared/components/LoadingState';
import EmptyState from '../../../shared/components/EmptyState';
import ErrorState from '../../../shared/components/ErrorState';
import '../../../styles/tour.css';

const PROMOTION_TOURS_PAGE_SIZE = 8;
const DEFAULT_PROMOTION_BANNER_URL =
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1600&auto=format&fit=crop';

/**
 * PromotionPage Component - Trang danh sách các Tour Ưu Đãi & Khuyến Mãi
 * Tải dữ liệu từ Backend API (/api/tours/public) và lọc các tour giảm giá, flash sale
 */
const PromotionPage = () => {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [activeSort, setActiveSort] = useState('discount_desc');
  const [visibleCount, setVisibleCount] = useState(PROMOTION_TOURS_PAGE_SIZE);
  const [bannerImageUrl, setBannerImageUrl] = useState('');

  // Lấy dữ liệu tour từ API backend giữ nguyên
  const fetchPromotionTours = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Gọi API danh sách public của Backend
      const res = await axiosClient.get('/tours/public', {
        params: {
          limit: 100,
          sort: 'newest',
        },
      });

      const allTours = res?.data?.tours || [];
      setTours(allTours);
      setVisibleCount(PROMOTION_TOURS_PAGE_SIZE);
    } catch (err) {
      console.error('Lỗi khi tải danh sách tour ưu đãi:', err);
      setError('Không thể tải danh sách ưu đãi. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPromotionTours();
  }, [fetchPromotionTours]);

  useEffect(() => {
    let active = true;
    promotionsApi.getPublicPromotionBanner().then((banner) => {
      if (!active) return;
      setBannerImageUrl(banner?.image_url?.trim() || DEFAULT_PROMOTION_BANNER_URL);
    });
    return () => {
      active = false;
    };
  }, []);

  // Lọc và sắp xếp các tour ưu đãi
  const filteredTours = tours
    .filter((tour) => {
      // Ưu tiên tour có giảm giá hoặc flash sale
      const hasDiscount = (tour.discount_percent && tour.discount_percent > 0) || tour.is_flash_sale;
      // Nếu tour không có discount_percent, vẫn hiển thị nếu danh sách ít để khách hàng có tour xem
      const matchesDiscount = hasDiscount || tours.length <= 6;

      if (!matchesDiscount) return false;

      if (activeCategory === 'DOMESTIC') {
        return tour.category === 'DOMESTIC';
      }
      if (activeCategory === 'INTERNATIONAL') {
        return tour.category === 'INTERNATIONAL';
      }
      return true;
    })
    .sort((a, b) => {
      const discountA = a.discount_percent || 0;
      const discountB = b.discount_percent || 0;
      const priceA = a.sale_price || a.price || 0;
      const priceB = b.sale_price || b.price || 0;

      if (activeSort === 'discount_desc') {
        return discountB - discountA;
      }
      if (activeSort === 'price_asc') {
        return priceA - priceB;
      }
      if (activeSort === 'price_desc') {
        return priceB - priceA;
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  const visibleTours = filteredTours.slice(0, visibleCount);
  const remainingToursCount = filteredTours.length - visibleTours.length;

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setVisibleCount(PROMOTION_TOURS_PAGE_SIZE);
  };

  const handleSortChange = (sortKey) => {
    setActiveSort(sortKey);
    setVisibleCount(PROMOTION_TOURS_PAGE_SIZE);
  };

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + PROMOTION_TOURS_PAGE_SIZE);
  };

  return (
    <div style={{ backgroundColor: 'var(--cust-bg-page)', minHeight: '100vh', paddingTop: '16px', paddingBottom: '70px' }}>
      <CustomerBreadcrumb boxed items={[{ label: 'Ưu đãi' }]} />

      {/* 1. Header Banner */}
      <section
        className="customer-boxed-banner customer-page-hero-banner text-center"
        style={{
          backgroundImage: bannerImageUrl ? `url('${bannerImageUrl}')` : undefined,
        }}
      >
        <div className="customer-page-hero-banner__overlay" aria-hidden="true" />
        <Container className="position-relative" style={{ zIndex: 2 }}>
          <div className="d-flex justify-content-center mb-2">
            <StatusBadge tone="primary" icon={<Flame size={14} aria-hidden="true" />}>
              Khuyến mãi nổi bật
            </StatusBadge>
          </div>
          <h1 className="tour-page-banner-title">Chương trình ưu đãi đặc biệt</h1>
        </Container>
      </section>

      {/* 2. Main Content */}
      <Container className="mt-5">
        {/* Phần 1: Kho Mã Giảm Giá Đặc Quyền (Coupon) */}
        <CouponSection />

        {/* Phần 2: Danh Sách Tour Khuyến Mãi */}
        <div id="promotion-tours-section" className="pt-2">
          <div className="d-flex align-items-center gap-2 mb-3">
            <Tag size={22} color="var(--cust-primary)" aria-hidden="true" />
            <h2 className="fw-bold mb-0" style={{ fontSize: '1.5rem', color: 'var(--cust-text)' }}>
              Tour đang giảm giá
            </h2>
          </div>

          {/* Bộ lọc Danh mục & Sắp xếp */}
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4 pb-3 border-bottom">
            {/* Tabs danh mục */}
            <div className="d-flex flex-wrap gap-2">
              <Button
                variant={activeCategory === 'ALL' ? 'primary' : 'outline-secondary'}
                size="sm"
                className="fw-semibold"
                onClick={() => handleCategoryChange('ALL')}
              >
                Tất cả ưu đãi ({tours.length})
              </Button>
              <Button
                variant={activeCategory === 'DOMESTIC' ? 'primary' : 'outline-secondary'}
                size="sm"
                className="fw-semibold"
                onClick={() => handleCategoryChange('DOMESTIC')}
              >
                Tour trong nước
              </Button>
              <Button
                variant={activeCategory === 'INTERNATIONAL' ? 'primary' : 'outline-secondary'}
                size="sm"
                className="fw-semibold"
                onClick={() => handleCategoryChange('INTERNATIONAL')}
              >
                Tour nước ngoài
              </Button>
            </div>

            {/* Sắp xếp */}
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--cust-text-secondary)', whiteSpace: 'nowrap' }}>
                Sắp xếp theo:
              </span>
              <div className="d-flex gap-1 flex-wrap">
                <button
                  type="button"
                  className={`tour-sort-btn d-inline-flex align-items-center gap-1 ${activeSort === 'discount_desc' ? 'active' : ''}`}
                  onClick={() => handleSortChange('discount_desc')}
                >
                  <Percent size={13} aria-hidden="true" />
                  <span>Giảm nhiều nhất</span>
                </button>
                <button
                  type="button"
                  className={`tour-sort-btn d-inline-flex align-items-center gap-1 ${activeSort === 'price_asc' ? 'active' : ''}`}
                  onClick={() => handleSortChange('price_asc')}
                >
                  <ArrowUpRight size={13} aria-hidden="true" />
                  <span>Giá tăng dần</span>
                </button>
                <button
                  type="button"
                  className={`tour-sort-btn d-inline-flex align-items-center gap-1 ${activeSort === 'price_desc' ? 'active' : ''}`}
                  onClick={() => handleSortChange('price_desc')}
                >
                  <ArrowDownRight size={13} aria-hidden="true" />
                  <span>Giá giảm dần</span>
                </button>
              </div>
            </div>
          </div>

          {/* Danh sách Tour Ưu Đãi */}
          {loading ? (
            <LoadingState message="Đang tìm các tour ưu đãi tốt nhất cho bạn..." />
          ) : error ? (
            <ErrorState title="Không thể tải danh sách ưu đãi" message={error} onRetry={fetchPromotionTours} />
          ) : filteredTours.length > 0 ? (
            <>
              <Row className="gy-4">
                {visibleTours.map((tour) => (
                  <Col key={tour._id || tour.id} lg={3} md={6} xs={12}>
                    <TourCard tour={tour} />
                  </Col>
                ))}
              </Row>

              {remainingToursCount > 0 && (
                <div className="tour-load-more-wrap">
                  <button
                    type="button"
                    className="tour-load-more-btn"
                    onClick={handleLoadMore}
                  >
                    <span>Xem thêm tour</span>
                    <span className="tour-load-more-count">
                      (còn {remainingToursCount} tour)
                    </span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              icon={<Gift size={40} />}
              title="Hiện chưa có tour ưu đãi phù hợp"
              description="Vui lòng chọn danh mục khác hoặc quay lại sau để cập nhật những ưu đãi mới nhất."
              actionLabel="Xem tất cả tour du lịch"
              actionTo="/tours"
            />
          )}
        </div>
      </Container>
    </div>
  );
};

export default PromotionPage;
