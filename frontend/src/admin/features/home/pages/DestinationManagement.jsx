import { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Edit2, Trash2, RefreshCw, Eye, EyeOff, Link as LinkIcon } from 'lucide-react';
import homeApi from '../api/home.api';
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import DestinationFormModal from '../components/DestinationFormModal';
import {
  MAX_DESTINATIONS,
  INITIAL_DESTINATION_FORM,
  buildPreviewTargetUrl,
  validateDestinationForm,
  mapDestinationToForm,
} from '../components/destination.utils';
import {
  AdminPageHeader,
  AdminDataTable,
  ActionButtons,
  ConfirmDialog,
  StatusBadge,
} from '../../../shared/components';

/**
 * DestinationManagement — Quản lý mục Điểm đến nổi bật ngay dưới Banner Trang Chủ.
 */
function DestinationManagement() {
  const { showSuccess, showError } = useAdminFeedback();

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tourDestinations, setTourDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(INITIAL_DESTINATION_FORM);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [listRes, optionsRes] = await Promise.all([
        homeApi.getDestinations(),
        homeApi.getDestinationOptions(),
      ]);
      setItems(Array.isArray(listRes?.data) ? listRes.data : []);
      setCategories(optionsRes?.data?.categories || []);
      setTourDestinations(optionsRes?.data?.destinations || []);
    } catch (err) {
      setError(parseAdminError(err, 'Không thể tải danh sách điểm đến'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const activeCount = useMemo(
    () => items.filter((item) => item.is_active !== false).length,
    [items]
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setModalError('');
    setFormData({
      ...INITIAL_DESTINATION_FORM,
      sort_order: items.length + 1,
      is_active: activeCount < MAX_DESTINATIONS,
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setModalError('');
    setFormData(mapDestinationToForm(item));
    setShowModal(true);
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setShowModal(false);
    setEditingItem(null);
    setModalError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    const validationError = validateDestinationForm(formData);
    if (validationError) {
      setModalError(validationError);
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        category_ref: formData.link_type === 'CATEGORY' ? formData.category_ref : null,
      };
      if (editingItem) {
        await homeApi.updateDestination(editingItem._id, payload);
        showSuccess('Cập nhật điểm đến thành công.');
      } else {
        await homeApi.createDestination(payload);
        showSuccess('Thêm điểm đến mới thành công.');
      }
      setShowModal(false);
      setEditingItem(null);
      fetchData();
    } catch (err) {
      const msg = getErrorMessage(err, 'Có lỗi xảy ra khi lưu mục điểm đến');
      setModalError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item) => {
    try {
      await homeApi.updateDestination(item._id, { is_active: !item.is_active });
      showSuccess(item.is_active ? 'Đã ẩn mục điểm đến.' : 'Đã bật hiển thị mục điểm đến.');
      fetchData();
    } catch (err) {
      showError(getErrorMessage(err, 'Không thể cập nhật trạng thái điểm đến'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await homeApi.deleteDestination(deleteTarget._id);
      showSuccess(`Đã xóa mục điểm đến "${deleteTarget.title}".`);
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      showError(getErrorMessage(err, 'Lỗi khi xóa mục điểm đến'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'image',
      title: 'Ảnh',
      width: '90px',
      align: 'center',
      render: (item) => (
        <img src={item.image_url} alt={item.title} className="admin-thumb-md" />
      ),
    },
    {
      key: 'title',
      title: 'Tên hiển thị & Mô tả',
      render: (item) => (
        <div>
          <div className="admin-cell-strong">{item.title}</div>
          {item.subtitle && <div className="admin-cell-sub">{item.subtitle}</div>}
        </div>
      ),
    },
    {
      key: 'link',
      title: 'Nguồn lọc & Đường dẫn',
      render: (item) => {
        const badgeLabel =
          item.link_type === 'CATEGORY'
            ? item.category_ref?.parent_id
              ? 'Danh mục con'
              : 'Danh mục cha'
            : item.link_type === 'DESTINATION'
              ? 'Điểm đến Tour'
              : 'URL tùy chỉnh';

        const sourceLabel =
          item.link_type === 'CATEGORY'
            ? item.category_ref?.name || '(Danh mục đã xóa)'
            : item.link_value;

        return (
          <div>
            <div className="admin-row-gap-sm">
              <StatusBadge label={badgeLabel} tone="neutral" />
              <span className="admin-cell-strong">{sourceLabel}</span>
            </div>
            <div className="admin-link-preview">
              <LinkIcon size={12} aria-hidden="true" />
              <span>{buildPreviewTargetUrl(item)}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'sort_order',
      title: 'Thứ tự',
      width: '80px',
      align: 'center',
      render: (item) => <span className="admin-cell-strong">{item.sort_order ?? 0}</span>,
    },
    {
      key: 'is_active',
      title: 'Trạng thái',
      width: '115px',
      align: 'center',
      render: (item) => (
        <StatusBadge
          label={item.is_active ? 'Đang bật' : 'Đang ẩn'}
          tone={item.is_active ? 'success' : 'danger'}
        />
      ),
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
              title: item.is_active ? 'Ẩn khỏi trang chủ' : 'Hiển thị lên trang chủ',
              onClick: () => handleToggleActive(item),
              variant: 'view',
            },
            {
              key: 'edit',
              icon: Edit2,
              title: 'Chỉnh sửa',
              onClick: () => openEditModal(item),
              variant: 'edit',
            },
            {
              key: 'delete',
              icon: Trash2,
              title: 'Xóa',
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
        title="Quản lý Điểm đến Trang Chủ"
        subtitle={`Cấu hình các thẻ điểm đến ngay dưới Banner (${activeCount}/${MAX_DESTINATIONS} đang hiển thị — tổng ${items.length} thẻ, thẻ ẩn không tính vào giới hạn)`}
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchData}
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
              title="Thêm thẻ điểm đến mới"
            >
              <Plus size={18} aria-hidden="true" />
              <span>Thêm Điểm đến ({activeCount}/{MAX_DESTINATIONS} hiện)</span>
            </button>
          </>
        }
      />

      <AdminDataTable
        columns={columns}
        data={items}
        loading={loading}
        error={error}
        onRetry={fetchData}
        emptyText="Chưa có mục điểm đến nào."
      />

      <DestinationFormModal
        show={showModal}
        onHide={handleCloseModal}
        editingItem={editingItem}
        formData={formData}
        setFormData={setFormData}
        categories={categories}
        tourDestinations={tourDestinations}
        submitting={submitting}
        error={modalError}
        onClearError={() => setModalError('')}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        show={Boolean(deleteTarget)}
        title="Xóa mục điểm đến"
        description={
          deleteTarget
            ? `Bạn có chắc chắn muốn xóa mục điểm đến "${deleteTarget.title}"?`
            : ''
        }
        confirmText="Xóa điểm đến"
        variant="danger"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default DestinationManagement;
