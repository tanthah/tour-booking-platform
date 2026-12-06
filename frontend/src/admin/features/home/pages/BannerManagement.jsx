import { useState, useEffect, useCallback } from 'react';
import { Form, Row, Col } from 'react-bootstrap';
import { Plus, Edit2, Trash2, RefreshCw, Eye, EyeOff } from 'lucide-react';
import homeApi from '../api/home.api';
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import {
  AdminPageHeader,
  AdminDataTable,
  ActionButtons,
  AdminModal,
  ConfirmDialog,
  GlobalAlert,
  ImageUploader,
  StatusBadge,
} from '../../../shared/components';

const MAX_BANNERS = 8;

const INITIAL_FORM = {
  image_url: '',
  image_public_id: '',
  sort_order: 0,
  is_active: true,
};

/**
 * BannerManagement — Quản lý danh sách ảnh Banner trình chiếu trên Trang Chủ.
 */
function BannerManagement() {
  const { showSuccess, showWarning, showError } = useAdminFeedback();

  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchBanners = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await homeApi.getBanners();
      setBanners(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(parseAdminError(err, 'Không thể tải danh sách ảnh banner'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const openCreateModal = () => {
    if (banners.length >= MAX_BANNERS) {
      showWarning(`Hệ thống chỉ cho phép tối đa ${MAX_BANNERS} ảnh banner trang chủ.`);
      return;
    }
    setEditingBanner(null);
    setModalError('');
    setFormData({ ...INITIAL_FORM, sort_order: banners.length + 1 });
    setShowModal(true);
  };

  const openEditModal = (banner) => {
    setEditingBanner(banner);
    setModalError('');
    setFormData({
      image_url: banner.image_url || '',
      image_public_id: banner.image_public_id || '',
      sort_order: banner.sort_order ?? 0,
      is_active: banner.is_active !== false,
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setShowModal(false);
    setEditingBanner(null);
    setModalError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    if (!formData.image_url) {
      setModalError('Vui lòng tải lên ảnh banner.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingBanner) {
        await homeApi.updateBanner(editingBanner._id, formData);
        showSuccess('Cập nhật ảnh banner thành công.');
      } else {
        await homeApi.createBanner(formData);
        showSuccess('Thêm ảnh banner mới thành công.');
      }
      setShowModal(false);
      setEditingBanner(null);
      fetchBanners();
    } catch (err) {
      const msg = getErrorMessage(err, 'Có lỗi xảy ra khi lưu ảnh banner');
      setModalError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (banner) => {
    try {
      await homeApi.updateBanner(banner._id, {
        is_active: !banner.is_active,
      });
      showSuccess(banner.is_active ? 'Đã ẩn ảnh banner.' : 'Đã hiển thị ảnh banner.');
      fetchBanners();
    } catch (err) {
      showError(getErrorMessage(err, 'Không thể cập nhật trạng thái ảnh banner'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await homeApi.deleteBanner(deleteTarget._id);
      showSuccess('Đã xóa ảnh banner.');
      setDeleteTarget(null);
      fetchBanners();
    } catch (err) {
      showError(getErrorMessage(err, 'Lỗi khi xóa ảnh banner'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'image',
      title: 'Ảnh Banner',
      width: '240px',
      align: 'center',
      render: (item) => (
        <img src={item.image_url} alt="Banner trang chủ" className="admin-thumb-banner" />
      ),
    },
    {
      key: 'sort_order',
      title: 'Thứ tự hiển thị',
      width: '140px',
      align: 'center',
      render: (item) => <span className="admin-cell-strong">{item.sort_order ?? 0}</span>,
    },
    {
      key: 'is_active',
      title: 'Trạng thái',
      width: '140px',
      align: 'center',
      render: (item) => (
        <StatusBadge
          label={item.is_active ? 'Đang hiển thị' : 'Đang ẩn'}
          tone={item.is_active ? 'success' : 'danger'}
        />
      ),
    },
    {
      key: 'created_at',
      title: 'Ngày cập nhật',
      render: (item) =>
        item.updated_at || item.created_at
          ? new Date(item.updated_at || item.created_at).toLocaleDateString('vi-VN')
          : '-',
    },
    {
      key: 'actions',
      title: 'Hành động',
      width: '140px',
      align: 'center',
      render: (item) => (
        <ActionButtons
          actions={[
            {
              key: 'toggle',
              icon: item.is_active ? EyeOff : Eye,
              title: item.is_active ? 'Ẩn ảnh banner' : 'Hiển thị ảnh banner',
              onClick: () => handleToggleActive(item),
              variant: 'view',
            },
            {
              key: 'edit',
              icon: Edit2,
              title: 'Chỉnh sửa ảnh banner',
              onClick: () => openEditModal(item),
              variant: 'edit',
            },
            {
              key: 'delete',
              icon: Trash2,
              title: 'Xóa ảnh banner',
              onClick: () => setDeleteTarget(item),
              variant: 'delete',
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Ảnh Banner Trang Chủ"
        subtitle={`Tải lên và sắp xếp danh sách ảnh trình chiếu tự động trên trang chủ (${banners.length}/${MAX_BANNERS} ảnh)`}
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchBanners}
              disabled={loading}
              title="Làm mới danh sách"
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} aria-hidden="true" />
              <span>Làm mới</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={openCreateModal}
              disabled={banners.length >= MAX_BANNERS}
              title={
                banners.length >= MAX_BANNERS
                  ? `Đã đạt giới hạn tối đa ${MAX_BANNERS} ảnh`
                  : 'Thêm ảnh banner mới'
              }
            >
              <Plus size={18} aria-hidden="true" />
              <span>Thêm Ảnh ({banners.length}/{MAX_BANNERS})</span>
            </button>
          </>
        }
      />

      <AdminDataTable
        columns={columns}
        data={banners}
        loading={loading}
        error={error}
        onRetry={fetchBanners}
        emptyText="Chưa có ảnh banner nào. Hãy bấm Thêm Ảnh để tải ảnh trình chiếu lên trang chủ."
      />

      <AdminModal
        show={showModal}
        onClose={handleCloseModal}
        title={editingBanner ? 'Cập nhật Ảnh Banner' : 'Thêm Ảnh Banner mới'}
        loading={submitting}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCloseModal}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="banner-modal-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Đang lưu...' : editingBanner ? 'Lưu thay đổi' : 'Thêm Ảnh'}
            </button>
          </>
        }
      >
        <Form id="banner-modal-form" onSubmit={handleSubmit}>
          {modalError && (
            <GlobalAlert
              variant="danger"
              message={modalError}
              onClose={() => setModalError('')}
            />
          )}

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              Ảnh Banner <span className="admin-required-mark">*</span>
            </Form.Label>
            <ImageUploader
              folder="banners"
              value={formData.image_url}
              onChange={(url, publicId) => {
                setModalError('');
                setFormData((prev) => ({
                  ...prev,
                  image_url: url,
                  image_public_id: publicId || '',
                }));
              }}
            />
            <Form.Text className="text-muted">
              Khuyến nghị ảnh ngang chất lượng cao (tỷ lệ 16:9 hoặc 1920x600px).
            </Form.Text>
          </Form.Group>

          <Row className="align-items-center">
            <Col xs={6}>
              <Form.Group className="mb-2">
                <Form.Label className="fw-semibold">Thứ tự hiển thị</Form.Label>
                <Form.Control
                  type="number"
                  min={0}
                  value={formData.sort_order}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, sort_order: Number(e.target.value) || 0 }))
                  }
                />
              </Form.Group>
            </Col>
            <Col xs={6} className="pt-3">
              <Form.Check
                type="switch"
                id="banner-active-switch"
                label="Hiển thị trên trang chủ"
                checked={formData.is_active}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, is_active: e.target.checked }))
                }
              />
            </Col>
          </Row>
        </Form>
      </AdminModal>

      <ConfirmDialog
        show={Boolean(deleteTarget)}
        title="Xóa ảnh banner"
        description="Bạn có chắc chắn muốn xóa ảnh banner này khỏi trang chủ?"
        confirmText="Xóa ảnh"
        variant="danger"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default BannerManagement;
