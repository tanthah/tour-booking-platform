import { useState, useEffect, useCallback } from 'react';
import { UserCheck, Eye, Lock, Unlock, UserPlus, RefreshCw, X } from 'lucide-react';
import authorizationService from '../authorizationService';
import AssignDepartmentModal from '../components/AssignDepartmentModal';
import { usePermission } from '../../../shared/hooks/usePermission';
import { AdminPageHeader, AdminFilterBar, AdminDataTable } from '../../../shared/components';

export default function CustomerList() {
  const { hasPerm } = usePermission();
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, total_pages: 1 });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Detail modal & Upgrade to staff modal
  const [detailCustomer, setDetailCustomer] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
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

        const res = await authorizationService.listCustomers(params);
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

  const handleOpenDetail = async (customer) => {
    setDetailLoading(true);
    setDetailCustomer({ ...customer, orders: [] });
    try {
      const res = await authorizationService.getCustomerDetail(customer._id);
      setDetailCustomer(res?.data || customer);
    } catch (err) {
      window.alert(err?.message || 'Không thể tải lịch sử đặt tour của khách hàng');
    } finally {
      setDetailLoading(false);
    }
  };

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
      await authorizationService.changeCustomerStatus(customer._id, { status: nextStatus, reason });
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
      render: (c) => (
        <span
          style={{
            padding: '3px 10px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 600,
            background: c.status === 'ACTIVE' ? '#dcfce7' : c.status === 'PENDING_VERIFICATION' ? '#fef3c7' : '#fee2e2',
            color: c.status === 'ACTIVE' ? '#166534' : c.status === 'PENDING_VERIFICATION' ? '#92400e' : '#991b1b',
          }}
        >
          {c.status}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Hành động',
      align: 'center',
      render: (c) => (
        <div style={{ display: 'inline-flex', gap: '6px', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => handleOpenDetail(c)}
            style={{ padding: '5px 10px', borderRadius: '6px', background: '#eff6ff', color: '#2563eb', fontSize: '12px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            <Eye size={14} /> Chi tiết
          </button>
          {hasPerm('department.manage') && c.status === 'ACTIVE' && (
            <button
              type="button"
              onClick={() => setUpgradeTarget(c)}
              title="Nâng cấp thành Nhân viên"
              style={{ padding: '5px 8px', borderRadius: '6px', background: '#f0fdf4', color: '#15803d', fontSize: '12px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <UserPlus size={14} /> Lên NV
            </button>
          )}
          {hasPerm('user.manage') && (
            <button
              type="button"
              onClick={() => handleToggleLock(c)}
              title={c.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
              style={{ padding: '5px 8px', borderRadius: '6px', background: c.status === 'ACTIVE' ? '#fef2f2' : '#ecfdf5', color: c.status === 'ACTIVE' ? '#dc2626' : '#059669' }}
            >
              {c.status === 'ACTIVE' ? <Lock size={14} /> : <Unlock size={14} />}
            </button>
          )}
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
        subtitle="Danh sách khách hàng đăng ký dịch vụ và lịch sử đặt tour (tách biệt khỏi tài khoản nhân sự nội bộ)"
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

      {detailCustomer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ width: '100%', maxWidth: '640px', maxHeight: '85vh', background: '#fff', borderRadius: '14px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Hồ sơ khách hàng — {detailCustomer.full_name}</strong>
              <button type="button" onClick={() => setDetailCustomer(null)}><X size={18} /></button>
            </div>
            <div style={{ padding: '20px', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px', background: '#f8fafc', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                <div><strong>Email:</strong> {detailCustomer.email}</div>
                <div><strong>SĐT:</strong> {detailCustomer.phone || '-'}</div>
                <div><strong>Trạng thái:</strong> {detailCustomer.status}</div>
                <div><strong>Địa chỉ:</strong> {detailCustomer.address || '-'}</div>
              </div>

              <h4 style={{ fontSize: '14px', margin: '0 0 10px' }}>Lịch sử đặt tour ({detailCustomer.orders?.length || 0})</h4>
              {detailLoading ? (
                <p style={{ color: '#64748b', fontSize: '13px' }}>Đang tải...</p>
              ) : !detailCustomer.orders || detailCustomer.orders.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '13px' }}>Khách hàng chưa có đơn đặt tour nào.</p>
              ) : (
                <div style={{ display: 'grid', gap: '8px' }}>
                  {detailCustomer.orders.map((o) => (
                    <div key={o._id} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', display: 'flex', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>#{o.order_code}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          {new Date(o.created_at).toLocaleString('vi-VN')} • {o.order_status}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700, color: '#ea580c' }}>
                          {(o.final_amount || o.total_amount || 0).toLocaleString('vi-VN')}đ
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>{o.payment_status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
