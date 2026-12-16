import { useState, useMemo, useEffect } from 'react';
import { Save, ExternalLink, Sparkles, Clock, User as UserIcon } from 'lucide-react';
import supportAdminService from '../api/support.api';
import {
  LoadingState,
  ErrorState,
  GlobalAlert,
  StatusBadge,
  ConfirmDialog,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';
import { extractSupportDocumentSource } from '../../../../shared/utils/supportMarkdown';
import { SUPPORT_PAGE_META, DEFAULT_PAGE_PRESETS } from '../constants/supportConfig';
import SupportContentEditor from './SupportContentEditor';

const buildFormFromPage = (page) => ({
  title: page?.title || '',
  subtitle: page?.subtitle || '',
  content: extractSupportDocumentSource(page),
  is_active: page?.is_active !== false,
});

const ContentPagesTab = ({
  page,
  selectedSlug = 'about',
  loading = false,
  loadError = '',
  onRetry,
  onSaved,
  onDirtyChange,
}) => {
  const { showSuccess, showError, showInfo } = useAdminFeedback();

  const initialSnapshot = useMemo(() => buildFormFromPage(page), [page]);
  const [formState, setFormState] = useState(initialSnapshot);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [showPresetConfirm, setShowPresetConfirm] = useState(false);

  const currentMeta = SUPPORT_PAGE_META[selectedSlug] || {
    label: page?.title || selectedSlug,
    publicPath: '/',
    groupLabel: 'Trang nội dung',
  };

  const isDirty = useMemo(() => {
    if (!page) return false;
    return (
      formState.title !== initialSnapshot.title ||
      formState.subtitle !== initialSnapshot.subtitle ||
      formState.content !== initialSnapshot.content ||
      formState.is_active !== initialSnapshot.is_active
    );
  }, [page, formState, initialSnapshot]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const handleApplyPreset = () => {
    const preset = DEFAULT_PAGE_PRESETS[selectedSlug];
    if (!preset) return;
    setFormState((prev) => ({
      ...prev,
      title: preset.title,
      subtitle: preset.subtitle,
      content: preset.content,
    }));
    setShowPresetConfirm(false);
    showInfo(
      'Đã nạp nội dung mẫu chuẩn vào khung soạn thảo. Hãy kiểm tra và bấm "Lưu trang" để áp dụng.'
    );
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
        sections: [],
        is_active: formState.is_active,
      });
      showSuccess(`Đã lưu nội dung trang "${currentMeta.label}" thành công!`);
      onSaved?.(res.data);
    } catch (err) {
      const msg = parseAdminError(err, 'Cập nhật thất bại.').message;
      setSaveError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <LoadingState message="Đang tải nội dung trang..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card">
        <ErrorState
          title="Không thể tải trang nội dung"
          message={loadError}
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="card">
        <ErrorState
          title="Không tìm thấy trang nội dung"
          message="Trang yêu cầu chưa được khởi tạo trong hệ thống."
          onRetry={onRetry}
        />
      </div>
    );
  }

  const presetAvailable = Boolean(DEFAULT_PAGE_PRESETS[selectedSlug]);
  const updatedByName = page?.updated_by?.full_name || page?.updated_by?.email || 'Hệ thống';

  return (
    <div className="card">
      <div className="admin-card-header-row">
        <div>
          <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
            <h3 className="admin-panel-title" style={{ margin: 0 }}>
              {currentMeta.label}
            </h3>
            <StatusBadge
              tone={formState.is_active ? 'success' : 'neutral'}
              label={formState.is_active ? 'Đang công khai' : 'Đang ẩn'}
            />
            {isDirty && <StatusBadge tone="warning" label="Chưa lưu thay đổi" />}
          </div>
          <div className="admin-cms-meta-row">
            <span className="admin-mono">{currentMeta.publicPath}</span>
            {page?.updated_at && (
              <span>
                <Clock size={12} aria-hidden="true" /> Cập nhật:{' '}
                {new Date(page.updated_at).toLocaleString('vi-VN')}
              </span>
            )}
            <span>
              <UserIcon size={12} aria-hidden="true" /> {updatedByName}
            </span>
          </div>
        </div>

        <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          {presetAvailable && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowPresetConfirm(true)}
              disabled={saving}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Nạp nội dung mẫu chuẩn</span>
            </button>
          )}
          <a
            href={currentMeta.publicPath}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-primary btn-sm"
          >
            <ExternalLink size={14} aria-hidden="true" />
            <span>Xem trang</span>
          </a>
        </div>
      </div>

      {saveError && (
        <GlobalAlert variant="error" message={saveError} onDismiss={() => setSaveError('')} />
      )}

      <form onSubmit={handleSubmit} className="admin-stack-md">
        <div className="admin-grid-2">
          <div>
            <label htmlFor="support-page-title" className="form-label">
              Tiêu đề trang <span className="admin-text-danger">*</span>
            </label>
            <input
              id="support-page-title"
              type="text"
              className="form-control"
              value={formState.title}
              onChange={(e) => setFormState((prev) => ({ ...prev, title: e.target.value }))}
              required
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '8px' }}>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formState.is_active}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, is_active: e.target.checked }))
                }
              />
              <span>Hiển thị công khai trên website khách hàng</span>
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="support-page-subtitle" className="form-label">
            Mô tả ngắn (hiển thị ngay dưới tiêu đề)
          </label>
          <input
            id="support-page-subtitle"
            type="text"
            className="form-control"
            value={formState.subtitle}
            onChange={(e) => setFormState((prev) => ({ ...prev, subtitle: e.target.value }))}
            placeholder="Mô tả ngắn gọn nội dung trang..."
          />
        </div>

        <div>
          <label className="form-label">
            Nội dung trang <span className="admin-text-danger">*</span>
          </label>
          <SupportContentEditor
            title={formState.title}
            subtitle={formState.subtitle}
            value={formState.content}
            updatedAt={page?.updated_at}
            onChange={(nextContent) =>
              setFormState((prev) => ({ ...prev, content: nextContent }))
            }
          />
        </div>

        <div
          className="admin-row-gap-sm"
          style={{ justifyContent: 'flex-end', paddingTop: '4px' }}
        >
          {isDirty && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => setFormState(initialSnapshot)}
            >
              Hoàn tác
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} aria-hidden="true" />
            <span>{saving ? 'Đang lưu...' : 'Lưu trang'}</span>
          </button>
        </div>
      </form>

      <ConfirmDialog
        show={showPresetConfirm}
        title="Nạp nội dung mẫu chuẩn?"
        message={`Nội dung mẫu chuẩn nghiệp vụ TourGo cho "${currentMeta.label}" sẽ được điền vào khung soạn thảo để bạn xem trước. Dữ liệu trong hệ thống chỉ thay đổi sau khi bạn bấm "Lưu trang".`}
        confirmText="Nạp vào khung soạn thảo"
        cancelText="Hủy"
        variant="primary"
        onConfirm={handleApplyPreset}
        onCancel={() => setShowPresetConfirm(false)}
      />
    </div>
  );
};

export default ContentPagesTab;
