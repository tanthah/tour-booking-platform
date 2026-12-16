import { useState, useEffect, useMemo } from 'react';
import { Plus, Pencil, Trash2, ExternalLink, Eye, EyeOff } from 'lucide-react';
import supportAdminService from '../api/support.api';
import {
  AdminFilterBar,
  AdminDataTable,
  StatusBadge,
  ActionButtons,
  AdminModal,
  ConfirmDialog,
  GlobalAlert,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { FAQ_CATEGORY_LABELS, FAQ_CATEGORY_OPTIONS } from '../constants/supportConfig';

const EMPTY_FORM = { question: '', answer: '', category: 'booking', order: 1, is_active: true };

const FaqManagementTab = ({ onChanged }) => {
  const { showSuccess, showError } = useAdminFeedback();

  const [faqs, setFaqs] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [togglingId, setTogglingId] = useState(null);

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
        setFaqs(Array.isArray(res.data) ? res.data : []);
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

  const filteredFaqs = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return faqs.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter === 'active' && item.is_active === false) return false;
      if (statusFilter === 'inactive' && item.is_active !== false) return false;
      if (!keyword) return true;
      return (
        String(item.question || '').toLowerCase().includes(keyword) ||
        String(item.answer || '').toLowerCase().includes(keyword)
      );
    });
  }, [faqs, search, categoryFilter, statusFilter]);

  const openCreate = () => {
    const maxOrder = faqs.reduce((max, item) => Math.max(max, Number(item.order) || 0), 0);
    setEditingId(null);
    setForm({ ...EMPTY_FORM, order: maxOrder + 1 });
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

  const handleToggleActive = async (faq) => {
    if (togglingId) return;
    const nextActive = faq.is_active === false;
    try {
      setTogglingId(faq._id);
      const res = await supportAdminService.updateFaq(faq._id, {
        question: faq.question,
        answer: faq.answer,
        category: faq.category || 'other',
        order: faq.order ?? 0,
        is_active: nextActive,
      });
      const updated = res.data || { ...faq, is_active: nextActive };
      setFaqs((prev) => prev.map((item) => (item._id === faq._id ? updated : item)));
      showSuccess(nextActive ? 'Đã bật hiển thị câu hỏi.' : 'Đã ẩn câu hỏi khỏi trang khách hàng.');
      onChanged?.();
    } catch (err) {
      showError(parseAdminError(err, 'Không thể đổi trạng thái câu hỏi.').message);
    } finally {
      setTogglingId(null);
    }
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
        <StatusBadge tone="info" label={FAQ_CATEGORY_LABELS[faq.category] || faq.category} />
      ),
    },
    {
      key: 'status',
      title: 'Hiển thị',
      width: '135px',
      align: 'center',
      render: (faq) => {
        const active = faq.is_active !== false;
        return (
          <button
            type="button"
            className={`admin-status-toggle ${
              active ? 'admin-status-toggle--active' : 'admin-status-toggle--inactive'
            }`}
            disabled={togglingId === faq._id}
            onClick={() => handleToggleActive(faq)}
            title={active ? 'Bấm để ẩn khỏi trang Khách hàng' : 'Bấm để bật hiển thị'}
          >
            {active ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
            <span>{active ? 'Đang hiện' : 'Đang ẩn'}</span>
          </button>
        );
      },
    },
    {
      key: 'actions',
      title: 'Thao tác',
      width: '110px',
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
      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo câu hỏi hoặc câu trả lời..."
        filters={[
          {
            key: 'category',
            label: 'Nhóm câu hỏi',
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: FAQ_CATEGORY_OPTIONS,
            width: '180px',
          },
          {
            key: 'status',
            label: 'Trạng thái',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'all', label: 'Tất cả trạng thái' },
              { value: 'active', label: 'Đang hiện' },
              { value: 'inactive', label: 'Đang ẩn' },
            ],
            width: '175px',
          },
        ]}
        onClearFilters={() => {
          setSearch('');
          setCategoryFilter('all');
          setStatusFilter('all');
        }}
        extraActions={
          <div className="admin-row-gap-sm">
            <a
              href="/cau-hoi-thuong-gap"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline-primary btn-sm"
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span>Xem trang FAQ</span>
            </a>
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={15} aria-hidden="true" />
              <span>Thêm câu hỏi</span>
            </button>
          </div>
        }
      />

      <AdminDataTable
        columns={columns}
        data={filteredFaqs}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText={
          faqs.length === 0
            ? 'Chưa có câu hỏi thường gặp nào.'
            : 'Không tìm thấy câu hỏi phù hợp với bộ lọc.'
        }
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
            <label htmlFor="faq-question-input" className="form-label">
              Câu hỏi <span className="admin-text-danger">*</span>
            </label>
            <input
              id="faq-question-input"
              type="text"
              className="form-control"
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              required
            />
          </div>

          <div>
            <label htmlFor="faq-answer-input" className="form-label">
              Câu trả lời <span className="admin-text-danger">*</span>
            </label>
            <textarea
              id="faq-answer-input"
              rows={5}
              className="form-control"
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              required
            />
          </div>

          <div className="admin-grid-2">
            <div>
              <label htmlFor="faq-category-select" className="form-label">
                Nhóm
              </label>
              <select
                id="faq-category-select"
                className="form-control"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {Object.entries(FAQ_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="faq-order-input" className="form-label">
                Thứ tự hiển thị
              </label>
              <input
                id="faq-order-input"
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
