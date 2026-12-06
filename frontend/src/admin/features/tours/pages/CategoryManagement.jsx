import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, RefreshCw } from 'lucide-react';
import axiosAdmin from '../../../shared/lib/api-client';
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import {
  AdminPageHeader,
  AdminDataTable,
  StatusBadge,
  ActionButtons,
  ConfirmDialog,
} from '../../../shared/components';

const API_URL = '/categories';

const STATUS_MAP = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  INACTIVE: { label: 'Ngừng', tone: 'danger' },
};

/**
 * CategoryManagement — Trang quản lý danh sách Danh mục Tour.
 */
function Categories() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axiosAdmin.get(API_URL);
      setCategories(res.data?.categories || res.data || []);
    } catch (err) {
      setError(parseAdminError(err, 'Không thể tải danh sách danh mục'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await axiosAdmin.delete(`${API_URL}/${deleteTarget._id}`);
      showSuccess(`Đã xóa danh mục "${deleteTarget.name}".`);
      setDeleteTarget(null);
      fetchCategories();
    } catch (err) {
      showError(getErrorMessage(err, 'Lỗi khi xóa danh mục'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'image',
      title: 'Ảnh',
      width: '80px',
      align: 'center',
      render: (cat) =>
        cat.image ? (
          <img src={cat.image} alt={cat.name} className="admin-thumb-sm" />
        ) : (
          <div className="admin-thumb-placeholder" aria-hidden="true" />
        ),
    },
    {
      key: 'name',
      title: 'Tên danh mục',
      render: (cat) => <span className="admin-cell-strong">{cat.name}</span>,
    },
    {
      key: 'parent',
      title: 'Danh mục cha',
      width: '180px',
      render: (cat) => {
        if (!cat.parent_id) {
          return <StatusBadge label="Danh mục gốc" tone="primary" />;
        }
        const parentName = typeof cat.parent_id === 'object' ? cat.parent_id?.name : cat.parent_id;
        return <span>{parentName || '-'}</span>;
      },
    },
    {
      key: 'slug',
      title: 'Slug',
      render: (cat) => <code className="admin-code-text">{cat.slug}</code>,
    },
    {
      key: 'description',
      title: 'Mô tả',
      render: (cat) => <span className="admin-cell-sub">{cat.description || '-'}</span>,
    },
    {
      key: 'position',
      title: 'Vị trí',
      width: '90px',
      align: 'center',
      render: (cat) => cat.position ?? 0,
    },
    {
      key: 'status',
      title: 'Trạng thái',
      width: '120px',
      render: (cat) => <StatusBadge status={cat.status} statusMap={STATUS_MAP} />,
    },
    {
      key: 'actions',
      title: 'Hành động',
      width: '120px',
      align: 'center',
      render: (cat) => (
        <ActionButtons
          actions={[
            {
              key: 'edit',
              icon: Edit2,
              title: 'Chỉnh sửa danh mục',
              onClick: () => navigate(`/admin/categories/edit/${cat._id}`),
              variant: 'edit',
            },
            {
              key: 'delete',
              icon: Trash2,
              title: 'Xóa danh mục',
              onClick: () => setDeleteTarget(cat),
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
        title="Quản lý Danh mục"
        subtitle="Cấu hình cây danh mục tour trong nước và quốc tế hiển thị trên trang chủ và menu"
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchCategories}
              disabled={loading}
              title="Làm mới danh sách"
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} aria-hidden="true" />
              <span>Làm mới</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/admin/categories/create')}
            >
              <Plus size={18} aria-hidden="true" />
              <span>Thêm Danh mục mới</span>
            </button>
          </>
        }
      />

      <AdminDataTable
        columns={columns}
        data={categories}
        loading={loading}
        error={error}
        onRetry={fetchCategories}
        emptyText="Chưa có dữ liệu danh mục nào."
      />

      <ConfirmDialog
        show={Boolean(deleteTarget)}
        title="Xóa danh mục Tour"
        description={
          deleteTarget
            ? `Bạn có chắc chắn muốn xóa danh mục "${deleteTarget.name}"? Thao tác này không thể hoàn tác.`
            : ''
        }
        confirmText="Xóa danh mục"
        variant="danger"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default Categories;
