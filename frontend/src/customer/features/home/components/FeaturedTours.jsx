import { Container, Row, Col, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Flame, Gift, Globe, MapPin } from 'lucide-react';
import TourCard from '../../../modules/tours/components/TourCard';
import SectionHeader from './SectionHeader';

/**
 * FeaturedTours - Hiển thị 4 khối Tour trên Trang Chủ:
 * 03. Tour nổi bật | 04. Ưu đãi đặc biệt | 05. Tour trong nước | 06. Tour nước ngoài
 */
const FeaturedTours = ({
  featuredTours = [],
  promoTours = [],
  domesticTours = [],
  internationalTours = [],
  loading = false,
}) => (
  <>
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
  </>
);

export default FeaturedTours;
