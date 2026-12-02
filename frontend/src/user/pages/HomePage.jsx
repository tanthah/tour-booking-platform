import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Container, Row, Col, Form, Button, Spinner } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Gift,
  Globe,
  Headphones,
  Landmark,
  MapPin,
  Newspaper,
  Plane,
  ShieldCheck,
  Star,
  Sun,
} from 'lucide-react';
import TourCard from '../modules/tours/components/TourCard';
import axiosClient from '../config/axiosClient';
import '../assets/styles/home.css';

const DEFAULT_BANNERS = [
  {
    _id: 'default-banner',
    image_url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1600&auto=format&fit=crop',
  },
];

const DESTINATION_ICONS = [Compass, Landmark, Plane, Building2, Sun, Globe];

/**
 * Xác định đường dẫn điều hướng khi người dùng click vào thẻ điểm đến
 */
function buildDestinationTargetUrl(item) {
  if (!item) return '/tours';

  if (item.link_type === 'CATEGORY') {
    const cat = item.category_ref;
    if (!cat || typeof cat !== 'object') return '/tours';
    const code = cat.code?.toUpperCase();
    const parentCode = cat.parent_id?.code?.toUpperCase();

    if (code === 'DOMESTIC') return '/tour-trong-nuoc';
    if (code === 'INTERNATIONAL') return '/tour-nuoc-ngoai';
    if (parentCode === 'DOMESTIC') return `/tour-trong-nuoc/${cat.slug}?category_id=${cat._id}`;
    if (parentCode === 'INTERNATIONAL') return `/tour-nuoc-ngoai/${cat.slug}?category_id=${cat._id}`;
    return `/tours?category_id=${cat._id}`;
  }

  if (item.link_type === 'DESTINATION') {
    return `/tours?search=${encodeURIComponent(item.link_value || '')}`;
  }

  return item.link_value || '/tours';
}

const TRUST_FEATURES = [
  {
    key: 'reputation',
    title: 'Uy tín hàng đầu',
    description: 'Hàng nghìn khách hàng đã tin tưởng và lựa chọn TourGo',
    Icon: ShieldCheck,
  },
  {
    key: 'safety',
    title: 'An toàn tuyệt đối',
    description: 'Đối tác uy tín, dịch vụ chất lượng, đảm bảo hành trình an toàn',
    Icon: BadgeCheck,
  },
  {
    key: 'support',
    title: 'Hỗ trợ 24/7',
    description: 'Đội ngũ tư vấn chuyên nghiệp, sẵn sàng hỗ trợ mọi lúc',
    Icon: Headphones,
  },
];

const SectionHeader = ({ icon, iconTone = 'orange', title, subtitle, viewAllTo, viewAllLabel = 'Xem tất cả' }) => (
  <div className="home-section-header">
    <div className="home-section-header-left">
      <div className={`home-section-icon is-${iconTone}`}>
        {icon}
      </div>
      <div>
        <h2 className="home-section-title">{title}</h2>
        {subtitle && <p className="home-section-subtitle">{subtitle}</p>}
      </div>
    </div>
    {viewAllTo && (
      <Link to={viewAllTo} className="home-section-view-all">
        <span>{viewAllLabel}</span>
        <ArrowRight size={15} />
      </Link>
    )}
  </div>
);

/**
 * HomePage Component - Giao diện Trang Chủ nền tảng Đặt Tour Du Lịch
 * Tải dữ liệu thật từ Backend API (/api/tours/public, /api/articles/featured)
 */
