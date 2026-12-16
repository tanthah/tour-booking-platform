import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { Calendar, Eye, Clock, ExternalLink, Share2, Compass } from 'lucide-react';
import articleService from '../api/news.api';
import ArticleContentRenderer from '../components/ArticleContentRenderer';
import ArticleCard from '../components/ArticleCard';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import StatusBadge from '../../../shared/components/StatusBadge';
import LoadingState from '../../../shared/components/LoadingState';
import ErrorState from '../../../shared/components/ErrorState';
import { useCustomerFeedback } from '../../../shared/hooks/useCustomerFeedback';
import { formatCurrency, formatDate } from '../../../shared/utils/formatters';

function ArticleDetailPage() {
  const { slug } = useParams();
  const { showSuccess, showError } = useCustomerFeedback();
  const [article, setArticle] = useState(null);
  const [relatedArticles, setRelatedArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchArticleDetail = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await articleService.getArticleBySlug(slug);
        if (isMounted) {
          setArticle(res.data);
          // Fetch related articles
          const relRes = await articleService.getRelatedArticles(slug, 3);
          setRelatedArticles(relRes.data || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || 'Không tìm thấy bài viết');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchArticleDetail();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  const handleShareLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(window.location.href);
        showSuccess('Đã sao chép liên kết bài viết vào bộ nhớ tạm.');
      } else {
        showError('Trình duyệt không hỗ trợ sao chép tự động. Vui lòng sao chép URL trên thanh địa chỉ.');
      }
    } catch {
      showError('Không thể sao chép liên kết. Vui lòng thử lại.');
    }
  };

  if (loading) {
    return <LoadingState message="Đang tải bài viết..." minHeight="55vh" />;
  }

  if (error || !article) {
    return (
      <Container className="py-5">
        <ErrorState
          title="Không tìm thấy bài viết"
          message={error || 'Bài viết không tồn tại hoặc đã bị gỡ.'}
          actionTo="/tin-tuc"
          actionLabel="Quay lại trang tin tức"
        />
      </Container>
    );
  }

  const readingTime = Math.max(
    2,
    Math.ceil(((article.summary || '').length + (article.title || '').length * 5) / 120)
  );

  const breadcrumbItems = [
    { label: 'Tin tức du lịch', to: '/tin-tuc' },
    ...(article.category_id?.name
      ? [{ label: article.category_id.name, to: `/tin-tuc?category=${article.category_id.slug}` }]
      : []),
    { label: article.title },
  ];

  return (
    <div className="article-detail-page pb-5" style={{ backgroundColor: 'var(--cust-surface)' }}>
      {/* 1. Breadcrumb đồng nhất dưới Header */}
      <div style={{ backgroundColor: 'var(--cust-bg-page)', paddingTop: '16px', marginBottom: '24px' }}>
        <CustomerBreadcrumb items={breadcrumbItems} />
      </div>

      <Container>
        <Row className="justify-content-center">
          <Col lg={9} xl={8}>
            {/* 2. Article Header */}
            <header className="mb-4">
              {article.category_id?.name && (
                <div className="mb-3">
                  <StatusBadge tone="primary">{article.category_id.name}</StatusBadge>
                </div>
              )}

              <h1 className="fw-bold mb-3 display-6 lh-base" style={{ letterSpacing: '-0.02em', color: 'var(--cust-text)' }}>
                {article.title}
              </h1>

              <div className="d-flex flex-wrap align-items-center gap-3 text-muted small pb-3 border-bottom">
                <span className="d-inline-flex align-items-center gap-1 tabular-nums">
                  <Calendar size={14} aria-hidden="true" /> {formatDate(article.published_at || article.created_at)}
                </span>
                <span className="d-inline-flex align-items-center gap-1 tabular-nums">
                  <Clock size={14} aria-hidden="true" /> {readingTime} phút đọc
                </span>
                <span className="d-inline-flex align-items-center gap-1 tabular-nums">
                  <Eye size={14} aria-hidden="true" /> {article.view_count || 0} lượt xem
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary ms-auto d-inline-flex align-items-center gap-1 rounded-pill"
                  onClick={handleShareLink}
                >
                  <Share2 size={13} aria-hidden="true" />
                  <span>Chia sẻ</span>
                </button>
              </div>
            </header>

            {/* 3. Sapo Box */}
            {article.summary && (
              <div
                className="p-3 p-md-4 rounded-3 mb-4 fw-semibold"
                style={{
                  backgroundColor: 'var(--cust-primary-soft)',
                  borderLeft: '4px solid var(--cust-primary)',
                  fontSize: '1.0625rem',
                  lineHeight: 1.7,
                  color: 'var(--cust-primary-text-strong)',
                }}
              >
                {article.summary}
              </div>
            )}

            {/* 4. Cover Image */}
            {article.cover_image?.url && (
              <figure className="mb-4 text-center">
                <img
                  src={article.cover_image.url}
                  alt={article.cover_image.alt || article.title}
                  className="img-fluid rounded-4 shadow-sm w-100"
                  style={{ maxHeight: '480px', objectFit: 'cover' }}
                />
                {article.cover_image.caption && (
                  <figcaption className="mt-2 text-muted small fst-italic">
                    {article.cover_image.caption}
                  </figcaption>
                )}
              </figure>
            )}

            {/* 5. Article Body Blocks */}
            <div className="article-body cust-prose mb-5">
              <ArticleContentRenderer blocks={article.content} />
            </div>

            {/* 6. Curated Sources Box */}
            {article.content_source_type === 'curated' && article.sources?.length > 0 && (
              <Card className="mb-4 border-0 rounded-3" style={{ backgroundColor: 'var(--cust-bg-page)' }}>
                <Card.Body className="p-3">
                  <div className="fw-bold small text-muted text-uppercase mb-2">Nguồn tham khảo:</div>
                  <ul className="mb-0 ps-3 small">
                    {article.sources.map((s, idx) => (
                      <li key={idx} className="mb-1">
                        {s.title}
                        {s.url && (
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ms-1 text-decoration-none"
                            style={{ color: 'var(--cust-primary-text)' }}
                          >
                            <ExternalLink size={12} className="ms-1" aria-hidden="true" />
                          </a>
                        )}
                        {s.author && <span className="text-muted ms-1">({s.author})</span>}
                      </li>
                    ))}
                  </ul>
                </Card.Body>
              </Card>
            )}

            {/* 7. Tags */}
            {article.tags?.length > 0 && (
              <div className="d-flex flex-wrap gap-2 mb-5 align-items-center">
                <span className="text-muted small fw-semibold">Từ khóa:</span>
                {article.tags.map((tag, i) => (
                  <StatusBadge key={i} tone="neutral" variant="tag">
                    #{tag}
                  </StatusBadge>
                ))}
              </div>
            )}

            {/* 8. Related Tours Section */}
            {article.related_tour_ids?.length > 0 && (
              <div
                className="mb-5 p-4 rounded-4"
                style={{ backgroundColor: 'var(--cust-bg-page)', border: '1px solid var(--cust-border)' }}
              >
                <h2 className="fw-bold d-flex align-items-center gap-2 mb-3" style={{ fontSize: '1.125rem', color: 'var(--cust-text)' }}>
                  <Compass size={20} color="var(--cust-primary)" aria-hidden="true" /> Tour du lịch gợi ý trong bài
                </h2>
                <Row className="g-3">
                  {article.related_tour_ids.map((tour) => (
                    <Col key={tour._id} md={6}>
                      <Card className="cust-card h-100 overflow-hidden">
                        <Row className="g-0 align-items-center">
                          <Col xs={4}>
                            <img
                              src={tour.main_image || tour.cover_image || 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800'}
                              alt={tour.title}
                              className="w-100 h-100 object-fit-cover"
                              style={{ minHeight: '90px' }}
                            />
                          </Col>
                          <Col xs={8} className="p-2 ps-3">
                            <small className="text-muted fw-semibold d-block" style={{ fontSize: '0.6875rem' }}>{tour.code}</small>
                            <Link to={`/tour/${tour._id}`} className="text-decoration-none text-dark fw-bold small line-clamp-2 hover-orange mb-1">
                              {tour.title}
                            </Link>
                            <div className="fw-bold small tabular-nums" style={{ color: 'var(--cust-primary)' }}>
                              {tour.sale_price ? formatCurrency(tour.sale_price) : 'Liên hệ'}
                            </div>
                          </Col>
                        </Row>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </div>
            )}

            {/* 9. Related Articles Grid */}
            {relatedArticles.length > 0 && (
              <div className="pt-4 border-top">
                <h2 className="fw-bold mb-4" style={{ fontSize: '1.375rem', color: 'var(--cust-text)' }}>
                  Bài viết cùng chuyên mục
                </h2>
                <Row className="g-3">
                  {relatedArticles.map((relArt) => (
                    <Col key={relArt._id} md={4}>
                      <ArticleCard article={relArt} />
                    </Col>
                  ))}
                </Row>
              </div>
            )}
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default ArticleDetailPage;
