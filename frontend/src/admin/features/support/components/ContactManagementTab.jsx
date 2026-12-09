import { useState, useEffect } from 'react';
import { Eye } from 'lucide-react';
import supportAdminService from '../api/support.api';
import {
  AdminFilterBar,
  AdminDataTable,
  StatusBadge,
  AdminModal,
  GlobalAlert,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

const STATUS_MAP = {
  new: { label: 'Mới', tone: 'danger' },
  processing: { label: 'Đang xử lý', tone: 'warning' },
  resolved: { label: 'Đã xử lý', tone: 'success' },
};

const ContactManagementTab = ({ onChanged }) => {
  const { showSuccess, showError } = useAdminFeedback();

  const [contacts, setContacts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('new');
  const [adminNote, setAdminNote] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadContacts() {
      setLoading(true);
      setError('');
      try {
        const res = await supportAdminService.getContacts(statusFilter);
        if (!active) return;
        setContacts(res.data || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách liên hệ.').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadContacts();
    return () => {
      active = false;
    };
  }, [statusFilter, reloadKey]);

  const openDetail = (item) => {
    setSelected(item);
    setEditStatus(item.status || 'new');
    setAdminNote(item.admin_note || '');
    setSaveError('');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setSaveError('');
    try {
      await supportAdminService.updateContact(selected._id, {
        status: editStatus,
        admin_note: adminNote,
      });
      showSuccess('Cập nhật trạng thái liên hệ thành công!');
      setSelected(null);
      setReloadKey((k) => k + 1);
      onChanged?.();
    } catch (err) {
      const msg = parseAdminError(err, 'Cập nhật thất bại.').message;
      setSaveError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'customer',
      title: 'Khách hàng',
      render: (item) => (
        <div>
          <div className="admin-cell-strong">{item.full_name}</div>
          <div className="admin-cell-sub">
            {item.email} {item.phone ? `• ${item.phone}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'subject',
      title: 'Chủ đề',
      render: (item) => item.subject,
    },
    {
      key: 'created_at',
      title: 'Thời gian',
      width: '160px',
      render: (item) => (
        <span className="admin-cell-sub">
          {new Date(item.created_at).toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      width: '130px',
      align: 'center',
      render: (item) => <StatusBadge status={item.status || 'new'} statusMap={STATUS_MAP} />,
    },
    {
      key: 'actions',
      title: 'Chi tiết',
      width: '110px',
      align: 'right',
      render: (item) => (
        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          onClick={() => openDetail(item)}
        >
          <Eye size={14} /> Xem
        </button>
      ),
    },
  ];

  return (
    <div>
      <AdminFilterBar
        filters={[
          {
            key: 'status',
            label: 'Trạng thái',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'all', label: 'Tất cả trạng thái' },
              { value: 'new', label: 'Mới' },
              { value: 'processing', label: 'Đang xử lý' },
              { value: 'resolved', label: 'Đã xử lý' },
            ],
            width: '220px',
          },
        ]}
        onClearFilters={() => setStatusFilter('all')}
      />

      <AdminDataTable
        columns={columns}
        data={contacts}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText="Chưa có yêu cầu liên hệ nào."
        hideStt
      />

      <AdminModal
        show={Boolean(selected)}
        onClose={() => !saving && setSelected(null)}
        loading={saving}
        title="Chi tiết liên hệ"
      >
        {selected && (
          <form onSubmit={handleUpdate} className="admin-stack-sm">
            {saveError && (
              <GlobalAlert
                variant="error"
                message={saveError}
                onDismiss={() => setSaveError('')}
              />
            )}

            <div className="admin-subcard admin-subcard--muted" style={{ fontSize: '0.85rem' }}>
              <div>
                <strong>Họ tên:</strong> {selected.full_name}
              </div>
              <div>
                <strong>Email:</strong> {selected.email}
              </div>
              {selected.phone && (
                <div>
                  <strong>SĐT:</strong> {selected.phone}
                </div>
              )}
              <div>
                <strong>Chủ đề:</strong> {selected.subject}
              </div>
            </div>

            <div
              className="admin-subcard"
              style={{ whiteSpace: 'pre-wrap', fontSize: '0.85rem' }}
            >
              {selected.message}
            </div>

            <div>
              <label className="form-label">Trạng thái xử lý</label>
              <select
                className="form-control"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
              >
                <option value="new">Mới</option>
                <option value="processing">Đang xử lý</option>
                <option value="resolved">Đã xử lý</option>
              </select>
            </div>

            <div>
              <label className="form-label">Ghi chú nội bộ</label>
              <textarea
                rows={3}
                className="form-control"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
              />
            </div>

            <div
              className="admin-row-gap-sm"
              style={{ justifyContent: 'flex-end', marginTop: '8px' }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelected(null)}
                disabled={saving}
              >
                Đóng
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Đang lưu...' : 'Cập nhật'}
              </button>
            </div>
          </form>
        )}
      </AdminModal>
    </div>
  );
};

export default ContactManagementTab;
