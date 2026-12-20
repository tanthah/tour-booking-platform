import { useRef } from 'react';
import { FileEdit, Bold, List, ListOrdered, Link2 } from 'lucide-react';
import {
  EMAIL_PRESETS,
  EMAIL_THEME_COLORS,
  MERGE_TAGS_BY_SOURCE,
} from '../constants/emailsConstants';

export default function EmailEditor({
  sourceType,
  form,
  onChange,
  onApplyPreset,
}) {
  const bodyRef = useRef(null);
  const subjectRef = useRef(null);
  const allowedTags = MERGE_TAGS_BY_SOURCE[sourceType] || MERGE_TAGS_BY_SOURCE.manual;
  const compatiblePresets = EMAIL_PRESETS.filter(
    (preset) => !Array.isArray(preset.sourceTypes) || preset.sourceTypes.includes(sourceType)
  );
  const titlePlaceholder =
    sourceType === 'newsletter_subscribers'
      ? 'VD: Gửi mã giảm giá Hè 2026 / Tour mới cho khách đăng ký nhận tin'
      : sourceType === 'departure_filter'
        ? 'VD: Thông báo giờ tập trung đoàn Đà Nẵng 25/05'
        : 'VD: Gửi thông tin tour mới cho khách hàng';

  const insertAtCursor = (field, snippet) => {
    const el = field === 'subject' ? subjectRef.current : bodyRef.current;
    const current = String(form[field] || '');
    if (!el || typeof el.selectionStart !== 'number') {
      onChange({ [field]: `${current}${snippet}` });
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = `${current.slice(0, start)}${snippet}${current.slice(end)}`;
    onChange({ [field]: next });
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const wrapSelection = (prefix, suffix, placeholder) => {
    const el = bodyRef.current;
    const current = String(form.bodySource || '');
    if (!el || typeof el.selectionStart !== 'number') {
      onChange({ bodySource: `${current}${prefix}${placeholder}${suffix}` });
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = current.slice(start, end) || placeholder;
    const next = `${current.slice(0, start)}${prefix}${selected}${suffix}${current.slice(end)}`;
    onChange({ bodySource: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  return (
    <div className="card admin-stack-md">
      <div className="admin-row-between" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <div className="admin-row-gap-sm">
          <FileEdit size={18} className="admin-text-primary" />
          <h3 className="admin-panel-title" style={{ margin: 0 }}>
            2. Soạn nội dung email
          </h3>
        </div>

        <div className="admin-row-gap-sm">
          <label htmlFor="email-preset-select" className="admin-cell-sub" style={{ margin: 0 }}>
            Mẫu nhanh:
          </label>
          <select
            id="email-preset-select"
            className="form-control"
            style={{ width: 'auto', minWidth: '210px' }}
            value=""
            onChange={(e) => {
              const preset = compatiblePresets.find((p) => p.id === e.target.value);
              if (preset) onApplyPreset(preset);
            }}
          >
            <option value="">-- Chọn mẫu khởi đầu --</option>
            {compatiblePresets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="admin-grid-2">
        <div>
          <label htmlFor="email-campaign-title" className="form-label">
            Tên chiến dịch (nội bộ) <span className="admin-text-danger">*</span>
          </label>
          <input
            id="email-campaign-title"
            type="text"
            className="form-control"
            maxLength={160}
            value={form.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder={titlePlaceholder}
          />
        </div>

        <div>
          <div className="form-label">Màu dải tiêu đề email</div>
          <div className="admin-email-swatch-row">
            {EMAIL_THEME_COLORS.map((color) => {
              const active = form.themeColor === color.value;
              return (
                <button
                  key={color.value}
                  type="button"
                  className={`admin-email-swatch-btn ${active ? 'is-active' : ''}`}
                  onClick={() => onChange({ themeColor: color.value })}
                  title={color.label}
                >
                  <span className={`admin-email-swatch-dot ${color.swatchClass}`} />
                  <span>{color.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div>
        <div className="admin-row-between" style={{ marginBottom: '4px', flexWrap: 'wrap', gap: '6px' }}>
          <label htmlFor="email-subject" className="form-label" style={{ margin: 0 }}>
            Tiêu đề email <span className="admin-text-danger">*</span>
          </label>
          <div className="admin-email-chip-row">
            {allowedTags.map((tag) => (
              <button
                key={`subj-${tag.key}`}
                type="button"
                className="admin-email-tag-chip"
                onClick={() => insertAtCursor('subject', tag.token)}
                title={`Chèn ${tag.label} vào tiêu đề`}
              >
                + {tag.label}
              </button>
            ))}
          </div>
        </div>
        <input
          ref={subjectRef}
          id="email-subject"
          type="text"
          className="form-control"
          maxLength={280}
          value={form.subject}
          onChange={(e) => onChange({ subject: e.target.value })}
          placeholder="Nhập tiêu đề email gửi khách hàng..."
        />
      </div>

      <div>
        <div className="admin-row-between" style={{ marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
          <label htmlFor="email-body-source" className="form-label" style={{ margin: 0 }}>
            Nội dung (Markdown an toàn) <span className="admin-text-danger">*</span>
          </label>
          <div className="admin-email-toolbar">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="In đậm"
              onClick={() => wrapSelection('**', '**', 'chữ đậm')}
            >
              <Bold size={14} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Danh sách gạch đầu dòng"
              onClick={() => insertAtCursor('bodySource', '\n- Mục 1\n- Mục 2\n')}
            >
              <List size={14} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Danh sách đánh số"
              onClick={() => insertAtCursor('bodySource', '\n1. Bước 1\n2. Bước 2\n')}
            >
              <ListOrdered size={14} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Chèn liên kết an toàn (https://)"
              onClick={() => wrapSelection('[', '](https://tourgo.vn)', 'Xem chi tiết')}
            >
              <Link2 size={14} />
            </button>
          </div>
        </div>

        <div className="admin-email-chip-row" style={{ marginBottom: '8px' }}>
          <span className="admin-cell-sub">Chèn biến cá nhân hóa:</span>
          {allowedTags.map((tag) => (
            <button
              key={`body-${tag.key}`}
              type="button"
              className="admin-email-tag-chip"
              onClick={() => insertAtCursor('bodySource', tag.token)}
            >
              {tag.token} ({tag.label})
            </button>
          ))}
        </div>

        <textarea
          ref={bodyRef}
          id="email-body-source"
          rows={9}
          className="form-control"
          value={form.bodySource}
          onChange={(e) => onChange({ bodySource: e.target.value })}
          placeholder="Nhập nội dung email. Hỗ trợ **in đậm**, danh sách - ..., danh sách 1. ..., và liên kết [nhãn](https://...)"
        />
      </div>

      <div className="admin-grid-3">
        <div>
          <label htmlFor="email-cta-label" className="form-label">
            Nhãn nút CTA (tùy chọn)
          </label>
          <input
            id="email-cta-label"
            type="text"
            className="form-control"
            maxLength={80}
            value={form.ctaLabel}
            onChange={(e) => onChange({ ctaLabel: e.target.value })}
            placeholder="VD: Xem lịch trình tour"
          />
        </div>
        <div>
          <label htmlFor="email-cta-url" className="form-label">
            Đường dẫn nút CTA (https://)
          </label>
          <input
            id="email-cta-url"
            type="url"
            className="form-control"
            maxLength={500}
            value={form.ctaUrl}
            onChange={(e) => onChange({ ctaUrl: e.target.value })}
            placeholder="https://tourgo.vn/my-orders"
          />
        </div>
        <div>
          <label htmlFor="email-reply-to" className="form-label">
            Reply-To (tùy chọn)
          </label>
          <input
            id="email-reply-to"
            type="email"
            className="form-control"
            maxLength={160}
            value={form.replyTo}
            onChange={(e) => onChange({ replyTo: e.target.value })}
            placeholder="dieuhanh@tourgo.vn"
          />
        </div>
      </div>
    </div>
  );
}
