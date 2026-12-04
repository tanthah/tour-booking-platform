import { useState, useEffect, useCallback } from 'react';
import { ClipboardList, RefreshCw } from 'lucide-react';
import authorizationService from '../authorizationService';
import { AdminPageHeader, AdminFilterBar, AdminDataTable } from '../../../components/common';

const ACTION_OPTIONS = [
  { value: '', label: 'Tất cả hành động' },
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

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, total_pages: 1 });

  const [departmentFilter, setDepartmentFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    authorizationService
      .listDepartments({ limit: 50 })
      .then((res) => setDepartments(res?.data?.items || []))
      .catch(() => {});
  }, []);

  const fetchLogs = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError('');
        const params = { page, limit: pagination.limit };
        if (departmentFilter) params.department_id = departmentFilter;
        if (actionFilter) params.action = actionFilter;
        if (fromDate) params.from_date = fromDate;
        if (toDate) params.to_date = `${toDate}T23:59:59Z`;

        const res = await authorizationService.getAuditLogs(params);
        setLogs(res?.data?.items || []);
        setPagination(res?.data?.pagination || { page, limit: 20, total: 0, total_pages: 1 });
      } catch (err) {
        setError(err?.message || 'Không thể tải nhật ký hệ thống');
      } finally {
        setLoading(false);
      }
    },
    [departmentFilter, actionFilter, fromDate, toDate, pagination.limit]
  );

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const columns = [
    {
      key: 'created_at',
      title: 'Thời gian',
      render: (l) => (
        <span style={{ fontSize: '12px', color: '#475569' }}>
          {l.created_at ? new Date(l.created_at).toLocaleString('vi-VN') : '-'}
        </span>
      ),
    },
    {
      key: 'action',
      title: 'Hành động',
      render: (l) => (
        <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, fontFamily: 'monospace' }}>
          {l.action}
        </span>
      ),
    },
    {
      key: 'actor',
      title: 'Người thực hiện',
      render: (l) => (
        <div style={{ fontSize: '13px' }}>
          <div style={{ fontWeight: 600 }}>{l.actor_user_id?.full_name || 'Hệ thống'}</div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>{l.actor_user_id?.email || ''}</div>
        </div>
      ),
    },
    {
      key: 'target',
      title: 'Đối tượng / Phòng',
      render: (l) => (
        <div style={{ fontSize: '12px' }}>
          {l.target_user_id && <div><strong>{l.target_user_id.full_name}</strong> ({l.target_user_id.email})</div>}
          {l.department_id && <div style={{ color: '#2563eb' }}>Phòng: {l.department_id.name}</div>}
          {!l.target_user_id && !l.department_id && <span style={{ color: '#94a3b8' }}>{l.resource}</span>}
        </div>
      ),
    },
    {
      key: 'detail',
      title: 'Chi tiết thay đổi & Lý do',
      render: (l) => (
        <div style={{ fontSize: '12px', maxWidth: '320px' }}>
          {l.metadata?.added_permissions?.length > 0 && (
            <div style={{ color: '#15803d' }}>+ Thêm: {l.metadata.added_permissions.join(', ')}</div>
          )}
          {l.metadata?.removed_permissions?.length > 0 && (
            <div style={{ color: '#b91c1c' }}>- Bớt: {l.metadata.removed_permissions.join(', ')}</div>
          )}
          {l.metadata?.preset_name && (
            <div style={{ color: '#0369a1' }}>Gói: {l.metadata.preset_name}</div>
          )}
          {l.reason && <div style={{ color: '#475569', marginTop: '2px' }}>Lý do: {l.reason}</div>}
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <ClipboardList size={24} color="var(--primary-color)" /> Nhật ký kiểm toán hệ thống (Audit Logs)
          </span>
        }
        subtitle="Nhật ký bất biến ghi nhận toàn bộ thay đổi phòng ban, tạo nhân viên, cấp và thu hồi quyền"
        actions={
          <button className="btn btn-secondary" onClick={() => fetchLogs(pagination.page)}>
            <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
          </button>
        }
      />

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px', background: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
        >
          <option value="">Tất cả phòng ban</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>{d.name}</option>
          ))}
        </select>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
        >
          {ACTION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          title="Từ ngày"
          style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          title="Đến ngày"
          style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
        />

        <button
          type="button"
          onClick={() => {
            setDepartmentFilter('');
            setActionFilter('');
            setFromDate('');
            setToDate('');
          }}
          style={{ padding: '8px 12px', borderRadius: '8px', background: '#f1f5f9', fontSize: '13px', fontWeight: 600 }}
        >
          Xóa lọc
        </button>
      </div>

      {error && <div style={{ color: '#dc2626', marginBottom: '12px' }}>{error}</div>}

      <AdminDataTable
        columns={columns}
        data={logs}
        loading={loading}
        pagination={pagination}
        onPageChange={(p) => fetchLogs(p)}
        emptyMessage="Chưa có bản ghi nhật ký nào"
      />
    </div>
  );
}
