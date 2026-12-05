import { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Form, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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
    <>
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
    </>
  );
};

export default HeroBanner;
