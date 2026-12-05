import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCheck, Eye, Lock, Unlock, UserPlus, RefreshCw } from 'lucide-react';
import customersApi from '../api/customers.api';
import authorizationService from '../../../modules/authorization/authorizationService';
import AssignDepartmentModal from '../../../modules/authorization/components/AssignDepartmentModal';
import { usePermission } from '../../../shared/hooks/usePermission';
import { AdminPageHeader, AdminFilterBar, AdminDataTable } from '../../../shared/components';
import Can from '../../../shared/components/Can';

const STATUS_BADGE_MAP = {
  ACTIVE: { label: 'Hoạt động', bg: '#dcfce7', color: '#166534' },
  PENDING_VERIFICATION: { label: 'Chờ xác thực', bg: '#fef3c7', color: '#92400e' },
  LOCKED: { label: 'Bị khóa', bg: '#fee2e2', color: '#991b1b' },
  INACTIVE: { label: 'Ngừng hoạt động', bg: '#f1f5f9', color: '#475569' },
};

export default function CustomerListPage() {
  const navigate = useNavigate();
  const { hasPerm } = usePermission();
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, total_pages: 1 });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [upgradeTarget, setUpgradeTarget] = useState(null);

  useEffect(() => {
    if (hasPerm('department.manage')) {
      authorizationService
        .listDepartments({ limit: 50 })
        .then((res) => setDepartments(res?.data?.items || []))
        .catch(() => {});
    }
  }, [hasPerm]);

  const fetchCustomers = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError('');
        const params = { page, limit: pagination.limit };
        if (search.trim()) params.search = search.trim();
        if (statusFilter) params.status = statusFilter;

        const res = await customersApi.listCustomers(params);
        setItems(res?.data?.items || []);
        setPagination(res?.data?.pagination || { page, limit: 15, total: 0, total_pages: 1 });
      } catch (err) {
        setError(err?.message || 'Không thể tải danh sách khách hàng');
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, pagination.limit]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchCustomers(1), 200);
    return () => clearTimeout(t);
  }, [fetchCustomers]);

  const handleToggleLock = async (customer) => {
    const nextStatus = customer.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    const reason = window.prompt(
      nextStatus === 'LOCKED'
        ? `Nhập lý do khóa tài khoản khách hàng ${customer.full_name}:`
        : `Nhập lý do mở khóa tài khoản ${customer.full_name}:`,
      ''
    );
    if (reason === null) return;
    try {
      await customersApi.changeCustomerStatus(customer._id, { status: nextStatus, reason });
      fetchCustomers(pagination.page);
    } catch (err) {
      window.alert(err?.message || 'Không thể cập nhật trạng thái khách hàng');
    }
  };

  const columns = [
    {
      key: 'customer',
      title: 'Khách hàng',
      render: (c) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{c.full_name}</div>
          <div style={{ fontSize: '12px', color: '#64748b' }}>{c.email}</div>
        </div>
      ),
    },
    {
      key: 'phone',
      title: 'Số điện thoại',
      render: (c) => <span>{c.phone || '-'}</span>,
    },
    {
      key: 'created_at',
      title: 'Ngày đăng ký',
      render: (c) => <span>{c.created_at ? new Date(c.created_at).toLocaleDateString('vi-VN') : '-'}</span>,
    },
    {
      key: 'status',
      title: 'Trạng thái',
      align: 'center',
      render: (c) => {
        const badge = STATUS_BADGE_MAP[c.status] || { label: c.status, bg: '#fee2e2', color: '#991b1b' };
        return (
          <span
            style={{
              padding: '3px 10px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 600,
              background: badge.bg,
              color: badge.color,
            }}
          >
            {badge.label}
          </span>
        );
      },
    },
    {
      key: 'actions',
      title: 'Hành động',
      align: 'center',
      render: (c) => (
        <div style={{ display: 'inline-flex', gap: '6px', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => navigate(`/admin/customers/${c._id}`)}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              background: '#eff6ff',
              color: '#2563eb',
              fontSize: '12px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Eye size={14} /> Chi tiết
          </button>

          <Can perform="department.manage">
            {c.status === 'ACTIVE' && (
              <button
                type="button"
                onClick={() => setUpgradeTarget(c)}
                title="Nâng cấp thành Nhân viên"
                style={{
                  padding: '5px 8px',
                  borderRadius: '6px',
                  background: '#f0fdf4',
                  color: '#15803d',
                  fontSize: '12px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <UserPlus size={14} /> Lên NV
              </button>
            )}
          </Can>

          <Can perform="user.manage">
            <button
              type="button"
              onClick={() => handleToggleLock(c)}
              title={c.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
              style={{
                padding: '5px 8px',
                borderRadius: '6px',
                background: c.status === 'ACTIVE' ? '#fef2f2' : '#ecfdf5',
                color: c.status === 'ACTIVE' ? '#dc2626' : '#059669',
              }}
            >
              {c.status === 'ACTIVE' ? <Lock size={14} /> : <Unlock size={14} />}
            </button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <UserCheck size={24} color="var(--primary-color)" /> Quản lý Khách hàng
          </span>
        }
        subtitle="Danh sách khách hàng đăng ký dịch vụ, lịch sử đặt tour và thanh toán"
        actions={
          <button className="btn btn-secondary" onClick={() => fetchCustomers(pagination.page)}>
            <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
          </button>
        }
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên, email, SĐT khách hàng..."
        onSearchSubmit={() => fetchCustomers(1)}
        filters={[
          {
            key: 'status',
            label: 'Trạng thái',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: '', label: 'Tất cả' },
              { value: 'ACTIVE', label: 'Hoạt động' },
              { value: 'PENDING_VERIFICATION', label: 'Chờ xác thực' },
              { value: 'LOCKED', label: 'Bị khóa' },
            ],
          },
        ]}
        onClearFilters={() => {
          setSearch('');
          setStatusFilter('');
        }}
      />

      {error && <div style={{ color: '#dc2626', marginBottom: '12px' }}>{error}</div>}

      <AdminDataTable
        columns={columns}
        data={items}
        loading={loading}
        pagination={pagination}
        onPageChange={(p) => fetchCustomers(p)}
        emptyMessage="Không có khách hàng nào"
      />

      {upgradeTarget && (
        <AssignDepartmentModal
          user={upgradeTarget}
          departments={departments}
          onClose={() => setUpgradeTarget(null)}
          onSaved={() => fetchCustomers(pagination.page)}
        />
      )}
    </div>
  );
}
