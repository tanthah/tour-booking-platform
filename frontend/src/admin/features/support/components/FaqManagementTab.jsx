import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import supportAdminService from '../api/support.api';
import {
  AdminDataTable,
  StatusBadge,
  ActionButtons,
  AdminModal,
  ConfirmDialog,
  GlobalAlert,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

const CATEGORY_LABELS = {
  booking: 'Đặt tour',
  payment: 'Thanh toán',
  refund: 'Hoàn / Hủy',
  account: 'Tài khoản',
  other: 'Khác',
};

const EMPTY_FORM = { question: '', answer: '', category: 'booking', order: 0, is_active: true };

const FaqManagementTab = ({ onChanged }) => {
  const { showSuccess, showError } = useAdminFeedback();

  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadFaqs() {
      setLoading(true);
      setError('');
      try {
        const res = await supportAdminService.getFaqs();
        if (!active) return;
        setFaqs(res.data || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách FAQ.').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFaqs();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (faq) => {
    setEditingId(faq._id);
    setForm({
      question: faq.question || '',
      answer: faq.answer || '',
      category: faq.category || 'other',
      order: faq.order ?? 0,
      is_active: faq.is_active !== false,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingId) {
        await supportAdminService.updateFaq(editingId, form);
        showSuccess('Cập nhật câu hỏi thành công!');
      } else {
        await supportAdminService.createFaq(form);
        showSuccess('Thêm câu hỏi mới thành công!');
      }
      setShowModal(false);
      setReloadKey((k) => k + 1);
      onChanged?.();
    } catch (err) {
      const msg = parseAdminError(err, 'Không thể lưu câu hỏi.').message;
      setFormError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await supportAdminService.deleteFaq(deleteTarget._id);
      showSuccess('Đã xóa câu hỏi.');
      setDeleteTarget(null);
      setFaqs((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      onChanged?.();
    } catch (err) {
      showError(parseAdminError(err, 'Xóa thất bại.').message);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'order',
      title: 'Thứ tự',
      width: '80px',
      align: 'center',
      render: (faq) => <span className="admin-cell-strong">{faq.order}</span>,
    },
    {
      key: 'question',
      title: 'Câu hỏi',
      render: (faq) => (
        <div>
          <div className="admin-cell-strong">{faq.question}</div>
          <div className="admin-cell-sub admin-truncate-cell" style={{ maxWidth: '480px' }}>
            {faq.answer}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      title: 'Nhóm',
      width: '130px',
      render: (faq) => (
        <StatusBadge tone="info" label={CATEGORY_LABELS[faq.category] || faq.category} />
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      width: '120px',
      align: 'center',
      render: (faq) => (
        <StatusBadge
          tone={faq.is_active ? 'success' : 'neutral'}
          label={faq.is_active ? 'Đang hiện' : 'Đang ẩn'}
        />
      ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      width: '120px',
      align: 'center',
      render: (faq) => (
        <ActionButtons
          actions={[
            {
              key: 'edit',
              icon: Pencil,
              title: 'Chỉnh sửa câu hỏi',
              onClick: () => openEdit(faq),
              variant: 'edit',
            },
            {
              key: 'delete',
              icon: Trash2,
              title: 'Xóa câu hỏi',
              onClick: () => setDeleteTarget(faq),
              variant: 'delete',
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '14px' }}>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> <span>Thêm câu hỏi</span>
        </button>
      </div>

      <AdminDataTable
        columns={columns}
        data={faqs}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText="Chưa có câu hỏi thường gặp nào."
        hideStt
      />

      <AdminModal
        show={showModal}
        onClose={() => !saving && setShowModal(false)}
        size="lg"
        loading={saving}
        title={editingId ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi thường gặp'}
      >
        <form onSubmit={handleSave} className="admin-stack-sm">
          {formError && (
            <GlobalAlert variant="error" message={formError} onDismiss={() => setFormError('')} />
          )}

          <div>
            <label className="form-label">
              Câu hỏi <span className="admin-text-danger">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="form-label">
              Câu trả lời <span className="admin-text-danger">*</span>
            </label>
            <textarea
              rows={4}
              className="form-control"
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              required
            />
          </div>

          <div className="admin-grid-2">
            <div>
              <label className="form-label">Nhóm</label>
              <select
                className="form-control"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Thứ tự</label>
              <input
                type="number"
                min={0}
                className="form-control"
                value={form.order}
                onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
              />
            </div>
          </div>

          <div>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              <span>Hiển thị công khai</span>
            </label>
          </div>

          <div
            className="admin-row-gap-sm"
            style={{ justifyContent: 'flex-end', marginTop: '8px' }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowModal(false)}
              disabled={saving}
            >
              Đóng
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        show={Boolean(deleteTarget)}
        title="Xóa câu hỏi thường gặp"
        message={
          deleteTarget ? `Bạn có chắc muốn xóa câu hỏi "${deleteTarget.question}"?` : ''
        }
        confirmText="Xóa câu hỏi"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
};

export default FaqManagementTab;
