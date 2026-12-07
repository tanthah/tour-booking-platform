import { Link } from 'react-router-dom';
import { Card } from 'react-bootstrap';
import { Calendar, Eye, Clock, ArrowRight } from 'lucide-react';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatDate } from '../../../shared/utils/formatters';

function ArticleCard({ article }) {
  if (!article) return null;

  const dateStr = article.published_at ? formatDate(article.published_at) : '';

  const readingTime = Math.max(
    2,
    Math.ceil(((article.summary || '').length + (article.title || '').length * 5) / 120)
  );

  return (
    <Card className="article-card cust-card cust-card-interactive h-100 overflow-hidden">
      <Link
        to={`/tin-tuc/${article.slug}`}
        className="article-card-thumb d-block position-relative overflow-hidden"
        style={{ height: '210px', backgroundColor: 'var(--cust-surface-subtle)' }}
      >
        {article.cover_image?.url ? (
          <img
            src={article.cover_image.url}
            alt={article.cover_image.alt || article.title}
            className="w-100 h-100 object-fit-cover article-card-img"
            loading="lazy"
          />
        ) : (
          <div className="w-100 h-100 d-flex align-items-center justify-content-center text-muted bg-light">
            <span>TourGo News</span>
          </div>
        )}
        {article.category_id?.name && (
          <StatusBadge
            tone="primary"
            variant="tag"
            className="position-absolute top-0 start-0 m-3"
          >
            {article.category_id.name}
          </StatusBadge>
        )}
      </Link>

      <Card.Body className="d-flex flex-column p-3">
        <div className="d-flex align-items-center gap-3 text-muted small mb-2 tabular-nums" style={{ fontSize: '0.75rem' }}>
          {dateStr && (
            <span className="d-inline-flex align-items-center gap-1">
              <Calendar size={13} aria-hidden="true" /> {dateStr}
            </span>
          )}
          <span className="d-inline-flex align-items-center gap-1">
            <Clock size={13} aria-hidden="true" /> {readingTime} phút đọc
          </span>
          {article.view_count > 0 && (
            <span className="d-inline-flex align-items-center gap-1 ms-auto">
              <Eye size={13} aria-hidden="true" /> {article.view_count}
            </span>
          )}
        </div>

        <h3 className="article-card-title fw-bold mb-2 line-clamp-2" style={{ fontSize: '1.05rem', lineHeight: 1.4 }}>
          <Link
            to={`/tin-tuc/${article.slug}`}
            className="text-decoration-none text-dark hover-orange"
          >
            {article.title}
          </Link>
        </h3>

        <p className="article-card-summary text-muted small line-clamp-3 mb-3 flex-grow-1" style={{ lineHeight: 1.55 }}>
          {article.summary || 'Khám phá chi tiết điểm đến và cẩm nang du lịch hữu ích trong bài viết này...'}
        </p>

        <div className="pt-2 border-top d-flex justify-content-between align-items-center">
          <Link
            to={`/tin-tuc/${article.slug}`}
            className="fw-semibold text-decoration-none small d-inline-flex align-items-center gap-1"
            style={{ color: 'var(--cust-primary-text)' }}
          >
            <span>Đọc tiếp</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          {article.tags?.length > 0 && (
            <span className="text-muted small">#{article.tags[0]}</span>
          )}
        </div>
      </Card.Body>
    </Card>
  );
}

export default ArticleCard;
