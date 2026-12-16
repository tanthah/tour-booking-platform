import { useState } from 'react';
import { Card, Col, Form, Row } from 'react-bootstrap';
import { Save, Trash2, Image as ImageIcon } from 'lucide-react';
import homeApi from '../api/home.api';
import { getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import {
  ConfirmDialog,
  ErrorState,
  GlobalAlert,
  ImageUploader,
  LoadingState,
  StatusBadge,
} from '../../../shared/components';

/**
 * SinglePageBannerTab — Quản lý banner 1 ảnh cho từng trang phụ (Ưu đãi / Tin tức).
 */
function SinglePageBannerTab({ pageConfig, banner, loading, error, onRetry, onChanged }) {
  const { showSuccess, showError } = useAdminFeedback();

  const [formData, setFormData] = useState(() => ({
    image_url: banner?.image_url || '',
    image_public_id: banner?.image_public_id || '',
    is_active: banner ? banner.is_active !== false : true,
  }));
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (loading && !banner) {
    return (
      <Card>
        <Card.Body>
          <LoadingState message={`Đang tải banner ${pageConfig.label}...`} />
        </Card.Body>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Card.Body>
          <ErrorState error={error} onRetry={onRetry} />
        </Card.Body>
      </Card>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.image_url) {
      setFormError(
        banner
          ? 'Vui lòng tải lên ảnh mới hoặc dùng nút "Xóa banner tùy chỉnh" nếu muốn gỡ ảnh.'
          : 'Vui lòng tải lên 1 ảnh banner trước khi lưu.'
      );
      return;
    }

    try {
      setSaving(true);
      await homeApi.upsertPageBanner(pageConfig.key, formData);
      showSuccess(`Đã lưu ảnh banner cho ${pageConfig.label}.`);
      onChanged();
    } catch (err) {
      const msg = getErrorMessage(err, `Không thể lưu banner ${pageConfig.label}`);
      setFormError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setDeleting(true);
      await homeApi.deletePageBanner(pageConfig.key);
      setShowDeleteConfirm(false);
      showSuccess(`Đã xóa banner tùy chỉnh của ${pageConfig.label}.`);
      onChanged();
    } catch (err) {
      showError(getErrorMessage(err, `Lỗi khi xóa banner ${pageConfig.label}`));
    } finally {
      setDeleting(false);
    }
  };

  const statusTone = !banner ? 'warning' : banner.is_active ? 'success' : 'danger';
  const statusLabel = !banner
    ? 'Chưa cấu hình (dùng mặc định)'
    : banner.is_active
      ? 'Đang hiển thị'
      : 'Đang ẩn (dùng mặc định)';

  return (
    <>
      <Card>
        <Card.Header className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <div className="fw-semibold">{pageConfig.title}</div>
            <div className="text-muted small">
              Áp dụng cho đường dẫn <code>{pageConfig.route}</code> · Tối đa 1 ảnh banner
            </div>
          </div>
          <StatusBadge label={statusLabel} tone={statusTone} />
        </Card.Header>

        <Form id={`page-banner-form-${pageConfig.key}`} onSubmit={handleSubmit}>
          <Card.Body>
            {formError && (
              <GlobalAlert
                variant="danger"
                message={formError}
                onClose={() => setFormError('')}
              />
            )}

            <Row className="g-4 align-items-start">
              <Col lg={5}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">
                    Ảnh Banner (1 ảnh) <span className="admin-required-mark">*</span>
                  </Form.Label>
                  <ImageUploader
                    folder="banners"
                    value={formData.image_url}
                    onChange={(url, publicId) => {
                      setFormError('');
                      setFormData((prev) => ({
                        ...prev,
                        image_url: url,
                        image_public_id: publicId || '',
                      }));
                    }}
                  />
                  <Form.Text className="text-muted d-block mt-2">
                    Khuyến nghị ảnh ngang tỷ lệ ~3:1 (VD: 1920x620px hoặc 1400x454px) để đồng bộ
                    kích thước với Trang chủ và Danh sách Tour.
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-2">
                  <Form.Check
                    type="switch"
                    id={`page-banner-active-${pageConfig.key}`}
                    label="Hiển thị banner tùy chỉnh trên website"
                    checked={formData.is_active}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, is_active: e.target.checked }))
                    }
                  />
                  <Form.Text className="text-muted">
                    Khi tắt hoặc chưa có ảnh tùy chỉnh, trang khách hàng sẽ tự động dùng banner mặc
                    định.
                  </Form.Text>
                </Form.Group>
              </Col>

              <Col lg={7}>
                <div className="fw-semibold mb-2">Xem trước tỷ lệ hiển thị</div>
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '1400 / 454',
                    borderRadius: 'var(--admin-radius-lg)',
                    overflow: 'hidden',
                    border: '1px solid var(--admin-border)',
                    backgroundColor: '#0c2340',
                    backgroundImage: formData.image_url
                      ? `url('${formData.image_url}')`
                      : 'linear-gradient(135deg, #0c2340 0%, #1e293b 65%, #ea580c 100%)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px',
                    color: '#ffffff',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, rgba(15, 23, 42, 0.34) 0%, rgba(15, 23, 42, 0.56) 100%)',
                    }}
                  />
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    {!formData.image_url && (
                      <div className="mb-2 opacity-75">
                        <ImageIcon size={28} aria-hidden="true" />
                      </div>
                    )}
                    <div className="fw-bold fs-5">{pageConfig.previewTitle}</div>
                    <div className="small opacity-75 mt-1">
                      {formData.image_url
                        ? pageConfig.previewSubtitle
                        : 'Chưa chọn ảnh banner — hãy tải lên 1 ảnh ngang ở cột bên trái'}
                    </div>
                  </div>
                </div>
                {banner?.updated_at && (
                  <div className="text-muted small mt-2">
                    Cập nhật gần nhất: {new Date(banner.updated_at).toLocaleString('vi-VN')}
                  </div>
                )}
              </Col>
            </Row>
          </Card.Body>

          <Card.Footer className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              {banner && (
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={saving || deleting}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  <span>Xóa banner tùy chỉnh</span>
                </button>
              )}
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving || deleting}>
              <Save size={16} aria-hidden="true" />
              <span>{saving ? 'Đang lưu...' : 'Lưu banner'}</span>
            </button>
          </Card.Footer>
        </Form>
      </Card>

      <ConfirmDialog
        show={showDeleteConfirm}
        title={`Xóa banner ${pageConfig.label}`}
        description={`Bạn có chắc muốn xóa ảnh banner tùy chỉnh của ${pageConfig.label}? Website khách hàng sẽ quay về banner mặc định.`}
        confirmText="Xóa banner"
        variant="danger"
        loading={deleting}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}

export default SinglePageBannerTab;
