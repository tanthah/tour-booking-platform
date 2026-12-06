import { GitCompare } from 'lucide-react';
import { ARTICLE_STATUS_MAP } from '../api/news.api';
import { AdminModal, StatusBadge } from '../../../shared/components';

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
    <div
      className={changed ? 'admin-step-card admin-step-card--warning' : 'admin-subcard admin-subcard--muted'}
      style={{ padding: '12px 14px' }}
    >
      <div className="admin-kv-row" style={{ marginBottom: '8px' }}>
        <strong className="admin-text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>
          {label}
        </strong>
        <StatusBadge
          tone={changed ? 'warning' : 'neutral'}
          label={changed ? 'Có thay đổi' : 'Giữ nguyên'}
        />
      </div>
      <div className="admin-grid-2">
        <div className="admin-subcard" style={{ whiteSpace: 'pre-wrap', fontSize: '0.8125rem' }}>
          <div className="admin-cell-sub" style={{ fontWeight: 700, fontSize: '0.7rem', marginBottom: '4px' }}>
            BẢN CÔNG KHAI
          </div>
          {publishedValue || <span className="admin-text-muted">(Trống)</span>}
        </div>
        <div className="admin-subcard" style={{ whiteSpace: 'pre-wrap', fontSize: '0.8125rem' }}>
          <div
            className="admin-text-primary"
            style={{ fontWeight: 700, fontSize: '0.7rem', marginBottom: '4px' }}
          >
            BẢN CHỈNH SỬA
          </div>
          {draftValue || <span className="admin-text-muted">(Trống)</span>}
        </div>
      </div>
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
    <AdminModal
      show={show}
      onClose={onHide}
      size="xl"
      title={
        <span className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          <GitCompare size={18} className="admin-text-primary" />
          <span>So sánh phiên bản bài viết</span>
          <StatusBadge tone="warning" label={`Bản sửa: ${draftStatusMeta.label}`} />
        </span>
      }
      footer={
        <button type="button" className="btn btn-secondary btn-sm" onClick={onHide}>
          Đóng
        </button>
      }
    >
      <div className="admin-stack-sm">
        <CompareRow label="Tiêu đề" publishedValue={article.title} draftValue={draft.title} />
        <CompareRow
          label="Tóm tắt (Sapo)"
          publishedValue={article.summary}
          draftValue={draft.summary}
        />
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
      </div>
    </AdminModal>
  );
}
