import { useState, useEffect, useCallback } from 'react';
import { Form } from 'react-bootstrap';
import { Plus, Edit2, Trash2, CheckCircle, XCircle, RefreshCw, Grid } from 'lucide-react';
import articleService from '../api/news.api';
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import {
  AdminPageHeader,
  AdminDataTable,
  AdminSummaryCards,
  ActionButtons,
  AdminModal,
  ConfirmDialog,
  GlobalAlert,
} from '../../../shared/components';

function ArticleCategories() {
  const { showSuccess, showError } = useAdminFeedback();

  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [modalForm, setModalForm] = useState({ name: '', description: '', is_active: true });
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete confirm state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await articleService.getCategories();
      const list = res.data?.categories || [];
      setCategories(list);
      if (res.data?.summary) {
        setSummary(res.data.summary);
      } else {
        const activeCount = list.filter((c) => c.is_active).length;
        setSummary({
          total: list.length,
          active: activeCount,
          inactive: list.length - activeCount,
        });
      }
    } catch (err) {
      setError(parseAdminError(err, 'Không thể tải danh mục tin tức'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleOpenModal = (category = null) => {
    setEditingCategory(category);
    setModalError('');
    if (category) {
      setModalForm({
        name: category.name || '',
        description: category.description || '',
        is_active: category.is_active ?? true,
      });
    } else {
      setModalForm({ name: '', description: '', is_active: true });
    }
    setShowModal(true);
  };

  const handleSaveModal = async (e) => {
    e.preventDefault();
    setModalError('');
    if (!modalForm.name.trim()) {
      setModalError('Vui lòng nhập tên danh mục.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingCategory) {
        await articleService.updateCategory(editingCategory._id, modalForm);
        showSuccess('Cập nhật danh mục thành công.');
      } else {
        await articleService.createCategory(modalForm);
        showSuccess('Tạo danh mục mới thành công.');
      }
      setShowModal(false);
      fetchCategories();
    } catch (err) {
      const msg = getErrorMessage(err, 'Lưu danh mục thất bại');
      setModalError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (category) => {
    try {
      await articleService.toggleCategoryStatus(category._id, !category.is_active);
      setCategories((prev) =>
        prev.map((c) => (c._id === category._id ? { ...c, is_active: !c.is_active } : c))
      );
      setSummary((prev) => ({
        ...prev,
        active: prev.active + (category.is_active ? -1 : 1),
        inactive: prev.inactive + (category.is_active ? 1 : -1),
      }));
      showSuccess(
        `Đã ${!category.is_active ? 'kích hoạt' : 'tạm ẩn'} danh mục "${category.name}".`
      );
    } catch (err) {
      showError(getErrorMessage(err, 'Không thể đổi trạng thái danh mục'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await articleService.deleteCategory(deleteTarget._id);
      showSuccess(`Đã xóa danh mục "${deleteTarget.name}".`);
      setDeleteTarget(null);
      fetchCategories();
    } catch (err) {
      showError(getErrorMessage(err, 'Xóa danh mục thất bại'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      title: 'Tên danh mục',
      render: (cat) => <span className="admin-cell-strong">{cat.name}</span>,
    },
    {
      key: 'slug',
      title: 'Slug URL',
      render: (cat) => <code className="admin-code-text">{cat.slug}</code>,
    },
    {
      key: 'description',
      title: 'Mô tả',
      render: (cat) => <span className="admin-cell-sub">{cat.description || '—'}</span>,
    },
    {
      key: 'is_active',
      title: 'Trạng thái',
      width: '140px',
      render: (cat) => (
        <button
          type="button"
          onClick={() => handleToggleStatus(cat)}
          className={`admin-status-toggle ${cat.is_active ? 'admin-status-toggle--active' : 'admin-status-toggle--inactive'}`}
          title="Bấm để bật/tắt hoạt động"
        >
          {cat.is_active ? (
            <CheckCircle size={13} aria-hidden="true" />
          ) : (
            <XCircle size={13} aria-hidden="true" />
          )}
          <span>{cat.is_active ? 'Hoạt động' : 'Tạm ẩn'}</span>
        </button>
      ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      width: '120px',
      align: 'center',
      render: (cat) => (
        <ActionButtons
          actions={[
            {
              key: 'edit',
              icon: Edit2,
              title: 'Chỉnh sửa danh mục',
              onClick: () => handleOpenModal(cat),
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
    <div className="article-categories-page pb-4">
      <AdminPageHeader
        title="Quản lý Danh mục Tin tức"
        subtitle="Cấu hình danh mục bài viết, cẩm nang và kinh nghiệm du lịch"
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
              onClick={() => handleOpenModal()}
            >
              <Plus size={18} aria-hidden="true" />
              <span>Thêm danh mục mới</span>
            </button>
          </>
        }
      />

      <AdminSummaryCards
        columns={3}
        loading={loading && categories.length === 0}
        items={[
          {
            key: 'total',
            label: 'Tổng danh mục',
            value: summary.total,
            icon: Grid,
            tone: 'primary',
          },
          {
            key: 'active',
            label: 'Đang hiển thị',
            value: summary.active,
            icon: CheckCircle,
            tone: 'success',
          },
          {
            key: 'inactive',
            label: 'Đang tạm ẩn',
            value: summary.inactive,
            icon: XCircle,
            tone: 'neutral',
          },
        ]}
      />

      <AdminDataTable
        columns={columns}
        data={categories}
        loading={loading}
        error={error}
        onRetry={fetchCategories}
        emptyText="Chưa có danh mục tin tức nào."
      />

      <AdminModal
        show={showModal}
        onClose={() => setShowModal(false)}
        title={editingCategory ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
        loading={submitting}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowModal(false)}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="article-category-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Đang lưu...' : editingCategory ? 'Lưu thay đổi' : 'Tạo danh mục'}
            </button>
          </>
        }
      >
        <Form id="article-category-form" onSubmit={handleSaveModal}>
          {modalError && (
            <GlobalAlert
              variant="danger"
              message={modalError}
              onClose={() => setModalError('')}
            />
          )}

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              Tên danh mục <span className="admin-required-mark">*</span>
            </Form.Label>
            <Form.Control
              type="text"
              required
              placeholder="VD: Cẩm nang du lịch, Điểm đến..."
              value={modalForm.name}
              onChange={(e) => setModalForm({ ...modalForm, name: e.target.value })}
              autoFocus
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">Mô tả ngắn</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              placeholder="Mô tả nội dung danh mục này..."
              value={modalForm.description}
              onChange={(e) => setModalForm({ ...modalForm, description: e.target.value })}
            />
          </Form.Group>

          <Form.Group className="mb-2">
            <Form.Check
              type="switch"
              id="is-active-switch"
              label="Kích hoạt hiển thị công khai"
              checked={modalForm.is_active}
              onChange={(e) => setModalForm({ ...modalForm, is_active: e.target.checked })}
            />
          </Form.Group>
        </Form>
      </AdminModal>

      <ConfirmDialog
        show={Boolean(deleteTarget)}
        title="Xóa danh mục tin tức"
        description={
          deleteTarget
            ? `Bạn có chắc chắn muốn xóa danh mục "${deleteTarget.name}"?`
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

export default ArticleCategories;
