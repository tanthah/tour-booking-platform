import LoadingState from '../../../shared/components/LoadingState';
import ErrorState from '../../../shared/components/ErrorState';
import EmptyState from '../../../shared/components/EmptyState';
import { formatDate } from '../../../shared/utils/formatters';

const MAJOR_HEADING_RE = /^([IVXLCDM]+\)|[IVXLCDM]+\.\s|\d+\)\s|\d+\.\s)/;
const BULLET_RE = /^(•|-|\+)\s+/;

const renderDocumentText = (text) => {
  const lines = text.split(/\r?\n/);
  return lines.map((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      return <div key={idx} style={{ height: '10px' }} />;
    }
    if (MAJOR_HEADING_RE.test(line)) {
      const isRoman = /^[IVXLCDM]+(\)|\.)/.test(line);
      return (
        <h2
          key={idx}
          className={isRoman ? 'fw-bold mt-4 mb-2' : 'fw-semibold mt-3 mb-2'}
          style={{ fontSize: isRoman ? '1.125rem' : '1rem', color: 'var(--cust-text)' }}
        >
          {line}
        </h2>
      );
    }
    if (BULLET_RE.test(line)) {
      return (
        <div
          key={idx}
          className="d-flex align-items-start gap-2 mb-2 ps-2"
          style={{ lineHeight: 1.75, color: 'var(--cust-text-secondary)' }}
        >
          <span className="fw-bold" style={{ color: 'var(--cust-primary)' }}>•</span>
          <span>{line.replace(BULLET_RE, '')}</span>
        </div>
      );
    }
    return (
      <p key={idx} className="mb-2" style={{ lineHeight: 1.75, color: 'var(--cust-text-secondary)' }}>
        {line}
      </p>
    );
  });
};

const PageSectionsView = ({ page, loading, error }) => {
  if (loading) {
    return <LoadingState message="Đang tải nội dung..." />;
  }

  if (error) {
    return <ErrorState title="Không thể tải nội dung" message={error} />;
  }

  if (!page) {
    return (
      <EmptyState
        title="Nội dung hiện chưa khả dụng"
        description="Thông tin cho mục này đang được cập nhật. Vui lòng quay lại sau."
      />
    );
  }

  const documentText =
    page.content && page.content.trim()
      ? page.content
      : (page.sections || []).map((s) => `${s.heading}\n${s.body}`).join('\n\n');

  return (
    <article className="cust-card p-4 p-md-5">
      <header className="border-bottom pb-3 mb-4">
        <h1 className="fw-bold mb-2" style={{ fontSize: '1.85rem', color: 'var(--cust-text)' }}>
          {page.title}
        </h1>
        {page.subtitle && (
          <p className="text-muted mb-2" style={{ fontSize: '1rem', lineHeight: 1.6 }}>
            {page.subtitle}
          </p>
        )}
        {page.updated_at && (
          <small className="text-muted tabular-nums">
            Cập nhật lần cuối: {formatDate(page.updated_at)}
          </small>
        )}
      </header>

      <div className="cust-prose" style={{ fontSize: '0.975rem' }}>
        {renderDocumentText(documentText)}
      </div>
    </article>
  );
};

export default PageSectionsView;
