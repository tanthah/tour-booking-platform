import { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Form, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';

const DEFAULT_BANNERS = [
  {
    _id: 'default-banner',
    image_url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1600&auto=format&fit=crop',
  },
];

/**
 * HeroBanner - Thanh mạng xã hội nổi + Banner Carousel tự động + Widget tìm kiếm Tour
 */
const HeroBanner = ({ banners = [] }) => {
  const navigate = useNavigate();
  const [destination, setDestination] = useState('');
  const [guests, setGuests] = useState('1');
  const [departureDate, setDepartureDate] = useState('');
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isBannerHovered, setIsBannerHovered] = useState(false);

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

  const handlePrevSlide = () => {
    setActiveSlideIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  const handleNextSlide = () => {
    setActiveSlideIndex((prev) => (prev + 1) % activeBanners.length);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const query = new URLSearchParams();
    if (destination) query.append('search', destination);
    if (departureDate) query.append('departure_date', departureDate);
    const qs = query.toString();
    navigate(qs ? `/tours?${qs}` : '/tours');
  };

  return (
    /* 01. Banner Carousel & Tìm kiếm Tour */
    <section
      className="hero-section customer-boxed-banner"
      onMouseEnter={() => setIsBannerHovered(true)}
      onMouseLeave={() => setIsBannerHovered(false)}
    >
        <div className="hero-slides-layer" aria-hidden="true">
          {activeBanners.map((banner, index) => (
            <div
              key={banner._id || index}
              className={`hero-slide-item ${index === safeSlideIndex ? 'is-active' : ''}`}
              style={{ backgroundImage: `url('${banner.image_url}')` }}
            />
          ))}
        </div>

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

            <div className="hero-search-box">
              <Form onSubmit={handleSearch}>
                <Row className="gy-2">
                  <Col xs={12}>
                    <Form.Control
                      type="text"
                      placeholder="Bạn muốn đi đâu? (Hà Nội, Hạ Long, Đà Nẵng, Phú Quốc, Bangkok...)"
                      aria-label="Điểm đến muốn tìm"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="hero-search-input"
                    />
                  </Col>

                  <Col md={4} xs={12}>
                    <Form.Select
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                      aria-label="Số lượng khách"
                      className="hero-search-select"
                    >
                      <option value="1">Số lượng: 1 khách</option>
                      <option value="2">2 khách</option>
                      <option value="4">3 - 5 khách</option>
                      <option value="10">Trên 5 khách</option>
                    </Form.Select>
                  </Col>

                  <Col md={5} xs={12}>
                    <Form.Control
                      type="date"
                      aria-label="Ngày khởi hành"
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      className="hero-search-input"
                    />
                  </Col>

                  <Col md={3} xs={12}>
                    <Button type="submit" variant="primary" className="hero-search-btn w-100">
                      <Search size={18} aria-hidden="true" />
                      <span>Tìm kiếm</span>
                    </Button>
                  </Col>
                </Row>
              </Form>
            </div>
          </div>
        </Container>
      </section>
  );
};

export default HeroBanner;
