import { useState, useEffect } from 'react';
import { Container, Row, Col, Button, Spinner, Alert } from 'react-bootstrap';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Check,
  Star,
  MessageSquare,
  ShieldCheck,
  Home,
  Headphones,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Briefcase,
  Phone,
} from 'lucide-react';
import TourBookingCard from '../modules/tours/components/TourBookingCard';
import TourReviewList from '../features/reviews/components/TourReviewList';
import ReviewImagePicker from '../features/reviews/components/ReviewImagePicker';
import reviewService from '../features/reviews/api/reviews.api';
import axiosClient from '../shared/lib/api-client';
import { getCustomerToken } from '../shared/constants/storageKeys';
import bannerDetailImg from '../assets/banner_detail_tour.png';
import '../styles/tour.css';

/**
 * TourDetailPage Component - Trang Chi Tiết Tour với Banner & Tab Navigation
 */
const TourDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [tour, setTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [activeTab, setActiveTab] = useState('highlights'); // highlights | itinerary | included | notes | reviews
  const [descExpanded, setDescExpanded] = useState(false);

  // Dữ liệu đặt tour
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [babies, setBabies] = useState(0);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [departures, setDepartures] = useState([]);
  const [selectedDeparture, setSelectedDeparture] = useState(null);

  // Dữ liệu đánh giá từ API
  const [reviewsData, setReviewsData] = useState({
    reviews: [],
    stats: { averageRating: 0, totalReviews: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
  });

  // State cho form gửi đánh giá & lọc theo sao
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFiles, setReviewFiles] = useState([]);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState(null);
  const [ratingFilter, setRatingFilter] = useState(null);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [reviewEligibility, setReviewEligibility] = useState(null);

  useEffect(() => {
    const fetchTourDetail = async () => {
      try {
        setLoading(true);
        setError(null);
        const [tourRes, depRes] = await Promise.all([
          axiosClient.get(`/tours/public/${id}`),
          axiosClient.get(`/tours/${id}/departures/public`),
        ]);

        if (tourRes?.success && tourRes.data) {
          setTour(tourRes.data);
          setActiveImage(tourRes.data.main_image || '');

          if (depRes?.success && depRes.data?.length > 0) {
            setDepartures(depRes.data);
            setSelectedDeparture(depRes.data[0]);
          }

          // Tải dữ liệu đánh giá & kiểm tra điều kiện đánh giá
          try {
            const revRes = await axiosClient.get(`/reviews/tour/${tourRes.data._id}`);
            if (revRes?.success && revRes.data) {
              setReviewsData(revRes.data);
            }
          } catch {
            // Dữ liệu đánh giá chưa có sẵn thì bỏ qua
          }

          if (getCustomerToken()) {
            try {
              const eligRes = await axiosClient.get(`/reviews/eligibility/${tourRes.data._id}`);
              if (eligRes?.success && eligRes.data) {
                setReviewEligibility(eligRes.data);
              }
            } catch {
              setReviewEligibility(null);
            }
          } else {
            setReviewEligibility(null);
          }
        } else {
          setError('Không tìm thấy thông tin tour.');
        }
      } catch (err) {
        setError(err.message || 'Lỗi khi tải thông tin tour.');
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchTourDetail();
  }, [id]);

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
  const unitPrice = tour.sale_price ?? tour.original_price ?? 0;
  const childPrice = tour.price_child ?? Math.round(unitPrice * 0.6);
  const babyPrice = tour.price_baby ?? Math.round(unitPrice * 0.2);
  const totalPrice = (adults * unitPrice) + (children * childPrice) + (babies * babyPrice);
  const totalPassengers = adults + children + babies;
  const availableSlots = selectedDeparture ? (selectedDeparture.available_slots ?? (selectedDeparture.total_slots - selectedDeparture.booked_slots - selectedDeparture.reserved_slots)) : 0;
  const canAddPassenger = totalPassengers < availableSlots;

  const handleFilterReviews = async (star) => {
    setRatingFilter(star);
    if (!tour?._id) return;
    try {
      const params = { page: 1, limit: 10, ...(star ? { rating: star } : {}) };
      const revRes = await axiosClient.get(`/reviews/tour/${tour._id}`, { params });
      if (revRes?.success && revRes.data) {
        setReviewsData(revRes.data);
      }
    } catch {
      // Bỏ qua nếu lỗi mạng tạm thời
    }
  };

  const handleLoadMoreReviews = async () => {
    if (!tour?._id || loadingMoreReviews || !reviewsData.pagination?.hasNextPage) return;
    try {
      setLoadingMoreReviews(true);
      const nextPage = (reviewsData.pagination?.page || 1) + 1;
      const params = { page: nextPage, limit: 10, ...(ratingFilter ? { rating: ratingFilter } : {}) };
      const revRes = await axiosClient.get(`/reviews/tour/${tour._id}`, { params });
      if (revRes?.success && revRes.data) {
        setReviewsData((prev) => {
          const existingIds = new Set((prev.reviews || []).map((r) => r._id));
          const merged = [
            ...(prev.reviews || []),
            ...(revRes.data.reviews || []).filter((r) => !existingIds.has(r._id)),
          ];
          return {
            ...revRes.data,
            reviews: merged,
          };
        });
      }
    } catch {
      // Bỏ qua nếu lỗi mạng tạm thời
    } finally {
      setLoadingMoreReviews(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewFeedback(null);

    const token = getCustomerToken();
    if (!token) {
      window.dispatchEvent(new Event('tourgo:open-login'));
      return;
    }

    const trimmedComment = reviewComment.trim();
    if (!trimmedComment) {
      setReviewFeedback({ type: 'danger', text: 'Vui lòng nhập nội dung đánh giá của bạn.' });
      return;
    }
    if (trimmedComment.length > 1000) {
      setReviewFeedback({ type: 'danger', text: 'Nội dung đánh giá không được vượt quá 1000 ký tự.' });
      return;
    }

    try {
      setSubmittingReview(true);
      await reviewService.createReview({
        tour_id: tour._id,
        order_id: reviewEligibility?.eligibleOrderId || undefined,
        rating: reviewRating,
        comment: trimmedComment,
        files: reviewFiles,
      });

      setReviewComment('');
      setReviewFiles([]);
      setReviewRating(5);
      setReviewFeedback({ type: 'success', text: 'Gửi đánh giá thành công! Cảm ơn bạn đã phản hồi.' });

      // Tải lại danh sách đánh giá và trạng thái đủ điều kiện
      const params = ratingFilter ? { rating: ratingFilter } : {};
      const [revRes, eligRes] = await Promise.all([
        axiosClient.get(`/reviews/tour/${tour._id}`, { params }),
        axiosClient.get(`/reviews/eligibility/${tour._id}`).catch(() => null),
      ]);
      if (revRes?.success && revRes.data) {
        setReviewsData(revRes.data);
      }
      if (eligRes?.success && eligRes.data) {
        setReviewEligibility(eligRes.data);
      }
    } catch (err) {
      setReviewFeedback({
        type: 'danger',
        text: err?.message || 'Không thể gửi đánh giá. Vui lòng thử lại.',
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  // Thêm tour vào giỏ hàng
  const handleAddToCart = async () => {
    const token = getCustomerToken();
    if (!token) {
      alert('Vui lòng đăng nhập để thêm tour vào giỏ hàng.');
      return;
    }

    if (!selectedDeparture) {
      alert('Vui lòng chọn đợt khởi hành.');
      return;
    }

    try {
      setAddingToCart(true);
      await axiosClient.post('/cart/items', {
        tour_id: tour._id,
        departure_id: selectedDeparture._id,
        quantity_adult: adults,
        quantity_child: children,
        quantity_baby: babies,
      });
      setIsAddedToCart(true);
      window.dispatchEvent(new Event('cartUpdated'));
      setTimeout(() => setIsAddedToCart(false), 3000);
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Không thể thêm tour vào giỏ hàng.');
    } finally {
      setAddingToCart(false);
    }
  };

  // Thanh toán ngay: thêm vào giỏ rồi chuyển thẳng sang Checkout với item vừa chọn
  const handleBuyNow = async () => {
    const token = getCustomerToken();
    if (!token) {
      alert('Vui lòng đăng nhập để tiến hành đặt tour.');
      return;
    }

    if (!selectedDeparture) {
      alert('Vui lòng chọn đợt khởi hành.');
      return;
    }

    try {
      setBuyingNow(true);
      const res = await axiosClient.post('/cart/items', {
        tour_id: tour._id,
        departure_id: selectedDeparture._id,
        quantity_adult: adults,
        quantity_child: children,
        quantity_baby: babies,
      });
      window.dispatchEvent(new Event('cartUpdated'));
      const cartItems = res?.data?.items || [];
      const matched = cartItems.find(
        (it) => String(it.tour_id) === String(tour._id)
          && String(it.departure_id || '') === String(selectedDeparture._id || '')
      );
      navigate('/checkout', {
        state: matched ? { selectedItems: [matched._id] } : undefined,
      });
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Không thể tiến hành đặt tour.');
    } finally {
      setBuyingNow(false);
    }
  };

  // Danh sách các điểm nhấn mặc định nếu tour chưa có highlights từ admin
  const defaultHighlights = [
    `Khám phá trọn vẹn điểm đến tuyệt đẹp tại ${tour.destination_location}`,
    `Thời gian trải nghiệm ${tour.duration} với lộ trình tối ưu và thư giãn`,
    'Lịch trình hấp dẫn, trải nghiệm văn hóa và cảnh quan đặc sắc',
    'Hướng dẫn viên chuyên nghiệp, nhiệt tình đồng hành suốt chuyến đi',
    'Thưởng thức các món ăn đặc sản vùng miền hấp dẫn',
  ];

  const highlightsList = (tour.highlights && tour.highlights.length > 0)
    ? tour.highlights
    : defaultHighlights;

  const currentImageIndex = Math.max(
    0,
    galleryImages.findIndex((img) => img === (activeImage || tour.main_image))
  );

  const handlePrevImage = () => {
    if (galleryImages.length <= 1) return;
    const prevIdx = (currentImageIndex - 1 + galleryImages.length) % galleryImages.length;
    setActiveImage(galleryImages[prevIdx]);
  };

  const handleNextImage = () => {
    if (galleryImages.length <= 1) return;
    const nextIdx = (currentImageIndex + 1) % galleryImages.length;
    setActiveImage(galleryImages[nextIdx]);
  };

  const selectedDepartureDateLabel = selectedDeparture
    ? new Date(selectedDeparture.start_datetime || selectedDeparture.departure_date).toLocaleDateString('vi-VN')
    : 'Liên hệ';

  const totalReviews = reviewsData.stats?.totalReviews || 0;
  const hasReviews = totalReviews > 0;
  const averageRating = hasReviews ? Number(reviewsData.stats?.averageRating || 0).toFixed(1) : null;

  // Danh sách tabs cấu hình kèm icon
  const tabList = [
    { id: 'highlights', label: 'Điểm nổi bật', icon: Star },
    { id: 'itinerary', label: 'Lịch trình', icon: Calendar },
    { id: 'included', label: 'Bao gồm', icon: Briefcase },
    { id: 'notes', label: 'Lưu ý', icon: ShieldCheck },
    { id: 'reviews', label: 'Đánh giá', icon: MessageSquare },
  ];

  return (
    <div className="tour-detail-page">
      {/* ============================================================
          1. BREADCRUMB TRÊN BANNER, BANNER & HÀNG PILL THÔNG TIN DƯỚI BANNER
          ============================================================ */}
      <div className="tour-detail-breadcrumb-wrap">
        <div className="tour-breadcrumb-clean">
          <Link to="/" className="d-inline-flex align-items-center gap-1">
            <Home size={13} />
            <span>Trang Chủ</span>
          </Link>
          <span className="mx-2 text-muted">/</span>
          <Link to={tour.category === 'DOMESTIC' ? '/tour-trong-nuoc' : '/tour-nuoc-ngoai'}>
            {tour.category === 'DOMESTIC' ? 'Tour Trong Nước' : 'Tour Nước Ngoài'}
          </Link>
          <span className="mx-2 text-muted">/</span>
          <span className="text-dark fw-semibold">{tour.title}</span>
        </div>
      </div>

      <section className="tour-detail-banner">
        <img
          src={bannerDetailImg}
          alt={tour.title}
          className="tour-detail-banner-img"
        />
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

      {/* ============================================================
          2. MAIN CONTENT GRID (2 CỘT)
          ============================================================ */}
      <Container>
        <div className="tour-detail-below-pills mb-4">
          <span className="tour-meta-pill is-rating">
            <Star size={14} style={{ fill: hasReviews ? '#16a34a' : 'none', color: '#16a34a' }} />
            <span>{hasReviews ? `${averageRating} (${totalReviews} đánh giá)` : 'Chưa có đánh giá'}</span>
          </span>

          {tour.duration && (
            <span className="tour-meta-pill is-duration">
              <Calendar size={14} />
              <span>{tour.duration}</span>
            </span>
          )}

          <span className="tour-meta-pill is-neutral">
            <ShieldCheck size={14} />
            <span>Đảm bảo chất lượng</span>
          </span>

          <span className="tour-meta-pill is-neutral">
            <Headphones size={14} />
            <span>Hỗ trợ 24/7</span>
          </span>

          <span className="tour-meta-pill is-departure">
            <MapPin size={14} />
            <span>Khởi hành: <strong>{selectedDepartureDateLabel}</strong></span>
          </span>
        </div>

        <Row className="gy-4">
          {/* CỘT TRÁI (Gallery ảnh, Thanh Tab, Nội dung Tab) */}
          <Col lg={8} xs={12}>
            {/* Gallery ảnh lớn kèm nút chuyển & bộ đếm */}
            <div className="tour-gallery-card mb-4">
              <div className="tour-detail-main-stage mb-3">
                <img
                  src={activeImage || tour.main_image}
                  alt={tour.title}
                  className="tour-detail-main-img"
                />

                {galleryImages.length > 0 && (
                  <div className="tour-gallery-counter">
                    <ImageIcon size={14} />
                    <span>{currentImageIndex + 1} / {galleryImages.length}</span>
                  </div>
                )}

                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="tour-gallery-nav prev"
                      onClick={handlePrevImage}
                      aria-label="Ảnh trước"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      type="button"
                      className="tour-gallery-nav next"
                      onClick={handleNextImage}
                      aria-label="Ảnh tiếp theo"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div className="tour-gallery-thumbs-grid">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`tour-detail-thumb-btn ${(activeImage || tour.main_image) === img ? 'active' : ''}`}
                      onClick={() => setActiveImage(img)}
                    >
                      <img
                        src={img}
                        alt={`Ảnh ${idx + 1}`}
                        className="tour-detail-thumb-img"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ============================================================
                3. TAB BAR NAVIGATION (Điểm nổi bật, Lịch trình, Bao gồm, Lưu ý, Đánh giá)
                ============================================================ */}
            <div className="tour-tabs-container">
              {tabList.map((tab) => {
                const TabIcon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`tour-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                  >
                    <TabIcon size={16} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* ============================================================
                4. TAB CONTENT
                ============================================================ */}

            {/* TAB 1: ĐIỂM NỔI BẬT */}
            {activeTab === 'highlights' && (
              <>
                <div className="tour-tab-content-card">
                  <h3 className="tour-section-heading">
                    <Star size={20} style={{ fill: '#f97316', color: '#f97316' }} />
                    <span>Điểm nổi bật</span>
                  </h3>
                  <ul className="tour-highlights-check-list">
                    {highlightsList.map((hl, index) => (
                      <li key={index} className="tour-highlights-check-item">
                        <Check size={16} className="tour-highlights-check-icon" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="tour-tab-content-card">
                  <h3 className="tour-section-heading">
                    <ImageIcon size={20} style={{ color: '#2563eb' }} />
                    <span>Mô tả tổng quan tour</span>
                  </h3>
                  <div className={`tour-overview-body ${descExpanded ? 'is-expanded' : ''}`}>
                    {tour.content_html ? (
                      <div className="tour-rich-content" dangerouslySetInnerHTML={{ __html: tour.content_html }} />
                    ) : (
                      <p style={{ fontSize: '14.5px', color: '#334155', lineHeight: 1.8, margin: 0 }}>
                        {tour.description || 'Thông tin chi tiết về chuyến tham quan đang được cập nhật.'}
                      </p>
                    )}
                  </div>
                  {(tour.content_html || (tour.description && tour.description.length > 180)) && (
                    <button
                      type="button"
                      className="tour-overview-toggle-btn"
                      onClick={() => setDescExpanded((prev) => !prev)}
                    >
                      <span>{descExpanded ? 'Thu gọn' : 'Xem thêm'}</span>
                      {descExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  )}
                </div>
              </>
            )}

            {/* TAB 2: LỊCH TRÌNH */}
            {activeTab === 'itinerary' && (
              <div className="tour-tab-content-card">
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '8px' }}>
                  Lịch trình chi tiết
                </h3>
                <p className="text-muted" style={{ fontSize: '13.5px', marginBottom: '20px' }}>
                  Lộ trình chuyến tham quan được thiết kế khoa học, mang lại trải nghiệm trọn vẹn nhất.
                </p>

                {tour.itinerary && tour.itinerary.length > 0 ? (
                  <div className="tour-timeline-wrapper">
                    {tour.itinerary.map((item, idx) => {
                      const dayImgs = Array.isArray(item.images) && item.images.length > 0
                        ? item.images
                        : (item.image ? [item.image] : []);

                      return (
                        <div className="tour-timeline-day" key={idx}>
                          <div className="tour-timeline-dot" />
                          <span className="tour-timeline-badge">{item.day_title}</span>
                          <div className="tour-timeline-card">
                            <p style={{ fontSize: '14px', color: '#334155', lineHeight: 1.75, marginBottom: dayImgs.length > 0 ? '14px' : '0' }}>
                              {item.description}
                            </p>
                            {dayImgs.length === 1 && (
                              <img
                                src={dayImgs[0]}
                                alt={item.day_title}
                                style={{ width: '100%', borderRadius: '10px', height: '240px', objectFit: 'cover' }}
                              />
                            )}
                            {dayImgs.length > 1 && (
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
                                {dayImgs.map((imgUrl, i) => (
                                  <img
                                    key={i}
                                    src={imgUrl}
                                    alt={`${item.day_title} ${i + 1}`}
                                    style={{ width: '100%', borderRadius: '8px', height: '130px', objectFit: 'cover' }}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-5 text-muted">
                    <Calendar size={36} className="text-warning mb-2" />
                    <p style={{ fontSize: '14px' }}>Lịch trình chi tiết đang được cập nhật. Quý khách vui lòng liên hệ tư vấn viên để nhận lộ trình cụ thể.</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: BAO GỒM & KHÔNG BAO GỒM (Chữ bình thường) */}
            {activeTab === 'included' && (
              <div className="tour-tab-content-card">
                {/* Dịch vụ bao gồm */}
                <div className="mb-4">
                  <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '12px' }}>
                    Dịch vụ bao gồm
                  </h3>
                  <ul style={{ margin: 0, paddingLeft: '22px', color: '#334155', fontSize: '14.5px', lineHeight: 1.8 }}>
                    {tour.services_included?.length > 0 ? (
                      tour.services_included.map((s, i) => <li key={i} style={{ marginBottom: '6px' }}>{s}</li>)
                    ) : (
                      <>
                        <li style={{ marginBottom: '6px' }}>Xe du lịch đưa đón theo chương trình</li>
                        <li style={{ marginBottom: '6px' }}>Vé tham quan các điểm có trong lộ trình</li>
                        <li style={{ marginBottom: '6px' }}>Hướng dẫn viên nhiệt tình, tận tâm suốt tuyến</li>
                        <li style={{ marginBottom: '6px' }}>Bảo hiểm du lịch theo quy định</li>
                        <li style={{ marginBottom: '6px' }}>Nước suối và khăn lạnh trên xe</li>
                      </>
                    )}
                  </ul>
                </div>

                <hr style={{ borderColor: '#f1f5f9', margin: '24px 0' }} />

                {/* Dịch vụ không bao gồm */}
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '12px' }}>
                    Dịch vụ không bao gồm
                  </h3>
                  <ul style={{ margin: 0, paddingLeft: '22px', color: '#334155', fontSize: '14.5px', lineHeight: 1.8 }}>
                    {tour.services_excluded?.length > 0 ? (
                      tour.services_excluded.map((s, i) => <li key={i} style={{ marginBottom: '6px' }}>{s}</li>)
                    ) : (
                      <>
                        <li style={{ marginBottom: '6px' }}>Thuế VAT (nếu quý khách có nhu cầu xuất hóa đơn)</li>
                        <li style={{ marginBottom: '6px' }}>Chi phí ăn uống và phát sinh cá nhân ngoài chương trình</li>
                        <li style={{ marginBottom: '6px' }}>Tiền tip (bồi dưỡng) cho lái xe và hướng dẫn viên</li>
                        <li style={{ marginBottom: '6px' }}>Phụ thu phòng đơn (nếu có yêu cầu)</li>
                      </>
                    )}
                  </ul>
                </div>
              </div>
            )}

            {/* TAB 4: LƯU Ý (Chữ bình thường) */}
            {activeTab === 'notes' && (
              <div className="tour-tab-content-card">
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '14px' }}>
                  Lưu ý cho khách hàng
                </h3>

                {/* Nội dung lưu ý từ admin nếu có */}
                {tour.notes ? (
                  <div className="tour-rich-content mb-4" dangerouslySetInnerHTML={{ __html: tour.notes }} />
                ) : null}

                {/* Điều kiện đặc biệt */}
                {tour.special_conditions ? (
                  <div className="mb-4">
                    <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#1e293b', marginBottom: '8px' }}>
                      Điều kiện đặc biệt
                    </h4>
                    <p style={{ margin: 0, color: '#334155', fontSize: '14.5px', lineHeight: 1.8 }}>
                      {tour.special_conditions}
                    </p>
                  </div>
                ) : null}

                {/* Các quy định chung hiển thị chữ bình thường */}
                <ul style={{ margin: 0, paddingLeft: '22px', color: '#334155', fontSize: '14.5px', lineHeight: 1.8 }}>
                  <li style={{ marginBottom: '8px' }}>
                    <strong>Giấy tờ tùy thân:</strong> Quý khách vui lòng mang theo Căn cước công dân hoặc Hộ chiếu gốc còn hạn trên 6 tháng. Trẻ em mang theo bản sao Giấy khai sinh.
                  </li>
                  <li style={{ marginBottom: '8px' }}>
                    <strong>Thời gian tập trung:</strong> Quý khách có mặt tại điểm đón trước giờ khởi hành tối thiểu 20-30 phút để chuẩn bị thủ tục xuất phát.
                  </li>
                  <li style={{ marginBottom: '8px' }}>
                    <strong>Chính sách hoàn hủy:</strong> Áp dụng theo quy chế đặt và hủy tour của công ty. Vui lòng liên hệ trung tâm hỗ trợ để nắm chi tiết từng mốc thời gian.
                  </li>
                </ul>
              </div>
            )}

            {/* TAB 5: ĐÁNH GIÁ (Dữ liệu sẽ cập nhật sau) */}
            {activeTab === 'reviews' && (
              <div className="tour-tab-content-card">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', margin: 0 }}>
                      Đánh giá của khách hàng
                    </h3>
                    <div className="text-muted mt-1" style={{ fontSize: '12.5px' }}>
                      Chỉ khách đã hoàn thành tour mới có thể đánh giá
                    </div>
                  </div>
                  <Link
                    to={`/reviews?tourId=${tour._id}`}
                    className="btn btn-outline-warning btn-sm fw-semibold"
                    style={{ fontSize: '12.5px' }}
                  >
                    Xem tất cả đánh giá
                  </Link>
                </div>

                {/* Thống kê đánh giá tổng quan + Thanh phân bổ tỷ lệ % từng mức sao */}
                <div className="tour-review-summary-card mb-4">
                  <Row className="align-items-center g-3">
                    <Col md={4} className="text-center border-end-md">
                      {hasReviews ? (
                        <>
                          <div className="tour-review-rating-huge">{averageRating}</div>
                          <div className="d-flex justify-content-center gap-1 my-2">
                            {[1, 2, 3, 4, 5].map((s) => {
                              const filled = s <= Math.round(Number(reviewsData.stats?.averageRating || 0));
                              return (
                                <Star
                                  key={s}
                                  size={20}
                                  style={{
                                    fill: filled ? '#f59e0b' : 'none',
                                    color: filled ? '#f59e0b' : '#cbd5e1',
                                  }}
                                />
                              );
                            })}
                          </div>
                          <div className="text-muted" style={{ fontSize: '13px' }}>
                            Dựa trên {totalReviews} lượt trải nghiệm dịch vụ
                          </div>
                        </>
                      ) : (
                        <div className="py-2">
                          <div className="fw-bold text-secondary" style={{ fontSize: '18px' }}>
                            Chưa có đánh giá
                          </div>
                          <div className="text-muted mt-1" style={{ fontSize: '13px' }}>
                            Hãy là người đầu tiên chia sẻ trải nghiệm tour này
                          </div>
                        </div>
                      )}
                    </Col>

                    <Col md={8}>
                      <div className="d-flex flex-column gap-2 px-md-3">
                        {[5, 4, 3, 2, 1].map((starLevel) => {
                          const total = reviewsData.stats?.totalReviews || 0;
                          const count = reviewsData.stats?.distribution?.[starLevel] || 0;
                          const percent = total > 0 ? Math.round((count / total) * 100) : 0;

                          return (
                            <div key={starLevel} className="d-flex align-items-center gap-2" style={{ fontSize: '13px' }}>
                              <span className="text-nowrap fw-semibold" style={{ width: '42px', color: '#334155' }}>
                                {starLevel} <Star size={12} style={{ fill: '#f59e0b', color: '#f59e0b', marginTop: '-2px' }} />
                              </span>
                              <div className="progress flex-grow-1" style={{ height: '8px', backgroundColor: '#e2e8f0' }}>
                                <div
                                  className="progress-bar bg-warning"
                                  role="progressbar"
                                  style={{ width: `${percent}%` }}
                                  aria-valuenow={percent}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                />
                              </div>
                              <span className="text-muted text-end" style={{ width: '62px', fontSize: '12px' }}>
                                {percent}% ({count})
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </Col>
                  </Row>
                </div>

                {/* Bộ lọc đánh giá theo số sao */}
                <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
                  <span className="text-muted me-1" style={{ fontSize: '13px', fontWeight: 600 }}>Lọc theo:</span>
                  <button
                    type="button"
                    className={`btn btn-sm ${ratingFilter === null ? 'btn-warning text-white fw-semibold' : 'btn-outline-secondary'}`}
                    onClick={() => handleFilterReviews(null)}
                  >
                    Tất cả ({reviewsData.stats?.totalReviews || 0})
                  </button>
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviewsData.stats?.distribution?.[star] || 0;
                    const isActive = ratingFilter === star;
                    return (
                      <button
                        key={star}
                        type="button"
                        className={`btn btn-sm ${isActive ? 'btn-warning text-white fw-semibold' : 'btn-outline-secondary'}`}
                        onClick={() => handleFilterReviews(star)}
                      >
                        {star} sao ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Form gửi đánh giá trực tiếp (ràng buộc đơn COMPLETED) */}
                <div className="p-3 border rounded-3 mb-4 bg-light">
                  <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b', marginBottom: '12px' }}>
                    Viết đánh giá của bạn
                  </h4>
                  {!getCustomerToken() ? (
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                      <span className="text-muted" style={{ fontSize: '13.5px' }}>
                        Bạn cần đăng nhập để gửi đánh giá cho tour này.
                      </span>
                      <Button
                        type="button"
                        variant="outline-warning"
                        size="sm"
                        onClick={() => window.dispatchEvent(new Event('tourgo:open-login'))}
                      >
                        Đăng nhập ngay
                      </Button>
                    </div>
                  ) : reviewEligibility && !reviewEligibility.canReview ? (
                    <Alert
                      variant={reviewEligibility.reason === 'ALREADY_REVIEWED' ? 'success' : 'info'}
                      className="py-2 mb-0"
                      style={{ fontSize: '13.5px' }}
                    >
                      {reviewEligibility.message}
                    </Alert>
                  ) : (
                    <form onSubmit={handleSubmitReview}>
                      {reviewEligibility?.orderCode && (
                        <div className="mb-2 text-success" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                          ✔ Đang đánh giá cho đơn hàng đã hoàn thành: {reviewEligibility.orderCode}
                        </div>
                      )}
                      <div className="mb-3">
                        <label className="form-label mb-1" style={{ fontSize: '13.5px', fontWeight: 600 }}>
                          Chọn số sao:
                        </label>
                        <div className="d-flex align-items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = star <= (reviewHoverRating || reviewRating);
                            return (
                              <button
                                key={star}
                                type="button"
                                className="btn btn-link p-0 border-0"
                                onClick={() => setReviewRating(star)}
                                onMouseEnter={() => setReviewHoverRating(star)}
                                onMouseLeave={() => setReviewHoverRating(0)}
                                aria-label={`Đánh giá ${star} sao`}
                              >
                                <Star
                                  size={22}
                                  style={{
                                    fill: active ? '#f59e0b' : 'none',
                                    color: active ? '#f59e0b' : '#cbd5e1',
                                    cursor: 'pointer',
                                  }}
                                />
                              </button>
                            );
                          })}
                          <span className="ms-2 text-muted" style={{ fontSize: '13px' }}>
                            ({reviewRating}/5 sao)
                          </span>
                        </div>
                      </div>

                      <div className="mb-3">
                        <label htmlFor="reviewCommentInput" className="form-label mb-1" style={{ fontSize: '13.5px', fontWeight: 600 }}>
                          Nhận xét của bạn:
                        </label>
                        <textarea
                          id="reviewCommentInput"
                          className="form-control"
                          rows={3}
                          maxLength={1000}
                          placeholder="Chia sẻ trải nghiệm của bạn về chuyến đi này..."
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          disabled={submittingReview}
                        />
                        <div className="text-end text-muted mt-1" style={{ fontSize: '12px' }}>
                          {reviewComment.length}/1000 ký tự
                        </div>
                      </div>

                      <ReviewImagePicker
                        files={reviewFiles}
                        onChange={setReviewFiles}
                        disabled={submittingReview}
                        onError={(msg) => {
                          if (msg) setReviewFeedback({ type: 'danger', text: msg });
                        }}
                      />

                      {reviewFeedback && (
                        <Alert variant={reviewFeedback.type} className="py-2 mb-3" style={{ fontSize: '13.5px' }}>
                          {reviewFeedback.text}
                        </Alert>
                      )}

                      <Button
                        type="submit"
                        variant="warning"
                        className="text-white fw-semibold"
                        disabled={submittingReview}
                      >
                        {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
                      </Button>
                    </form>
                  )}
                </div>

                {/* Danh sách review + nút Xem thêm */}
                <TourReviewList
                  reviews={reviewsData.reviews}
                  pagination={reviewsData.pagination}
                  loadingMore={loadingMoreReviews}
                  onLoadMore={handleLoadMoreReviews}
                />
              </div>
            )}
          </Col>

          {/* CỘT PHẢI (Sidebar đặt tour + Hỗ trợ - Chiếm 4/12) */}
          <Col lg={4} xs={12}>
            <div className="tour-detail-sidebar-sticky">
              <TourBookingCard
                tour={tour}
                departures={departures}
                selectedDeparture={selectedDeparture}
                setSelectedDeparture={setSelectedDeparture}
                adults={adults}
                setAdults={setAdults}
                children={children}
                setChildren={setChildren}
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

              {/* Thẻ hỗ trợ tư vấn 24/7 */}
              <div className="tour-support-card mt-3">
                <div className="tour-support-icon-wrap">
                  <Headphones size={26} />
                </div>
                <div className="tour-support-info">
                  <div className="tour-support-title">Cần hỗ trợ?</div>
                  <div className="tour-support-sub">Tư vấn miễn phí 24/7</div>
                  <a href="tel:19001234" className="tour-support-phone">
                    <Phone size={15} />
                    <span>1900 1234</span>
                  </a>
                </div>
              </div>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default TourDetailPage;
