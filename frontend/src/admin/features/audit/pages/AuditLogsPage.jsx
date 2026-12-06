import { useState, useEffect, useCallback } from 'react';
import { ClipboardList, RefreshCw } from 'lucide-react';
import adminAuditApi from '../api/audit.api';
import { parseAdminError } from '../../../shared/lib/error-handler';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  StatusBadge,
} from '../../../shared/components';

const ACTION_OPTIONS = [
  { value: 'CREATE_DEPARTMENT', label: 'Tạo phòng ban' },
  { value: 'UPDATE_DEPARTMENT', label: 'Cập nhật phòng ban' },
  { value: 'UPDATE_DEPARTMENT_PERMISSIONS', label: 'Đổi trần quyền phòng' },
  { value: 'SET_DEPARTMENT_HEAD', label: 'Chỉ định Trưởng phòng' },
  { value: 'ASSIGN_DEPARTMENT', label: 'Gán / Chuyển phòng ban' },
  { value: 'CREATE_STAFF_ACCOUNT', label: 'Tạo tài khoản nhân viên' },
  { value: 'GRANT_PERMISSION', label: 'Admin cấp quyền' },
  { value: 'REVOKE_PERMISSION', label: 'Admin thu hồi quyền' },
  { value: 'DELEGATED_GRANT', label: 'Trưởng phòng ủy quyền' },
  { value: 'DELEGATED_REVOKE', label: 'Trưởng phòng thu hồi quyền' },
  { value: 'CHANGE_STATUS', label: 'Khóa / Mở khóa tài khoản' },
  { value: 'ASSIGN_TOUR_GUIDES', label: 'Phân công HDV chuyến đi' },
  { value: 'CHANGE_TOUR_LEAD', label: 'Đổi Trưởng đoàn tạm thời' },
];

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, total_pages: 1 });

  const [departmentFilter, setDepartmentFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    adminAuditApi
      .getFilterDepartments({ limit: 50 })
      .then((res) => setDepartments(res?.data?.items || []))
      .catch(() => {
        // Lỗi tải bộ lọc phụ chạy nền im lặng
      });
  }, []);

  const fetchLogs = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError(null);
        const params = { page, limit: pagination.limit };
        if (departmentFilter) params.department_id = departmentFilter;
        if (actionFilter) params.action = actionFilter;
        if (fromDate) params.from_date = fromDate;
        if (toDate) params.to_date = `${toDate}T23:59:59Z`;

        const res = await adminAuditApi.getAuditLogs(params);
        setLogs(res?.data?.items || []);
        setPagination(res?.data?.pagination || { page, limit: 20, total: 0, total_pages: 1 });
      } catch (err) {
        setError(parseAdminError(err, 'Không thể tải nhật ký hệ thống'));
      } finally {
        setLoading(false);
      }
    },
    [departmentFilter, actionFilter, fromDate, toDate, pagination.limit]
  );

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const handleClearFilters = () => {
    setDepartmentFilter('');
    setActionFilter('');
    setFromDate('');
    setToDate('');
  };

  const columns = [
    {
      key: 'created_at',
      title: 'Thời gian',
      render: (l) => (
        <span className="admin-cell-sub">
          {l.created_at ? new Date(l.created_at).toLocaleString('vi-VN') : '-'}
        </span>
      ),
    },
    {
      key: 'action',
      title: 'Hành động',
      render: (l) => (
        <StatusBadge label={l.action} tone="primary" className="admin-mono" />
      ),
    },
    {
      key: 'actor',
      title: 'Người thực hiện',
      render: (l) => (
        <div>
          <div className="admin-cell-strong">{l.actor_user_id?.full_name || 'Hệ thống'}</div>
          <div className="admin-cell-sub">{l.actor_user_id?.email || ''}</div>
        </div>
      ),
    },
    {
      key: 'target',
      title: 'Đối tượng / Phòng',
      render: (l) => (
        <div className="admin-cell-sub">
          {l.target_user_id && (
            <div>
              <strong className="admin-cell-strong">{l.target_user_id.full_name}</strong> (
              {l.target_user_id.email})
            </div>
          )}
          {l.department_id && (
            <div className="admin-text-primary">Phòng: {l.department_id.name}</div>
          )}
          {!l.target_user_id && !l.department_id && <span>{l.resource}</span>}
        </div>
      ),
    },
    {
      key: 'detail',
      title: 'Chi tiết thay đổi & Lý do',
      render: (l) => (
        <div className="admin-cell-sub" style={{ maxWidth: '320px' }}>
          {l.metadata?.added_permissions?.length > 0 && (
            <div className="text-success">+ Thêm: {l.metadata.added_permissions.join(', ')}</div>
          )}
          {l.metadata?.removed_permissions?.length > 0 && (
            <div className="admin-text-danger">- Bớt: {l.metadata.removed_permissions.join(', ')}</div>
          )}
          {l.metadata?.preset_name && (
            <div className="admin-text-primary">Gói: {l.metadata.preset_name}</div>
          )}
          {l.reason && <div>Lý do: {l.reason}</div>}
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <ClipboardList size={24} className="admin-text-primary" aria-hidden="true" />
            <span>Nhật ký kiểm toán hệ thống (Audit Logs)</span>
          </span>
        }
        subtitle="Nhật ký bất biến ghi nhận toàn bộ thay đổi phòng ban, tạo nhân viên, cấp và thu hồi quyền"
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchLogs(pagination.page)}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'spinning' : ''} aria-hidden="true" />
            <span>Làm mới</span>
          </button>
        }
      />

      <AdminFilterBar
        filters={[
          {
            key: 'department',
            label: 'Phòng ban',
            placeholder: 'Tất cả phòng ban',
            value: departmentFilter,
            onChange: setDepartmentFilter,
            options: departments.map((d) => ({ value: d._id, label: d.name })),
          },
          {
            key: 'action',
            label: 'Hành động',
            placeholder: 'Tất cả hành động',
            value: actionFilter,
            onChange: setActionFilter,
            width: '220px',
            options: ACTION_OPTIONS,
          },
        ]}
        onClearFilters={handleClearFilters}
      >
        <input
          type="date"
          className="form-control"
          style={{ width: '160px' }}
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          title="Từ ngày"
          aria-label="Từ ngày"
        />
        <input
          type="date"
          className="form-control"
          style={{ width: '160px' }}
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          title="Đến ngày"
          aria-label="Đến ngày"
        />
      </AdminFilterBar>

      <AdminDataTable
        columns={columns}
        data={logs}
        loading={loading}
        error={error}
        onRetry={() => fetchLogs(pagination.page)}
        pagination={pagination}
        onPageChange={(p) => fetchLogs(p)}
        emptyText="Chưa có bản ghi nhật ký nào."
      />
    </div>
  );
}
