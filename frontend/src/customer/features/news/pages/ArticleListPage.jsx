import { useState, useEffect, useCallback } from 'react';
import { Container, Row, Col, Form, Button, Pagination } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Search, Flame, TrendingUp, Compass, Calendar, ArrowRight } from 'lucide-react';
import articleService from '../api/news.api';
import ArticleCard from '../components/ArticleCard';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import StatusBadge from '../../../shared/components/StatusBadge';
import LoadingState from '../../../shared/components/LoadingState';
import EmptyState from '../../../shared/components/EmptyState';
import { formatDate } from '../../../shared/utils/formatters';

const DEFAULT_NEWS_BANNER_URL =
  'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&auto=format&fit=crop';

function ArticleListPage() {
  const [categories, setCategories] = useState([]);
  const [articles, setArticles] = useState([]);
  const [featuredArticles, setFeaturedArticles] = useState([]);
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  const fetchCategories = async () => {
    try {
      const res = await articleService.getActiveCategories();
      setCategories(res.data || []);
    } catch (err) {
      console.error('Không thể tải danh mục:', err);
    }
  };

  const fetchFeatured = async () => {
    try {
      const res = await articleService.getFeaturedArticles(5);
      setFeaturedArticles(res.data || []);
    } catch (err) {
      console.error('Không thể tải bài nổi bật:', err);
    }
  };

  const fetchArticles = useCallback(async () => {
    try {
      setLoading(true);
      const res = await articleService.getPublishedArticles({
        page,
        limit: 9,
        category: selectedCategory,
        search: appliedSearch,
      });
      setArticles(res.data?.articles || []);
      setPagination(res.data?.pagination || { page: 1, limit: 9, total: 0, totalPages: 1 });
    } catch (err) {
      console.error('Không thể tải bài viết:', err);
    } finally {
      setLoading(false);
    }
  }, [page, selectedCategory, appliedSearch]);

  useEffect(() => {
    fetchCategories();
    fetchFeatured();

    let active = true;
    articleService
      .getPublicNewsBanner()
      .then((res) => {
        if (!active) return;
        const url = res?.data?.image_url;
        setBannerImageUrl(
          typeof url === 'string' && url.trim() ? url.trim() : DEFAULT_NEWS_BANNER_URL
        );
      })
      .catch(() => {
        if (active) setBannerImageUrl(DEFAULT_NEWS_BANNER_URL);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(searchKeyword.trim());
    setPage(1);
  };

  const heroArticle = featuredArticles.length > 0 ? featuredArticles[0] : null;

  return (
    <div className="article-list-page pt-3 pb-5" style={{ backgroundColor: 'var(--cust-bg-page)' }}>
      <CustomerBreadcrumb boxed items={[{ label: 'Tin tức du lịch' }]} />

      {/* 1. Hero Banner */}
      <div
        className="article-hero-banner customer-boxed-banner customer-page-hero-banner text-white"
        style={{
          backgroundImage: bannerImageUrl
            ? `url('${bannerImageUrl}')`
            : 'linear-gradient(135deg, var(--cust-navy) 0%, #1e293b 65%, var(--cust-primary) 100%)',
        }}
      >
        {bannerImageUrl && (
          <div className="customer-page-hero-banner__overlay" aria-hidden="true" />
        )}
        <Container className="text-center position-relative" style={{ zIndex: 2 }}>
          <div className="mb-3">
            <StatusBadge tone="primary" icon={<Compass size={14} aria-hidden="true" />}>
              Cổng thông tin du lịch
            </StatusBadge>
          </div>
          <h1 className="fw-bold mb-3 display-6">Khám phá & trải nghiệm cùng TourGo</h1>
          <p className="mx-auto mb-4" style={{ maxWidth: '640px', fontSize: '1.05rem', color: 'var(--cust-text-inverse-muted)' }}>
            Tổng hợp tin tức, cẩm nang du lịch hữu ích, đánh giá khách sạn và gợi ý điểm đến hấp dẫn nhất cho chuyến đi của bạn.
          </p>

          <Form onSubmit={handleSearchSubmit} className="mx-auto" style={{ maxWidth: '540px' }}>
            <div className="d-flex bg-white rounded-pill p-1 shadow-lg">
              <Form.Control
                type="text"
                placeholder="Tìm kiếm bài viết, cẩm nang, điểm đến..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="border-0 rounded-pill px-3 shadow-none"
              />
              <Button type="submit" variant="primary" className="rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-1">
                <Search size={16} aria-hidden="true" />
                <span>Tìm</span>
              </Button>
            </div>
          </Form>
        </Container>
      </div>

      <Container>
        {/* 2. Category Filter Pills */}
        <div className="d-flex flex-wrap gap-2 justify-content-center mb-4">
          <Button
            size="sm"
            variant={selectedCategory === '' ? 'primary' : 'outline-secondary'}
            className="rounded-pill px-3"
            onClick={() => {
              setSelectedCategory('');
              setPage(1);
            }}
          >
            Tất cả chủ đề
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat._id}
              size="sm"
              variant={selectedCategory === cat.slug ? 'primary' : 'outline-secondary'}
              className="rounded-pill px-3"
              onClick={() => {
                setSelectedCategory(cat.slug);
                setPage(1);
              }}
            >
              {cat.name}
            </Button>
          ))}
        </div>

        {/* 3. Hero Article (Bài nổi bật) */}
        {!selectedCategory && !appliedSearch && heroArticle && page === 1 && (
          <div className="cust-card mb-5 overflow-hidden">
            <Row className="g-0 align-items-center">
              <Col lg={7}>
                <Link to={`/tin-tuc/${heroArticle.slug}`} className="d-block overflow-hidden" style={{ maxHeight: '380px' }}>
                  <img
                    src={heroArticle.cover_image?.url || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e'}
                    alt={heroArticle.title}
                    className="w-100 h-100 object-fit-cover hover-zoom"
                    style={{ minHeight: '340px' }}
                  />
                </Link>
              </Col>
              <Col lg={5} className="p-4 p-lg-5">
                <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
                  <StatusBadge tone="danger" icon={<Flame size={13} aria-hidden="true" />}>
                    Nổi bật
                  </StatusBadge>
                  {heroArticle.category_id?.name && (
                    <StatusBadge tone="neutral">
                      {heroArticle.category_id.name}
                    </StatusBadge>
                  )}
                </div>
                <h2 className="fw-bold mb-3" style={{ fontSize: '1.5rem' }}>
                  <Link to={`/tin-tuc/${heroArticle.slug}`} className="text-decoration-none text-dark hover-orange">
                    {heroArticle.title}
                  </Link>
                </h2>
                <p className="text-muted mb-4 line-clamp-3">
                  {heroArticle.summary || 'Khám phá ngay bài viết nổi bật được cộng đồng du lịch quan tâm nhiều nhất...'}
                </p>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-muted small d-inline-flex align-items-center gap-1 tabular-nums">
                    <Calendar size={13} aria-hidden="true" /> {formatDate(heroArticle.published_at)}
                  </span>
                  <Link to={`/tin-tuc/${heroArticle.slug}`} className="btn btn-outline-primary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1">
                    <span>Đọc bài viết</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </Col>
            </Row>
          </div>
        )}

        {/* 4. Main Content: Grid + Sidebar */}
        <Row>
          <Col lg={8}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="fw-bold mb-0" style={{ fontSize: '1.25rem', color: 'var(--cust-text)' }}>
                {appliedSearch ? `Kết quả tìm kiếm cho "${appliedSearch}"` : 'Bài viết mới nhất'}
              </h2>
              <span className="text-muted small tabular-nums">{pagination.total} bài viết</span>
            </div>

            {loading ? (
              <LoadingState message="Đang tải tin tức..." />
            ) : articles.length === 0 ? (
              <EmptyState
                icon={<Compass size={40} />}
                title="Không tìm thấy bài viết nào phù hợp"
                description="Thử thay đổi từ khóa tìm kiếm hoặc xem tất cả các chủ đề du lịch."
                actionLabel="Xem tất cả bài viết"
                onAction={() => {
                  setSelectedCategory('');
                  setAppliedSearch('');
                  setSearchKeyword('');
                }}
                actionVariant="secondary"
              />
            ) : (
              <>
                <Row className="g-4">
                  {articles.map((art) => (
                    <Col key={art._id} md={6}>
                      <ArticleCard article={art} />
                    </Col>
                  ))}
                </Row>

                {pagination.totalPages > 1 && (
                  <div className="d-flex justify-content-center mt-5">
                    <Pagination>
                      <Pagination.Prev disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} />
                      {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                        <Pagination.Item key={p} active={p === page} onClick={() => setPage(p)}>
                          {p}
                        </Pagination.Item>
                      ))}
                      <Pagination.Next disabled={page === pagination.totalPages} onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))} />
                    </Pagination>
                  </div>
                )}
              </>
            )}
          </Col>

          {/* Sidebar */}
          <Col lg={4} className="mt-4 mt-lg-0">
            {/* Top bài đọc nhiều */}
            <div className="cust-card p-4 mb-4">
              <h3 className="fw-bold d-flex align-items-center gap-2 mb-3 pb-2 border-bottom" style={{ fontSize: '1rem' }}>
                <TrendingUp size={18} color="var(--cust-primary)" aria-hidden="true" /> Đọc nhiều nhất
              </h3>
              {featuredArticles.length === 0 ? (
                <small className="text-muted">Đang cập nhật...</small>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {featuredArticles.slice(0, 5).map((art, idx) => (
                    <div key={art._id} className="d-flex gap-3 align-items-start">
                      <span
                        className="fw-bold fs-5 tabular-nums"
                        style={{ width: '24px', color: idx < 3 ? 'var(--cust-primary)' : 'var(--cust-muted)' }}
                      >
                        0{idx + 1}
                      </span>
                      <div className="flex-grow-1">
                        <Link to={`/tin-tuc/${art.slug}`} className="text-decoration-none text-dark fw-semibold small hover-orange line-clamp-2">
                          {art.title}
                        </Link>
                        <small className="text-muted d-block mt-1 tabular-nums" style={{ fontSize: '0.75rem' }}>
                          {art.view_count || 0} lượt đọc
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Chủ đề du lịch */}
            <div className="cust-card p-4">
              <h3 className="fw-bold mb-3 pb-2 border-bottom" style={{ fontSize: '1rem' }}>Chủ đề khám phá</h3>
              <div className="d-flex flex-column gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    className="btn btn-link text-start text-decoration-none text-dark p-1 d-flex justify-content-between align-items-center hover-orange"
                    onClick={() => { setSelectedCategory(cat.slug); setPage(1); }}
                  >
                    <span>{cat.name}</span>
                    <ArrowRight size={14} className="text-muted" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default ArticleListPage;
