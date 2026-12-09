import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import supportAdminService from '../api/support.api';
import { LoadingState, ErrorState, GlobalAlert } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

const SLUG_LABELS = {
  about: 'Giới thiệu (Về TourGo)',
  terms: 'Điều khoản sử dụng',
  privacy: 'Chính sách bảo mật',
  'guide-booking': 'Hướng dẫn đặt tour',
  'guide-payment': 'Hướng dẫn thanh toán',
  'guide-refund': 'Chính sách Hoàn / Hủy tour',
};

const extractDocumentText = (page) => {
  if (!page) return '';
  if (page.content && page.content.trim()) return page.content;
  if (Array.isArray(page.sections) && page.sections.length > 0) {
    return page.sections.map((s) => `${s.heading}\n${s.body}`).join('\n\n');
  }
  return '';
};

const ContentPagesTab = ({ onChanged }) => {
  const { showSuccess, showError } = useAdminFeedback();

  const [pages, setPages] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState('about');
  const [formState, setFormState] = useState({
    title: '',
    subtitle: '',
    content: '',
    is_active: true,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadPages() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await supportAdminService.getPages();
        if (!active) return;
        const list = res.data || [];
        setPages(list);
        const current = list.find((p) => p.slug === 'about') || list[0];
        if (current) {
          setSelectedSlug(current.slug);
          setFormState({
            title: current.title || '',
            subtitle: current.subtitle || '',
            content: extractDocumentText(current),
            is_active: current.is_active !== false,
          });
        }
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setLoadError(parseAdminError(err, 'Không thể tải danh sách trang.').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPages();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleSelectPage = (page) => {
    setSelectedSlug(page.slug);
    setSaveError('');
    setFormState({
      title: page.title || '',
      subtitle: page.subtitle || '',
      content: extractDocumentText(page),
      is_active: page.is_active !== false,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const res = await supportAdminService.updatePage(selectedSlug, {
        title: formState.title,
        subtitle: formState.subtitle,
        content: formState.content,
        is_active: formState.is_active,
      });
      const updated = res.data;
      setPages((prev) => prev.map((p) => (p.slug === selectedSlug ? updated : p)));
      showSuccess('Đã lưu cập nhật nội dung văn bản thành công!');
      onChanged?.();
    } catch (err) {
      const msg = parseAdminError(err, 'Cập nhật thất bại.').message;
      setSaveError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Đang tải danh sách trang nội dung..." />;
  }

  if (loadError) {
    return (
      <ErrorState
        title="Không thể tải trang nội dung"
        message={loadError}
        onRetry={() => setReloadKey((k) => k + 1)}
      />
    );
  }

  return (
    <div className="admin-grid-sidebar">
      <div className="card admin-card-flush">
        <div className="admin-perm-group-header">Chọn trang cần sửa</div>
        <div>
          {pages.map((page) => (
            <button
              key={page.slug}
              type="button"
              onClick={() => handleSelectPage(page)}
              className={`admin-team-member-btn ${page.slug === selectedSlug ? 'is-selected' : ''}`}
            >
              <span className="admin-cell-strong" style={{ fontSize: '0.85rem' }}>
                {SLUG_LABELS[page.slug] || page.title}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {saveError && (
          <GlobalAlert variant="error" message={saveError} onDismiss={() => setSaveError('')} />
        )}

        <form onSubmit={handleSubmit} className="admin-stack-sm">
          <div className="admin-grid-2">
            <div>
              <label className="form-label">
                Tiêu đề trang <span className="admin-text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                value={formState.title}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                required
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '8px' }}>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={formState.is_active}
                  onChange={(e) => setFormState({ ...formState, is_active: e.target.checked })}
                />
                <span>Hiển thị công khai</span>
              </label>
            </div>
          </div>

          <div>
            <label className="form-label">Mô tả ngắn</label>
            <input
              type="text"
              className="form-control"
              value={formState.subtitle}
              onChange={(e) => setFormState({ ...formState, subtitle: e.target.value })}
            />
          </div>

          <div>
            <label className="form-label">
              Nội dung văn bản <span className="admin-text-danger">*</span>
            </label>
            <small className="admin-field-help" style={{ marginBottom: '8px' }}>
              Bạn có thể dán trực tiếp toàn bộ văn bản vào đây. Các dòng bắt đầu bằng I), II), 1.,
              2. sẽ tự động in đậm thành đề mục, dòng bắt đầu bằng • hoặc - sẽ hiển thị dạng gạch
              đầu dòng.
            </small>
            <textarea
              rows={18}
              className="form-control"
              value={formState.content}
              onChange={(e) => setFormState({ ...formState, content: e.target.value })}
              placeholder="Nhập hoặc dán nội dung văn bản tại đây..."
              style={{ lineHeight: 1.65 }}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              <span>{saving ? 'Đang lưu...' : 'Lưu văn bản'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ContentPagesTab;
