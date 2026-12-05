import { Modal, Button, Badge, Row, Col } from 'react-bootstrap';
import { GitCompare } from 'lucide-react';
import { ARTICLE_STATUS_MAP } from '../api/news.api';

function extractBlocksPreview(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) return '(Trống)';
  return blocks
    .map((block, index) => {
      if (block?.type === 'heading' || block?.type === 'header') {
        return `[Tiêu đề ${index + 1}] ${block.data?.text || ''}`;
      }
      if (block?.type === 'paragraph') {
        return block.data?.text || '';
      }
      if (block?.type === 'image') {
        return `[Ảnh] ${block.data?.caption || block.data?.file?.url || ''}`;
      }
      if (block?.type === 'list') {
        const items = Array.isArray(block.data?.items) ? block.data.items.join('; ') : '';
        return `[Danh sách] ${items}`;
      }
      return `[${block?.type || 'Khối'}]`;
    })
    .filter(Boolean)
    .join('\n\n');
}

function CompareRow({ label, publishedValue, draftValue }) {
  const changed = String(publishedValue ?? '') !== String(draftValue ?? '');
  return (
    <div className={`border rounded-3 p-3 mb-2 ${changed ? 'border-warning bg-warning-subtle bg-opacity-10' : 'bg-light'}`}>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <strong className="small text-uppercase text-muted">{label}</strong>
        {changed ? (
          <Badge bg="warning" text="dark">Có thay đổi</Badge>
        ) : (
          <Badge bg="secondary">Giữ nguyên</Badge>
        )}
      </div>
      <Row className="g-2">
        <Col md={6}>
          <div className="p-2 rounded bg-white border small" style={{ whiteSpace: 'pre-wrap' }}>
            <div className="text-muted fw-semibold mb-1" style={{ fontSize: '11px' }}>BẢN CÔNG KHAI</div>
            {publishedValue || <span className="text-muted">(Trống)</span>}
          </div>
        </Col>
        <Col md={6}>
          <div className="p-2 rounded bg-white border small" style={{ whiteSpace: 'pre-wrap' }}>
            <div className="text-primary fw-semibold mb-1" style={{ fontSize: '11px' }}>BẢN CHỈNH SỬA</div>
            {draftValue || <span className="text-muted">(Trống)</span>}
          </div>
        </Col>
      </Row>
    </div>
  );
}

/**
 * So sánh song song Bản công khai (Published) và Bản chỉnh sửa (draft_version) theo Q4b.
 */
export default function VersionCompare({ show, onHide, article }) {
  const draft = article?.draft_version;
  if (!article || !draft) return null;

  const draftStatusMeta = ARTICLE_STATUS_MAP[draft.status] || { label: draft.status };
  const pubCategory = article.category_id?.name || String(article.category_id || '');
  const draftCategory = draft.category_id?.name || pubCategory;

  const pubSources = (article.sources || [])
    .map((s) => [s.title, s.url].filter(Boolean).join(' - '))
    .join('\n');
  const draftSources = (draft.sources || [])
    .map((s) => [s.title, s.url].filter(Boolean).join(' - '))
    .join('\n');

  return (
    <Modal show={show} onHide={onHide} size="xl" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="h5 fw-bold d-flex align-items-center gap-2">
          <GitCompare size={20} className="text-primary" />
          So sánh phiên bản bài viết
          <Badge bg="warning" text="dark" className="ms-2">
            Bản sửa: {draftStatusMeta.label}
          </Badge>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <CompareRow label="Tiêu đề" publishedValue={article.title} draftValue={draft.title} />
        <CompareRow label="Tóm tắt (Sapo)" publishedValue={article.summary} draftValue={draft.summary} />
        <CompareRow label="Danh mục" publishedValue={pubCategory} draftValue={draftCategory} />
        <CompareRow
          label="Loại nguồn & Nguồn tham khảo"
          publishedValue={`${article.content_source_type === 'curated' ? 'Tổng hợp' : 'Tự viết'}${pubSources ? `\n${pubSources}` : ''}`}
          draftValue={`${draft.content_source_type === 'curated' ? 'Tổng hợp' : 'Tự viết'}${draftSources ? `\n${draftSources}` : ''}`}
        />
        <CompareRow
          label="Tags"
          publishedValue={(article.tags || []).join(', ')}
          draftValue={(draft.tags || []).join(', ')}
        />
        <CompareRow
          label="Ảnh bìa"
          publishedValue={article.cover_image?.url || ''}
          draftValue={draft.cover_image?.url || ''}
        />
        <CompareRow
          label="Nội dung (tổng hợp khối)"
          publishedValue={extractBlocksPreview(article.content)}
          draftValue={extractBlocksPreview(draft.content)}
        />
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" size="sm" onClick={onHide}>
          Đóng
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
