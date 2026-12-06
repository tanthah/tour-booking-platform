import { useState } from 'react';
import { Container, Row, Col, Button, Spinner, Alert } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Star,
  MessageSquare,
  ShieldCheck,
  Home,
  Headphones,
  Briefcase,
  Phone,
} from 'lucide-react';
import useTourDetail from '../hooks/useTourDetail';
import TourGallery from '../components/TourGallery';
import DepartureCalendar from '../components/DepartureCalendar';
import TourHighlightsSection from '../components/TourHighlightsSection';
import ItineraryTimeline from '../components/ItineraryTimeline';
import ServiceIncluded from '../components/ServiceIncluded';
import CancellationPolicy from '../components/CancellationPolicy';
import TourReviewsSection from '../components/TourReviewsSection';
import TourBookingCard from '../components/TourBookingCard';
import SimilarTours from '../components/SimilarTours';
import bannerDetailImg from '../../../assets/banner_detail_tour.png';
import '../../../styles/tour.css';

const TAB_LIST = [
  { id: 'highlights', label: 'Điểm nổi bật', icon: Star },
  { id: 'itinerary', label: 'Lịch trình', icon: Calendar },
  { id: 'included', label: 'Bao gồm & Giá', icon: Briefcase },
  { id: 'notes', label: 'Lưu ý & Chính sách', icon: ShieldCheck },
  { id: 'reviews', label: 'Đánh giá', icon: MessageSquare },
];

/**
 * TourDetailPage — Trang Chi Tiết Tour (<200 dòng), ghép các thành phần chức năng độc lập.
 */
