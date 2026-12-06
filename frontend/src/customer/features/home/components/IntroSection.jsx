import { Container, Row, Col, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  Headphones,
  MapPin,
  Newspaper,
  ShieldCheck,
  Star,
} from 'lucide-react';
import SectionHeader from './SectionHeader';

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

/**
 * IntroSection - Khối Tin tức du lịch mới nhất, Cam kết thương hiệu & Đánh giá khách hàng
 */
const IntroSection = ({
  featuredArticles = [],
  latestReviews = [],
  loading = false,
}) => (
  <>
    {/* 07. Tin tức du lịch mới nhất */}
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
  </>
);

export default IntroSection;
