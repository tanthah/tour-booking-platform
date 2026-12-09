import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCheck, Eye, Lock, Unlock, UserPlus, RefreshCw, Users, CheckCircle, Clock } from 'lucide-react';
import customersApi from '../api/customers.api';
import rbacApi from '../../rbac/api/rbac.api';
import AssignDepartmentModal from '../../staff/components/AssignDepartmentModal';
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { usePermission } from '../../../shared/hooks/usePermission';
import {
  ActionButtons,
  AdminDataTable,
  AdminFilterBar,
  AdminPageHeader,
  AdminSummaryCards,
  Can,
  ReasonDialog,
  StatusBadge,
} from '../../../shared/components';

const STATUS_BADGE_MAP = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  PENDING_VERIFICATION: { label: 'Chờ xác thực', tone: 'warning' },
  LOCKED: { label: 'Bị khóa', tone: 'danger' },
  INACTIVE: { label: 'Ngừng hoạt động', tone: 'neutral' },
};

export default function CustomerListPage() {
  const navigate = useNavigate();
  const { hasPerm } = usePermission();
  const { showSuccess, showError } = useAdminFeedback();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    pending_verification: 0,
    locked: 0,
  });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, total_pages: 1 });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [upgradeTarget, setUpgradeTarget] = useState(null);
  const [lockTarget, setLockTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    if (hasPerm('department.manage')) {
      rbacApi
        .listDepartments({ limit: 50 })
        .then((res) => setDepartments(res?.data?.items || []))
        .catch(() => {
          // Lỗi tải danh mục phòng ban phụ im lặng
        });
    }
  }, [hasPerm]);

  const fetchCustomers = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError(null);
        const params = { page, limit: pagination.limit };
        if (search.trim()) params.search = search.trim();
        if (statusFilter) params.status = statusFilter;

        const res = await customersApi.listCustomers(params);
        const list = res?.data?.items || [];
        setItems(list);
        if (res?.data?.summary) {
          setSummary(res.data.summary);
        } else {
          setSummary({
            total: res?.data?.pagination?.total ?? list.length,
            active: list.filter((c) => c.status === 'ACTIVE').length,
            pending_verification: list.filter((c) => c.status === 'PENDING_VERIFICATION').length,
            locked: list.filter((c) => c.status === 'LOCKED').length,
          });
        }
        setPagination(res?.data?.pagination || { page, limit: 15, total: 0, total_pages: 1 });
      } catch (err) {
        setError(parseAdminError(err, 'Không thể tải danh sách khách hàng'));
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

  const handleConfirmToggleLock = async (reason) => {
    if (!lockTarget) return;
    const nextStatus = lockTarget.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    try {
      setUpdatingStatus(true);
      await customersApi.changeCustomerStatus(lockTarget._id, { status: nextStatus, reason });
      showSuccess(
        nextStatus === 'LOCKED'
          ? `Đã khóa tài khoản khách hàng "${lockTarget.full_name}".`
          : `Đã mở khóa tài khoản khách hàng "${lockTarget.full_name}".`
      );
      setLockTarget(null);
      fetchCustomers(pagination.page);
    } catch (err) {
      showError(getErrorMessage(err, 'Không thể cập nhật trạng thái khách hàng'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const columns = [
    {
      key: 'customer',
      title: 'Khách hàng',
      render: (c) => (
        <div>
          <div className="admin-cell-strong">{c.full_name}</div>
          <div className="admin-cell-sub">{c.email}</div>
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
      render: (c) => (
        <span>{c.created_at ? new Date(c.created_at).toLocaleDateString('vi-VN') : '-'}</span>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      align: 'center',
      render: (c) => <StatusBadge status={c.status} statusMap={STATUS_BADGE_MAP} />,
    },
    {
      key: 'actions',
      title: 'Hành động',
      align: 'center',
      render: (c) => (
        <div className="admin-row-gap-sm justify-content-center">
          <ActionButtons
            actions={[
              {
                key: 'detail',
                icon: Eye,
                title: 'Xem chi tiết khách hàng',
                onClick: () => navigate(`/admin/customers/${c._id}`),
                variant: 'view',
              },
              hasPerm('department.manage') &&
                c.status === 'ACTIVE' && {
                  key: 'upgrade',
                  icon: UserPlus,
                  title: 'Nâng cấp thành Nhân viên',
                  onClick: () => setUpgradeTarget(c),
                  variant: 'refresh',
                },
              hasPerm('user.manage') && {
                key: 'lock',
                icon: c.status === 'ACTIVE' ? Lock : Unlock,
                title: c.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản',
                onClick: () => setLockTarget(c),
                variant: c.status === 'ACTIVE' ? 'delete' : 'refresh',
              },
            ].filter(Boolean)}
          />
        </div>
      ),
    },
  ];

  const isLocking = lockTarget?.status === 'ACTIVE';

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <UserCheck size={24} className="admin-text-primary" aria-hidden="true" />
            <span>Quản lý Khách hàng</span>
          </span>
        }
        subtitle="Danh sách khách hàng đăng ký dịch vụ, lịch sử đặt tour và thanh toán"
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchCustomers(pagination.page)}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'spinning' : ''} aria-hidden="true" />
            <span>Làm mới</span>
          </button>
        }
      />

      <AdminSummaryCards
        loading={loading && items.length === 0}
        items={[
          {
            key: 'total',
            label: 'Tổng khách hàng',
            value: summary.total,
            icon: Users,
            tone: 'primary',
            active: statusFilter === '',
            onClick: () => setStatusFilter(''),
          },
          {
            key: 'active',
            label: 'Đang hoạt động',
            value: summary.active,
            icon: CheckCircle,
            tone: 'success',
            active: statusFilter === 'ACTIVE',
            onClick: () => setStatusFilter(statusFilter === 'ACTIVE' ? '' : 'ACTIVE'),
          },
          {
            key: 'pending',
            label: 'Chờ xác thực',
            value: summary.pending_verification,
            icon: Clock,
            tone: 'warning',
            active: statusFilter === 'PENDING_VERIFICATION',
            onClick: () =>
              setStatusFilter(statusFilter === 'PENDING_VERIFICATION' ? '' : 'PENDING_VERIFICATION'),
          },
          {
            key: 'locked',
            label: 'Tài khoản bị khóa',
            value: summary.locked,
            icon: Lock,
            tone: 'danger',
            active: statusFilter === 'LOCKED',
            onClick: () => setStatusFilter(statusFilter === 'LOCKED' ? '' : 'LOCKED'),
          },
        ]}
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
              { value: '', label: 'Tất cả trạng thái' },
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

      <AdminDataTable
        columns={columns}
        data={items}
        loading={loading}
        error={error}
        onRetry={() => fetchCustomers(pagination.page)}
        pagination={pagination}
        onPageChange={(p) => fetchCustomers(p)}
        emptyText="Không có khách hàng nào."
      />

      <Can perform="department.manage">
        {upgradeTarget && (
          <AssignDepartmentModal
            user={upgradeTarget}
            departments={departments}
            onClose={() => setUpgradeTarget(null)}
            onSaved={() => fetchCustomers(pagination.page)}
          />
        )}
      </Can>

      <ReasonDialog
        show={Boolean(lockTarget)}
        title={isLocking ? 'Khóa tài khoản khách hàng' : 'Mở khóa tài khoản khách hàng'}
        description={
          lockTarget
            ? `${isLocking ? 'Tạm khóa' : 'Mở khóa'} tài khoản khách hàng ${lockTarget.full_name} (${lockTarget.email}).`
            : ''
        }
        label="Lý do (tùy chọn)"
        placeholder="Nhập lý do (không bắt buộc)..."
        required={false}
        minLength={0}
        confirmText={isLocking ? 'Khóa tài khoản' : 'Mở khóa'}
        variant={isLocking ? 'danger' : 'primary'}
        loading={updatingStatus}
        onClose={() => setLockTarget(null)}
        onConfirm={handleConfirmToggleLock}
      />
    </div>
  );
}
