import { useState } from 'react';
import { Form, Row, Col } from 'react-bootstrap';
import { Edit2, Trash2, Eye, EyeOff } from 'lucide-react';
import homeApi from '../api/home.api';
import { getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import {
  AdminDataTable,
  ActionButtons,
  AdminModal,
  ConfirmDialog,
  GlobalAlert,
  ImageUploader,
  StatusBadge,
} from '../../../shared/components';

const INITIAL_FORM = {
  image_url: '',
  image_public_id: '',
  sort_order: 0,
  is_active: true,
};

function HomeBannerFormModal({ show, banner, defaultSortOrder, onClose, onSaved }) {
  const { showSuccess, showError } = useAdminFeedback();
  const [formData, setFormData] = useState(() =>
    banner
      ? {
          image_url: banner.image_url || '',
          image_public_id: banner.image_public_id || '',
          sort_order: banner.sort_order ?? 0,
          is_active: banner.is_active !== false,
        }
      : { ...INITIAL_FORM, sort_order: defaultSortOrder }
  );
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    if (submitting) return;
    onClose();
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
      if (banner) {
        await homeApi.updateBanner(banner._id, formData);
        showSuccess('Cập nhật ảnh banner trang chủ thành công.');
      } else {
        await homeApi.createBanner(formData);
        showSuccess('Thêm ảnh banner trang chủ mới thành công.');
      }
      onClose();
      onSaved();
    } catch (err) {
      const msg = getErrorMessage(err, 'Có lỗi xảy ra khi lưu ảnh banner');
      setModalError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminModal
      show={show}
      onClose={handleClose}
      title={banner ? 'Cập nhật Ảnh Banner Trang chủ' : 'Thêm Ảnh Banner Trang chủ mới'}
      loading={submitting}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClose}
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
            {submitting ? 'Đang lưu...' : banner ? 'Lưu thay đổi' : 'Thêm Ảnh'}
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
            Khuyến nghị ảnh ngang chất lượng cao (tỷ lệ ~3:1 hoặc 1920x620px).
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
  );
}

/**
 * HomeBannersTab — Quản lý danh sách nhiều ảnh Banner trình chiếu trên Trang Chủ.
 */
function HomeBannersTab({
  banners,
  loading,
  error,
  onRetry,
  onChanged,
  modalState,
  onOpenEdit,
  onCloseModal,
}) {
  const { showSuccess, showError } = useAdminFeedback();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleToggleActive = async (banner) => {
    try {
      await homeApi.updateBanner(banner._id, {
        is_active: !banner.is_active,
      });
      showSuccess(banner.is_active ? 'Đã ẩn ảnh banner.' : 'Đã hiển thị ảnh banner.');
      onChanged();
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
      onChanged();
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
              onClick: () => onOpenEdit(item),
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

  const modalKey = modalState.open
    ? `${modalState.banner?._id || 'create'}-${modalState.nonce}`
    : 'closed';

  return (
    <>
      <AdminDataTable
        columns={columns}
        data={banners}
        loading={loading}
        error={error}
        onRetry={onRetry}
        emptyText="Chưa có ảnh banner nào. Hãy bấm Thêm Ảnh để tải ảnh trình chiếu lên trang chủ."
      />

      {modalState.open && (
        <HomeBannerFormModal
          key={modalKey}
          show={modalState.open}
          banner={modalState.banner}
          defaultSortOrder={banners.length + 1}
          onClose={onCloseModal}
          onSaved={onChanged}
        />
      )}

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
    </>
  );
}

export default HomeBannersTab;
