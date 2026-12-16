import { Fragment, useMemo, useRef, useState } from 'react';
import {
  Heading2,
  Heading3,
  Bold,
  List,
  ListOrdered,
  Quote,
  Table,
  Code,
  Eye,
  PencilLine,
  Columns2,
  Calendar,
} from 'lucide-react';
import {
  parseInlineTokens,
  parseSupportMarkdown,
} from '../../../../shared/utils/supportMarkdown';

const renderInline = (text, keyPrefix) =>
  parseInlineTokens(text).map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (token.type === 'strong') return <strong key={key}>{token.value}</strong>;
    if (token.type === 'code') return <code key={key}>{token.value}</code>;
    return <Fragment key={key}>{token.value}</Fragment>;
  });

const renderPreviewBlocks = (blocks) =>
  blocks.map((block, idx) => {
    if (block.type === 'h2') {
      return <h2 key={idx}>{renderInline(block.text, `h2-${idx}`)}</h2>;
    }
    if (block.type === 'h3') {
      return <h3 key={idx}>{renderInline(block.text, `h3-${idx}`)}</h3>;
    }
    if (block.type === 'blockquote') {
      return <blockquote key={idx}>{renderInline(block.text, `bq-${idx}`)}</blockquote>;
    }
    if (block.type === 'ul') {
      return (
        <ul key={idx}>
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx}>
              {renderInline(item.text, `ul-${idx}-${itemIdx}`)}
              {item.subItems.length > 0 && (
                <ul>
                  {item.subItems.map((sub, subIdx) => (
                    <li key={subIdx}>{renderInline(sub, `ul-sub-${idx}-${itemIdx}-${subIdx}`)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      );
    }
    if (block.type === 'ol') {
      return (
        <ol key={idx}>
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx}>
              {renderInline(item.text, `ol-${idx}-${itemIdx}`)}
              {item.subItems.length > 0 && (
                <ul>
                  {item.subItems.map((sub, subIdx) => (
                    <li key={subIdx}>{renderInline(sub, `ol-sub-${idx}-${itemIdx}-${subIdx}`)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      );
    }
    if (block.type === 'table') {
      return (
        <div key={idx} className="admin-cms-table-wrap">
          <table>
            <thead>
              <tr>
                {block.headers.map((h, hIdx) => (
                  <th key={hIdx}>{renderInline(h, `th-${idx}-${hIdx}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {block.headers.map((_, cIdx) => (
                    <td key={cIdx}>{renderInline(row[cIdx] || '', `td-${idx}-${rIdx}-${cIdx}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return <p key={idx}>{renderInline(block.text, `p-${idx}`)}</p>;
  });

const SAMPLE_TABLE_SNIPPET = `\n| Mốc thời gian | Mức áp dụng |\n| --- | --- |\n| Trên 20 ngày | **3%** |\n| Từ 16 – 20 ngày | **25%** |\n`;

/**
 * SupportContentEditor — Trình soạn thảo Markdown có thanh công cụ chèn nhanh
 * và khung Xem trước trực tiếp (Live Preview) mô phỏng đúng hiển thị ngoài trang Khách hàng.
 */
const SupportContentEditor = ({ title, subtitle, value, onChange, updatedAt }) => {
  const textareaRef = useRef(null);
  const [viewMode, setViewMode] = useState('split'); // 'edit' | 'split' | 'preview'

  const previewBlocks = useMemo(() => parseSupportMarkdown(value || ''), [value]);

  const wrapSelection = (prefix, suffix, placeholder) => {
    const el = textareaRef.current;
    const current = String(value || '');
    if (!el || typeof el.selectionStart !== 'number') {
      onChange(`${current}${prefix}${placeholder}${suffix}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = current.slice(start, end) || placeholder;
    const next = `${current.slice(0, start)}${prefix}${selected}${suffix}${current.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const insertBlockLine = (snippet) => {
    const el = textareaRef.current;
    const current = String(value || '');
    if (!el || typeof el.selectionStart !== 'number') {
      const sep = current && !current.endsWith('\n') ? '\n' : '';
      onChange(`${current}${sep}${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const needsLeadingNewline = start > 0 && current[start - 1] !== '\n';
    const inserted = `${needsLeadingNewline ? '\n' : ''}${snippet}`;
    const next = `${current.slice(0, start)}${inserted}${current.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + inserted.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const formattedUpdatedAt = updatedAt
    ? new Date(updatedAt).toLocaleDateString('vi-VN')
    : 'Bản nháp hiện tại';

  return (
    <div>
      <div className="admin-cms-toolbar">
        <div className="admin-cms-toolbar-group" role="toolbar" aria-label="Công cụ định dạng nội dung">
          <button
            type="button"
            className="admin-cms-tool-btn"
            onClick={() => insertBlockLine('## Tiêu đề mục mới\n')}
            title="Chèn tiêu đề mục lớn (##)"
          >
            <Heading2 size={14} aria-hidden="true" />
            <span>Mục lớn</span>
          </button>
          <button
            type="button"
            className="admin-cms-tool-btn"
            onClick={() => insertBlockLine('### Tiêu đề mục phụ\n')}
            title="Chèn tiêu đề mục phụ (###)"
          >
            <Heading3 size={14} aria-hidden="true" />
            <span>Mục phụ</span>
          </button>
          <button
            type="button"
            className="admin-cms-tool-btn"
            onClick={() => wrapSelection('**', '**', 'nội dung in đậm')}
            title="In đậm (**chữ**)"
          >
            <Bold size={14} aria-hidden="true" />
            <span>Đậm</span>
          </button>
          <button
            type="button"
            className="admin-cms-tool-btn"
            onClick={() => insertBlockLine('- Nội dung gạch đầu dòng\n')}
            title="Chèn danh sách gạch đầu dòng (-)"
          >
            <List size={14} aria-hidden="true" />
            <span>Danh sách</span>
          </button>
          <button
            type="button"
            className="admin-cms-tool-btn"
            onClick={() => insertBlockLine('1. Nội dung đánh số\n')}
            title="Chèn danh sách đánh số (1.)"
          >
            <ListOrdered size={14} aria-hidden="true" />
            <span>Đánh số</span>
          </button>
          <button
            type="button"
            className="admin-cms-tool-btn"
            onClick={() => insertBlockLine('> Lưu ý quan trọng hiển thị nổi bật cho khách hàng.\n')}
            title="Chèn khung lưu ý nổi bật (>)"
          >
            <Quote size={14} aria-hidden="true" />
            <span>Lưu ý</span>
          </button>
          <button
            type="button"
            className="admin-cms-tool-btn"
            onClick={() => insertBlockLine(SAMPLE_TABLE_SNIPPET)}
            title="Chèn bảng biểu mẫu"
          >
            <Table size={14} aria-hidden="true" />
            <span>Bảng</span>
          </button>
          <button
            type="button"
            className="admin-cms-tool-btn"
            onClick={() => wrapSelection('`', '`', 'D-16')}
            title="Chèn mã nổi bật (`mã`)"
          >
            <Code size={14} aria-hidden="true" />
            <span>Mã</span>
          </button>
        </div>

        <div className="admin-cms-mode-switch" role="group" aria-label="Chế độ xem trình soạn thảo">
          <button
            type="button"
            className={`admin-cms-mode-btn ${viewMode === 'edit' ? 'is-active' : ''}`}
            onClick={() => setViewMode('edit')}
          >
            <PencilLine size={13} aria-hidden="true" />
            <span>Soạn</span>
          </button>
          <button
            type="button"
            className={`admin-cms-mode-btn ${viewMode === 'split' ? 'is-active' : ''}`}
            onClick={() => setViewMode('split')}
          >
            <Columns2 size={13} aria-hidden="true" />
            <span>Chia đôi</span>
          </button>
          <button
            type="button"
            className={`admin-cms-mode-btn ${viewMode === 'preview' ? 'is-active' : ''}`}
            onClick={() => setViewMode('preview')}
          >
            <Eye size={13} aria-hidden="true" />
            <span>Xem trước</span>
          </button>
        </div>
      </div>

      <div className={`admin-cms-workspace admin-cms-workspace--${viewMode}`}>
        {viewMode !== 'preview' && (
          <div className="admin-cms-editor-pane">
            <textarea
              ref={textareaRef}
              rows={20}
              className="form-control admin-cms-textarea"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Nhập hoặc dán nội dung trang (hỗ trợ ## Mục lớn, **in đậm**, - danh sách, > lưu ý, bảng Markdown)..."
              required
            />
          </div>
        )}

        {viewMode !== 'edit' && (
          <div className="admin-cms-preview-pane" aria-label="Xem trước hiển thị ngoài trang Khách hàng">
            <div className="admin-cms-preview-badge">Xem trước giao diện Khách hàng</div>
            <div className="admin-cms-preview-header">
              <div className="admin-cms-preview-title">{title || 'Tiêu đề trang'}</div>
              {subtitle && <div className="admin-cms-preview-subtitle">{subtitle}</div>}
              <div className="admin-cms-preview-date">
                <Calendar size={12} aria-hidden="true" />
                <span>Cập nhật lần cuối: {formattedUpdatedAt}</span>
              </div>
            </div>
            <div className="admin-cms-prose">
              {previewBlocks.length > 0 ? (
                renderPreviewBlocks(previewBlocks)
              ) : (
                <p className="admin-text-muted">Chưa có nội dung để xem trước.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SupportContentEditor;
