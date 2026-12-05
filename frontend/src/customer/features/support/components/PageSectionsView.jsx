import { Spinner, Alert } from 'react-bootstrap';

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
        <h5
          key={idx}
          className={isRoman ? 'fw-bold text-dark mt-4 mb-2' : 'fw-semibold text-dark mt-3 mb-2'}
          style={{ fontSize: isRoman ? '1.1rem' : '1rem' }}
        >
          {line}
        </h5>
      );
    }
    if (BULLET_RE.test(line)) {
      return (
        <div key={idx} className="d-flex align-items-start gap-2 mb-2 ps-2 text-secondary" style={{ lineHeight: 1.75 }}>
          <span className="fw-bold text-dark">•</span>
          <span>{line.replace(BULLET_RE, '')}</span>
        </div>
      );
    }
    return (
      <p key={idx} className="mb-2 text-secondary" style={{ lineHeight: 1.75 }}>
        {line}
      </p>
    );
  });
};

const PageSectionsView = ({ page, loading, error }) => {
  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (error) {
    return <Alert variant="danger">{error}</Alert>;
  }

  if (!page) {
    return <Alert variant="warning">Nội dung trang hiện chưa khả dụng.</Alert>;
  }

  const documentText =
    page.content && page.content.trim()
      ? page.content
      : (page.sections || []).map((s) => `${s.heading}\n${s.body}`).join('\n\n');

  return (
    <article className="bg-white rounded-3 shadow-sm p-4 p-md-5 border">
      <header className="border-bottom pb-3 mb-4">
        <h1 className="fw-bold mb-2" style={{ fontSize: '1.85rem' }}>
          {page.title}
        </h1>
        {page.subtitle && (
          <p className="text-muted mb-2" style={{ fontSize: '1.02rem', lineHeight: 1.6 }}>
            {page.subtitle}
          </p>
        )}
        {page.updated_at && (
          <small className="text-secondary">
            Cập nhật lần cuối: {new Date(page.updated_at).toLocaleDateString('vi-VN')}
          </small>
        )}
      </header>

      <div style={{ fontSize: '0.98rem' }}>{renderDocumentText(documentText)}</div>
    </article>
  );
};

export default PageSectionsView;
