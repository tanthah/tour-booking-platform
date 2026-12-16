import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Settings, Mail, Phone, ExternalLink, Clock, User as UserIcon } from 'lucide-react';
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
  const [search, setSearch] = useState('');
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
        setContacts(Array.isArray(res.data) ? res.data : []);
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

  const filteredContacts = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return contacts;
    return contacts.filter((item) => {
      return (
        String(item.full_name || '').toLowerCase().includes(keyword) ||
        String(item.email || '').toLowerCase().includes(keyword) ||
        String(item.phone || '').toLowerCase().includes(keyword) ||
        String(item.subject || '').toLowerCase().includes(keyword)
      );
    });
  }, [contacts, search]);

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
      render: (item) => (
        <div>
          <div className="admin-cell-strong">{item.subject}</div>
          {item.updated_by?.full_name && (
            <div className="admin-cell-sub">Xử lý gần nhất: {item.updated_by.full_name}</div>
          )}
        </div>
      ),
    },
    {
      key: 'created_at',
      title: 'Thời gian gửi',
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
          <Eye size={14} aria-hidden="true" /> Xem
        </button>
      ),
    },
  ];

  const cleanPhoneHref = selected?.phone
    ? `tel:${String(selected.phone).replace(/[^\d+]/g, '')}`
    : '';

  return (
    <div className="admin-stack-md">
      <div className="admin-info-box admin-cms-settings-hint">
        <span>
          Thông tin <strong>Hotline, Email và Địa chỉ văn phòng</strong> hiển thị trên trang Liên hệ
          và Sidebar Hỗ trợ khách hàng được cấu hình tập trung tại Cài đặt chung.
        </span>
        <div className="admin-row-gap-sm">
          <a
            href="/lien-he"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <ExternalLink size={13} aria-hidden="true" />
            <span>Xem trang Liên hệ</span>
          </a>
          <Link to="/admin/settings" className="btn btn-primary btn-sm">
            <Settings size={13} aria-hidden="true" />
            <span>Sửa thông tin liên hệ</span>
          </Link>
        </div>
      </div>

      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo họ tên, email, SĐT hoặc chủ đề..."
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
            width: '210px',
          },
        ]}
        onClearFilters={() => {
          setSearch('');
          setStatusFilter('all');
        }}
      />

      <AdminDataTable
        columns={columns}
        data={filteredContacts}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText={
          contacts.length === 0
            ? 'Chưa có yêu cầu liên hệ nào.'
            : 'Không tìm thấy yêu cầu phù hợp với bộ lọc.'
        }
        hideStt
      />

      <AdminModal
        show={Boolean(selected)}
        onClose={() => !saving && setSelected(null)}
        loading={saving}
        title="Chi tiết yêu cầu liên hệ"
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
              <div className="admin-cms-meta-row" style={{ marginTop: '8px' }}>
                <span>
                  <Clock size={12} aria-hidden="true" /> Gửi lúc:{' '}
                  {new Date(selected.created_at).toLocaleString('vi-VN')}
                </span>
                {selected.updated_by && (
                  <span>
                    <UserIcon size={12} aria-hidden="true" /> Cập nhật bởi:{' '}
                    {selected.updated_by.full_name || selected.updated_by.email}
                  </span>
                )}
              </div>
            </div>

            <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
              <a
                href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject || 'Hỗ trợ từ TourGo'}`)}`}
                className="btn btn-outline-primary btn-sm"
              >
                <Mail size={14} aria-hidden="true" />
                <span>Gửi email phản hồi</span>
              </a>
              {cleanPhoneHref && (
                <a href={cleanPhoneHref} className="btn btn-secondary btn-sm">
                  <Phone size={14} aria-hidden="true" />
                  <span>Gọi {selected.phone}</span>
                </a>
              )}
            </div>

            <div
              className="admin-subcard"
              style={{ whiteSpace: 'pre-wrap', fontSize: '0.85rem', lineHeight: 1.6 }}
            >
              {selected.message}
            </div>

            <div>
              <label htmlFor="contact-status-select" className="form-label">
                Trạng thái xử lý
              </label>
              <select
                id="contact-status-select"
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
              <label htmlFor="contact-admin-note" className="form-label">
                Ghi chú nội bộ
              </label>
              <textarea
                id="contact-admin-note"
                rows={3}
                className="form-control"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Ghi chú tiến độ xử lý hoặc nội dung đã trao đổi với khách..."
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
