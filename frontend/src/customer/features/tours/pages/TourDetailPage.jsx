import { useState } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { useParams } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Star,
  MessageSquare,
  ShieldCheck,
  Headphones,
  Briefcase,
  Phone,
} from 'lucide-react';
import useTourDetail from '../hooks/useTourDetail';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import LoadingState from '../../../shared/components/LoadingState';
import ErrorState from '../../../shared/components/ErrorState';
import { formatDate } from '../../../shared/utils/formatters';
import { getCustomerContactLinks } from '../../../shared/lib/contactLinks';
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
const TourDetailPage = ({ settings }) => {
  const { id } = useParams();
  const { phoneDisplay, telHref } = getCustomerContactLinks(settings);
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
      <div className="tour-detail-page">
        <LoadingState message="Đang tải thông tin tour..." minHeight="60vh" />
      </div>
    );
  }

  if (error || !tour) {
    return (
      <div className="tour-detail-page">
        <Container className="py-5">
          <ErrorState
            title="Không tìm thấy tour"
            message={error || 'Không tìm thấy tour yêu cầu.'}
            actionTo="/tours"
            actionLabel="Quay lại danh sách tour"
          />
        </Container>
      </div>
    );
  }

  const galleryImages = [tour.main_image, ...(tour.gallery || [])].filter(Boolean);
  const selectedDepartureDateLabel = selectedDeparture
    ? formatDate(selectedDeparture.start_datetime || selectedDeparture.departure_date, 'Liên hệ')
    : 'Liên hệ';
  const totalReviews = reviewsData.stats?.totalReviews || 0;
  const hasReviews = totalReviews > 0;
  const averageRating = hasReviews ? Number(reviewsData.stats?.averageRating || 0).toFixed(1) : null;

  return (
    <div className="tour-detail-page">
      <CustomerBreadcrumb
        boxed
        items={[
          {
            label: tour.category === 'DOMESTIC' ? 'Tour trong nước' : 'Tour nước ngoài',
            to: tour.category === 'DOMESTIC' ? '/tour-trong-nuoc' : '/tour-nuoc-ngoai',
          },
          { label: tour.title },
        ]}
      />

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
          {tour.code && (
            <span className="tour-meta-pill is-neutral">
              <span>Mã tour: <strong>{tour.code}</strong></span>
            </span>
          )}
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
                childrenCount={childrenCount}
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
                  {telHref && phoneDisplay ? (
                    <a href={telHref} className="tour-support-phone">
                      <Phone size={15} />
                      <span>{phoneDisplay}</span>
                    </a>
                  ) : (
                    <div className="tour-support-sub">Liên hệ qua trang Hỗ trợ</div>
                  )}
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