const TourDetailPage = () => {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('highlights');
  const {
    tour, loading, error,
    activeImage, setActiveImage,
    departures, selectedDeparture, setSelectedDeparture,
    similarTours,
    reviewsData, setReviewsData,
    reviewEligibility, setReviewEligibility,
    adults, setAdults, childrenCount, setChildrenCount, babies, setBabies,
    unitPrice, childPrice, babyPrice, totalPrice, canAddPassenger,
    isAddedToCart, addingToCart, buyingNow, handleAddToCart, handleBuyNow,
  } = useTourDetail(id);

  if (loading) {
    return (
      <div style={{ backgroundColor: '#ffffff', minHeight: '60vh' }} className="d-flex justify-content-center align-items-center">
        <Spinner animation="border" variant="warning" />
      </div>
    );
  }

  if (error || !tour) {
    return (
      <Container className="py-5 text-center">
        <Alert variant="danger">{error || 'Không tìm thấy tour yêu cầu.'}</Alert>
        <Link to="/tour-trong-nuoc">
          <Button variant="warning">Quay lại danh sách tour</Button>
        </Link>
      </Container>
    );
  }

  const galleryImages = [tour.main_image, ...(tour.gallery || [])].filter(Boolean);
  const selectedDepartureDateLabel = selectedDeparture
    ? new Date(selectedDeparture.start_datetime || selectedDeparture.departure_date).toLocaleDateString('vi-VN')
    : 'Liên hệ';
  const totalReviews = reviewsData.stats?.totalReviews || 0;
  const hasReviews = totalReviews > 0;
  const averageRating = hasReviews ? Number(reviewsData.stats?.averageRating || 0).toFixed(1) : null;

  return (
    <div className="tour-detail-page">
      <div className="tour-detail-breadcrumb-wrap">
        <div className="tour-breadcrumb-clean">
          <Link to="/" className="d-inline-flex align-items-center gap-1"><Home size={13} /><span>Trang Chủ</span></Link>
          <span className="mx-2 text-muted">/</span>
          <Link to={tour.category === 'DOMESTIC' ? '/tour-trong-nuoc' : '/tour-nuoc-ngoai'}>
            {tour.category === 'DOMESTIC' ? 'Tour Trong Nước' : 'Tour Nước Ngoài'}
          </Link>
          <span className="mx-2 text-muted">/</span>
          <span className="text-dark fw-semibold">{tour.title}</span>
        </div>
      </div>

      <section className="tour-detail-banner">
        <img src={bannerDetailImg} alt={tour.title} className="tour-detail-banner-img" />
        <div className="tour-detail-banner-inner">
          <div className="tour-detail-banner-box">
            <h1 className="tour-detail-banner-title">{tour.title}</h1>
            {tour.destination_location && (
              <div className="tour-detail-banner-dest">
                <MapPin size={15} className="flex-shrink-0" />
                <span>Điểm đến: {tour.destination_location}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <Container>
        <div className="tour-detail-below-pills mb-4">
          <span className="tour-meta-pill is-rating">
            <Star size={14} style={{ fill: hasReviews ? '#16a34a' : 'none', color: '#16a34a' }} />
            <span>{hasReviews ? `${averageRating} (${totalReviews} đánh giá)` : 'Chưa có đánh giá'}</span>
          </span>
          {tour.duration && <span className="tour-meta-pill is-duration"><Calendar size={14} /><span>{tour.duration}</span></span>}
          <span className="tour-meta-pill is-neutral"><ShieldCheck size={14} /><span>Đảm bảo chất lượng</span></span>
          <span className="tour-meta-pill is-neutral"><Headphones size={14} /><span>Hỗ trợ 24/7</span></span>
          <span className="tour-meta-pill is-departure"><MapPin size={14} /><span>Khởi hành: <strong>{selectedDepartureDateLabel}</strong></span></span>
        </div>

        <Row className="gy-4">
          <Col lg={8} xs={12}>
            <TourGallery title={tour.title} mainImage={tour.main_image} galleryImages={galleryImages} activeImage={activeImage} onSelectImage={setActiveImage} />
            <DepartureCalendar departures={departures} selectedDeparture={selectedDeparture} onSelectDeparture={setSelectedDeparture} />

            <div className="tour-tabs-container">
              {TAB_LIST.map((tab) => {
                const TabIcon = tab.icon;
                return (
                  <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`tour-tab-btn ${activeTab === tab.id ? 'active' : ''}`}>
                    <TabIcon size={16} /><span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'highlights' && <TourHighlightsSection tour={tour} />}
            {activeTab === 'itinerary' && <ItineraryTimeline itinerary={tour.itinerary} />}
            {activeTab === 'included' && (
              <ServiceIncluded
                servicesIncluded={tour.services_included}
                servicesExcluded={tour.services_excluded}
                unitPrice={unitPrice}
                originalPrice={tour.original_price}
                discountPercent={tour.discount_percent}
                childPrice={childPrice}
                babyPrice={babyPrice}
              />
            )}
            {activeTab === 'notes' && <CancellationPolicy notes={tour.notes} specialConditions={tour.special_conditions} />}
            {activeTab === 'reviews' && (
              <TourReviewsSection
                tourId={tour._id}
                reviewsData={reviewsData}
                setReviewsData={setReviewsData}
                reviewEligibility={reviewEligibility}
                setReviewEligibility={setReviewEligibility}
              />
            )}
          </Col>

          <Col lg={4} xs={12}>
            <div className="tour-detail-sidebar-sticky">
              <TourBookingCard
                tour={tour}
                departures={departures}
                selectedDeparture={selectedDeparture}
                setSelectedDeparture={setSelectedDeparture}
                adults={adults}
                setAdults={setAdults}
                children={childrenCount}
                setChildren={setChildrenCount}
                babies={babies}
                setBabies={setBabies}
                unitPrice={unitPrice}
                childPrice={childPrice}
                babyPrice={babyPrice}
                totalPrice={totalPrice}
                canAddPassenger={canAddPassenger}
                handleAddToCart={handleAddToCart}
                handleBuyNow={handleBuyNow}
                addingToCart={addingToCart}
                buyingNow={buyingNow}
                isAddedToCart={isAddedToCart}
              />
              <div className="tour-support-card mt-3">
                <div className="tour-support-icon-wrap"><Headphones size={26} /></div>
                <div className="tour-support-info">
                  <div className="tour-support-title">Cần hỗ trợ?</div>
                  <div className="tour-support-sub">Tư vấn miễn phí 24/7</div>
                  <a href="tel:19001234" className="tour-support-phone"><Phone size={15} /><span>1900 1234</span></a>
                </div>
              </div>
            </div>
          </Col>
        </Row>

        <SimilarTours tours={similarTours} />
      </Container>
    </div>
  );
};

export default TourDetailPage;