const HomePage = () => {
  const navigate = useNavigate();
  const [destination, setDestination] = useState('');
  const [guests, setGuests] = useState('1');
  const [departureDate, setDepartureDate] = useState('');

  const [banners, setBanners] = useState([]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isBannerHovered, setIsBannerHovered] = useState(false);
  const [featuredDestinations, setFeaturedDestinations] = useState([]);
  const destTrackRef = useRef(null);
  const [destScrollState, setDestScrollState] = useState({ canPrev: false, canNext: false });

  const [domesticTours, setDomesticTours] = useState([]);
  const [internationalTours, setInternationalTours] = useState([]);
  const [featuredArticles, setFeaturedArticles] = useState([]);
  const [latestReviews, setLatestReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tải banner, điểm đến, danh sách tour, tin tức và đánh giá mới nhất từ Backend API
  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        setLoading(true);
        const [bannersRes, destinationsRes, domesticRes, intlRes, articlesRes, reviewsRes] = await Promise.all([
          axiosClient.get('/home-banners/public').catch(() => null),
          axiosClient.get('/featured-destinations/public').catch(() => null),
          axiosClient.get('/tours/public', { params: { category: 'DOMESTIC', limit: 8 } }),
          axiosClient.get('/tours/public', { params: { category: 'INTERNATIONAL', limit: 8 } }),
          axiosClient.get('/articles/featured', { params: { limit: 4 } }),
          axiosClient.get('/reviews/public', { params: { limit: 3 } }).catch(() => null),
        ]);

        const bannerList = Array.isArray(bannersRes?.data) ? bannersRes.data : [];
        const destinationList = Array.isArray(destinationsRes?.data) ? destinationsRes.data : [];
        const domesticList = domesticRes?.data?.tours || [];
        const intlList = intlRes?.data?.tours || [];
        const articleList = Array.isArray(articlesRes?.data)
          ? articlesRes.data
          : (articlesRes?.data?.articles || []);
        const reviewList = Array.isArray(reviewsRes?.data?.items)
          ? reviewsRes.data.items
          : (Array.isArray(reviewsRes?.data) ? reviewsRes.data : []);

        setBanners(bannerList);
        setFeaturedDestinations(destinationList);
        setDomesticTours(domesticList);
        setInternationalTours(intlList);
        setFeaturedArticles(articleList);
        setLatestReviews(reviewList);
      } catch (err) {
        console.error('Lỗi tải dữ liệu trang chủ:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  const activeBanners = useMemo(
    () => (banners.length > 0 ? banners.slice(0, 8) : DEFAULT_BANNERS),
    [banners]
  );

  // Tự động lướt banner sau mỗi 5 giây (tạm dừng khi rê chuột vào)
  useEffect(() => {
    if (activeBanners.length <= 1 || isBannerHovered) return undefined;

    const timer = setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % activeBanners.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [activeBanners.length, isBannerHovered]);

  const safeSlideIndex = activeSlideIndex % activeBanners.length;

  const destinationCards = useMemo(
    () =>
      featuredDestinations.slice(0, 10).map((item, idx) => ({
        key: item._id || idx,
        title: item.title,
        subtitle: item.subtitle,
        to: buildDestinationTargetUrl(item),
        image: item.image_url,
        Icon: DESTINATION_ICONS[idx % DESTINATION_ICONS.length],
      })),
    [featuredDestinations]
  );

  // Kiểm tra khả năng cuộn trái/phải của thanh điểm đến
  const updateDestScrollState = useCallback(() => {
    const el = destTrackRef.current;
    if (!el) {
      setDestScrollState({ canPrev: false, canNext: false });
      return;
    }
    const canPrev = el.scrollLeft > 4;
    const canNext = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setDestScrollState((prev) =>
      prev.canPrev === canPrev && prev.canNext === canNext ? prev : { canPrev, canNext }
    );
  }, []);

  useEffect(() => {
    const rafId = requestAnimationFrame(updateDestScrollState);
    window.addEventListener('resize', updateDestScrollState);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateDestScrollState);
    };
  }, [destinationCards.length, updateDestScrollState]);

  const handleScrollDestinations = (direction) => {
    const el = destTrackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.6));
    el.scrollBy({
      left: direction === 'prev' ? -step : step,
      behavior: 'smooth',
    });
  };

  // 03. Tour nổi bật (4 thẻ)
  const featuredTours = useMemo(() => {
    const combined = [...domesticTours, ...internationalTours];
    const unique = Array.from(new Map(combined.map((t) => [t._id || t.id, t])).values());
    const hotFirst = unique.sort((a, b) => Number(Boolean(b.is_hot)) - Number(Boolean(a.is_hot)));
    return hotFirst.slice(0, 4);
  }, [domesticTours, internationalTours]);

  // 04. Ưu đãi đặc biệt (2 thẻ ngang nổi bật)
  const promoTours = useMemo(() => {
    const combined = [...domesticTours, ...internationalTours];
    const unique = Array.from(new Map(combined.map((t) => [t._id || t.id, t])).values());
    const discounted = unique.filter(
      (t) =>
        (typeof t.discount_percent === 'number' && t.discount_percent > 0) ||
        t.is_flash_sale ||
        (typeof t.original_price === 'number' && typeof t.sale_price === 'number' && t.sale_price < t.original_price)
    );
    return (discounted.length > 0 ? discounted : unique).slice(0, 2);
  }, [domesticTours, internationalTours]);

  const handleSearch = (e) => {
    e.preventDefault();
    const query = new URLSearchParams();
    if (destination) query.append('search', destination);
    if (departureDate) query.append('departure_date', departureDate);
    const qs = query.toString();
    navigate(qs ? `/tours?${qs}` : '/tours');
  };

  const handlePrevSlide = () => {
    setActiveSlideIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  const handleNextSlide = () => {
    setActiveSlideIndex((prev) => (prev + 1) % activeBanners.length);
  };

  return (
    <div className="home-page-wrapper">
      {/* Floating Social Bar */}
      <div className="floating-social-bar d-none d-md-flex">
        <a href="https://facebook.com" target="_blank" rel="noreferrer" className="floating-social-btn" title="Facebook">
          <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
        </a>
        <a href="https://whatsapp.com" target="_blank" rel="noreferrer" className="floating-social-btn" title="WhatsApp">
          <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.979-.276-.1-.476-.15-.676.15-.2.301-.776.979-.952 1.18-.176.2-.351.226-.652.075-.3-.15-1.267-.467-2.413-1.488-.893-.795-1.496-1.777-1.671-2.078-.176-.301-.019-.464.132-.614.135-.135.301-.351.451-.526.15-.176.2-.301.301-.502.1-.2.05-.376-.025-.526-.075-.15-.676-1.63-.927-2.233-.245-.587-.494-.508-.676-.517-.175-.01-.376-.01-.577-.01-.2 0-.526.075-.802.376-.276.301-1.053 1.029-1.053 2.508 0 1.479 1.078 2.908 1.229 3.109.15.2 2.122 3.24 5.14 4.544.718.31 1.279.496 1.716.634.721.23 1.378.197 1.897.12.578-.087 1.78-.727 2.03-1.43.25-.703.25-1.305.176-1.43-.075-.126-.276-.201-.577-.352z" /></svg>
        </a>
        <a href="https://youtube.com" target="_blank" rel="noreferrer" className="floating-social-btn" title="YouTube">
          <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" /></svg>
        </a>
      </div>

      {/* 01. Banner Carousel & Tìm kiếm Tour */}
      <section
        className="hero-section"
        onMouseEnter={() => setIsBannerHovered(true)}
        onMouseLeave={() => setIsBannerHovered(false)}
      >
        {/* Các slide ảnh nền trình chiếu tự động */}
        <div className="hero-slides-layer" aria-hidden="true">
          {activeBanners.map((banner, index) => (
            <div
              key={banner._id || index}
              className={`hero-slide-item ${index === safeSlideIndex ? 'is-active' : ''}`}
              style={{ backgroundImage: `url('${banner.image_url}')` }}
            />
          ))}
        </div>

        {/* Nút điều hướng trái/phải khi có nhiều hơn 1 banner */}
        {activeBanners.length > 1 && (
          <>
            <button
              type="button"
              className="hero-carousel-arrow is-prev"
              onClick={handlePrevSlide}
              aria-label="Banner trước"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className="hero-carousel-arrow is-next"
              onClick={handleNextSlide}
              aria-label="Banner tiếp theo"
            >
              <ChevronRight size={22} />
            </button>
          </>
        )}

        <Container className="hero-content-container">
          <div className="hero-content-inner text-center">
            {/* Dots điều hướng carousel */}
            {activeBanners.length > 1 && (
              <div className="hero-top-area">
                <div
                  className="hero-carousel-dots"
                  role="tablist"
                  aria-label="Chọn ảnh banner"
                >
                  {activeBanners.map((banner, idx) => (
                    <button
                      key={banner._id || idx}
                      type="button"
                      className={`hero-carousel-dot ${idx === safeSlideIndex ? 'is-active' : ''}`}
                      onClick={() => setActiveSlideIndex(idx)}
                      aria-label={`Banner ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Widget Tìm Kiếm Tour (nằm sát mép dưới banner) */}
            <div className="hero-search-box">
              <Form onSubmit={handleSearch}>
                <Row className="gy-2">
                  <Col xs={12}>
                    <Form.Control
                      type="text"
                      placeholder="📍 Bạn muốn đi đâu? (Hà Nội, Hạ Long, Đà Nẵng, Phú Quốc, Bangkok...)"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="hero-search-input"
                    />
                  </Col>

                  <Col md={4} xs={12}>
                    <Form.Select
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                      className="hero-search-select"
                    >
                      <option value="1">👤 Số lượng: 1 khách</option>
                      <option value="2">👤 2 khách</option>
                      <option value="4">👤 3 - 5 khách</option>
                      <option value="10">👤 Trên 5 khách</option>
                    </Form.Select>
                  </Col>

                  <Col md={5} xs={12}>
                    <Form.Control
                      type="date"
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      className="hero-search-input"
                    />
                  </Col>

                  <Col md={3} xs={12}>
                    <Button type="submit" className="hero-search-btn w-100">
                      <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
                      Tìm Kiếm
                    </Button>
                  </Col>
                </Row>
              </Form>
            </div>
          </div>
        </Container>
      </section>

      {/* 02. Danh mục điểm đến */}
      <section className="home-section pt-4">
        <Container>
          {loading ? (
            <div className="text-center py-4">
              <Spinner animation="border" variant="warning" />
            </div>
          ) : destinationCards.length > 0 ? (
            <div className="home-category-carousel">
              {destScrollState.canPrev && (
                <button
                  type="button"
                  className="home-category-nav-btn is-prev"
                  onClick={() => handleScrollDestinations('prev')}
                  aria-label="Cuộn điểm đến sang trái"
                >
                  <ChevronLeft size={18} />
                </button>
              )}

              <div
                ref={destTrackRef}
                className="home-category-track"
                onScroll={updateDestScrollState}
              >
                {destinationCards.map((cat) => {
                  const IconComp = cat.Icon;
                  return (
                    <Link key={cat.key} to={cat.to} className="home-category-card">
                      <div className="home-category-img-wrap">
                        <img src={cat.image} alt={cat.title} loading="lazy" />
                      </div>
                      <div className="home-category-body">
                        <div className="home-category-info">
                          <span className="home-category-icon">
                            <IconComp size={16} />
                          </span>
                          <div className="min-w-0">
                            <div className="home-category-title">{cat.title}</div>
                            {cat.subtitle && <div className="home-category-sub">{cat.subtitle}</div>}
                          </div>
                        </div>
                        <ArrowRight size={15} className="home-category-arrow" />
                      </div>
                    </Link>
                  );
                })}
              </div>

              {destScrollState.canNext && (
                <button
                  type="button"
                  className="home-category-nav-btn is-next"
                  onClick={() => handleScrollDestinations('next')}
                  aria-label="Cuộn điểm đến sang phải"
                >
                  <ChevronRight size={18} />
                </button>
              )}
            </div>
          ) : (
            <div className="home-empty-state">Chưa có danh mục điểm đến nào.</div>
          )}
        </Container>
      </section>

      {/* 03. Tour nổi bật */}
      <section className="home-section">
        <Container>
          <SectionHeader
            icon={<Flame size={20} />}
            iconTone="orange"
            title="Tour nổi bật"
            subtitle="Những hành trình được yêu thích nhất"
            viewAllTo="/tours"
          />

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="warning" />
            </div>
          ) : featuredTours.length > 0 ? (
            <Row className="gy-4">
              {featuredTours.map((tour) => (
                <Col key={tour._id || tour.id} lg={3} md={6} xs={12}>
                  <TourCard tour={tour} />
                </Col>
              ))}
            </Row>
          ) : (
            <div className="home-empty-state">Chưa có tour nổi bật nào được cập nhật.</div>
          )}
        </Container>
      </section>

      {/* 04. Ưu đãi đặc biệt */}
      <section className="home-section">
        <Container>
          <div className="home-promo-banner">
            <Row className="align-items-center gy-4">
              <Col lg={4} md={12}>
                <div className="home-promo-left">
                  <div className="home-promo-title-row">
                    <span className="home-promo-icon">
                      <Gift size={24} />
                    </span>
                    <h2 className="home-promo-heading">Ưu đãi đặc biệt</h2>
                  </div>
                  <p className="home-promo-desc">
                    Săn ngay các tour hot với giá tốt nhất chỉ có tại TourGo!
                  </p>
                  <Link to="/uu-dai" className="home-promo-btn">
                    <span>Xem tất cả</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </Col>

              <Col lg={8} md={12}>
                {loading ? (
                  <div className="text-center py-4 text-white">
                    <Spinner animation="border" size="sm" className="me-2" /> Đang tải ưu đãi...
                  </div>
                ) : promoTours.length > 0 ? (
                  <Row className="g-3">
                    {promoTours.map((tour) => {
                      const tourId = tour._id || tour.id;
                      const currentPrice = tour.sale_price ?? tour.original_price ?? 0;
                      const originalPrice = tour.original_price ?? 0;
                      const discountPercent = tour.discount_percent > 0
                        ? tour.discount_percent
                        : (originalPrice > currentPrice && originalPrice > 0
                          ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
                          : 0);

                      return (
                        <Col key={tourId} md={6} xs={12}>
                          <Link to={`/tour/${tourId}`} className="home-promo-deal-card">
                            <div className="home-promo-deal-thumb">
                              <img
                                src={tour.main_image || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop'}
                                alt={tour.title}
                                loading="lazy"
                              />
                            </div>
                            <div className="home-promo-deal-body">
                              {discountPercent > 0 && (
                                <span className="home-promo-discount-pill">
                                  Giảm {discountPercent}%
                                </span>
                              )}
                              <h4 className="home-promo-deal-title" title={tour.title}>
                                {tour.title}
                              </h4>
                              <div className="home-promo-deal-prices">
                                {originalPrice > currentPrice && (
                                  <span className="home-promo-deal-old">
                                    {originalPrice.toLocaleString('vi-VN')}đ
                                  </span>
                                )}
                                <span className="home-promo-deal-new">
                                  {currentPrice > 0 ? `${currentPrice.toLocaleString('vi-VN')}đ` : 'Liên hệ'}
                                </span>
                              </div>
                              <div className="home-promo-deal-meta">
                                {tour.duration && (
                                  <span>
                                    <Clock size={12} /> {tour.duration}
                                  </span>
                                )}
                                {tour.destination_location && (
                                  <span className="text-truncate">
                                    <MapPin size={12} /> {tour.destination_location}
                                  </span>
                                )}
                              </div>
                            </div>
                          </Link>
                        </Col>
                      );
                    })}
                  </Row>
                ) : (
                  <div className="text-center py-4 text-white opacity-90">
                    Hiện chưa có tour ưu đãi đặc biệt.
                  </div>
                )}
              </Col>
            </Row>
          </div>
        </Container>
      </section>

      {/* 05. Tour trong nước */}
      <section className="home-section">
        <Container>
          <SectionHeader
            icon={<MapPin size={20} />}
            iconTone="orange"
            title="Tour trong nước"
            subtitle="Khám phá vẻ đẹp quê hương"
            viewAllTo="/tour-trong-nuoc"
          />

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="warning" />
            </div>
          ) : domesticTours.length > 0 ? (
            <Row className="gy-4">
              {domesticTours.slice(0, 4).map((tour) => (
                <Col key={tour._id || tour.id} lg={3} md={6} xs={12}>
                  <TourCard tour={tour} />
                </Col>
              ))}
            </Row>
          ) : (
            <div className="home-empty-state">Chưa có tour trong nước nào được cập nhật.</div>
          )}
        </Container>
      </section>

      {/* 06. Tour nước ngoài */}
      <section className="home-section">
        <Container>
          <SectionHeader
            icon={<Globe size={20} />}
            iconTone="orange"
            title="Tour nước ngoài"
            subtitle="Khám phá những điểm đến hấp dẫn trên thế giới"
            viewAllTo="/tour-nuoc-ngoai"
          />

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="warning" />
            </div>
          ) : internationalTours.length > 0 ? (
            <Row className="gy-4">
              {internationalTours.slice(0, 4).map((tour) => (
                <Col key={tour._id || tour.id} lg={3} md={6} xs={12}>
                  <TourCard tour={tour} />
                </Col>
              ))}
            </Row>
          ) : (
            <div className="home-empty-state">Chưa có tour nước ngoài nào được cập nhật.</div>
          )}
        </Container>
      </section>

      {/* 07. Tin tức du lịch mới nhất (4 thẻ ngang như tour) */}
      <section className="home-section">
        <Container>
          <SectionHeader
            icon={<Newspaper size={20} />}
            iconTone="blue"
            title="Tin tức du lịch mới nhất"
            subtitle="Cẩm nang, kinh nghiệm du lịch và những điểm đến hot nhất không thể bỏ qua"
            viewAllTo="/tin-tuc"
          />

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="warning" />
            </div>
          ) : featuredArticles.length > 0 ? (
            <Row className="gy-4">
              {featuredArticles.slice(0, 4).map((art) => {
                const dateStr = art.published_at || art.created_at
                  ? new Date(art.published_at || art.created_at).toLocaleDateString('vi-VN')
                  : '';
                return (
                  <Col key={art._id || art.slug} lg={3} md={6} xs={12}>
                    <Link to={`/tin-tuc/${art.slug}`} className="home-news-card">
                      <div className="home-news-thumb">
                        <img
                          src={art.cover_image?.url}
                          alt={art.cover_image?.alt || art.title}
                          loading="lazy"
                        />
                        {art.category_id?.name && (
                          <span className="home-news-category-badge">{art.category_id.name}</span>
                        )}
                      </div>
                      <div className="home-news-body">
                        <h4 className="home-news-title" title={art.title}>
                          {art.title}
                        </h4>
                        <p className="home-news-summary">
                          {art.summary || 'Khám phá chi tiết điểm đến và cẩm nang du lịch hữu ích trong bài viết này...'}
                        </p>
                        <div className="home-news-footer">
                          <span className="home-news-date">
                            <Calendar size={12} />
                            <span>{dateStr || 'Mới cập nhật'}</span>
                          </span>
                          <span className="home-news-readmore">
                            Đọc tiếp <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </Col>
                );
              })}
            </Row>
          ) : (
            <div className="home-empty-state">Đang cập nhật các bài viết tin tức mới nhất...</div>
          )}
        </Container>
      </section>

      {/* 08. Các tiện ích và cam kết */}
      <section className="home-section">
        <Container>
          <div className="home-trust-box">
            <Row className="g-4">
              {TRUST_FEATURES.map((item) => {
                const IconComp = item.Icon;
                return (
                  <Col key={item.key} md={4} xs={12}>
                    <div className="home-trust-item">
                      <div className="home-trust-icon">
                        <IconComp size={24} />
                      </div>
                      <div>
                        <h3 className="home-trust-title">{item.title}</h3>
                        <p className="home-trust-desc">{item.description}</p>
                      </div>
                    </div>
                  </Col>
                );
              })}
            </Row>
          </div>
        </Container>
      </section>

      {/* 09. Đánh giá từ khách hàng */}
      <section className="home-section pb-4">
        <Container>
          <SectionHeader
            icon={<Star size={20} fill="currentColor" />}
            iconTone="amber"
            title="Đánh giá từ khách hàng"
            subtitle="Cảm nhận thực tế từ những người đã trải nghiệm cùng TourGo"
            viewAllTo="/reviews"
            viewAllLabel="Xem tất cả đánh giá"
          />

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="warning" />
            </div>
          ) : latestReviews.length > 0 ? (
            <Row className="gy-4">
              {latestReviews.map((rev) => {
                const reviewer = rev.user || rev.user_id || {};
                const tourInfo = rev.tour || rev.tour_id || {};
                const reviewerName = reviewer.full_name || 'Khách hàng TourGo';
                const reviewerAvatar = reviewer.avatar_url;
                const ratingCount = Math.min(5, Math.max(1, Number(rev.rating) || 5));
                const reviewDate = rev.created_at
                  ? new Date(rev.created_at).toLocaleDateString('vi-VN')
                  : '';
                const destinationName = tourInfo.destination_location || tourInfo.title || '';

                return (
                  <Col key={rev._id} lg={4} md={4} xs={12}>
                    <div className="home-review-card">
                      <div className="home-review-head">
                        {reviewerAvatar ? (
                          <img src={reviewerAvatar} alt={reviewerName} className="home-review-avatar" loading="lazy" />
                        ) : (
                          <div className="home-review-avatar-fallback" aria-hidden="true">
                            {reviewerName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="home-review-name">{reviewerName}</div>
                          <div className="home-review-stars" aria-label={`${ratingCount} sao`}>
                            {'★'.repeat(ratingCount)}
                          </div>
                        </div>
                      </div>
                      <p className="home-review-comment">
                        {rev.comment?.trim() || 'Khách hàng đã để lại đánh giá cho chuyến đi.'}
                      </p>
                      {(reviewDate || destinationName) && (
                        <div className="home-review-meta">
                          {reviewDate && <span>{reviewDate}</span>}
                          {destinationName && (
                            <span className="d-inline-flex align-items-center gap-1 text-truncate">
                              <MapPin size={12} />
                              <span className="text-truncate">{destinationName}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </Col>
                );
              })}
            </Row>
          ) : (
            <div className="home-empty-state">Chưa có đánh giá nào.</div>
          )}
        </Container>
      </section>
    </div>
  );
};

export default HomePage;
