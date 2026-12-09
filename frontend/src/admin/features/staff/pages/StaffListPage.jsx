import { useState, useEffect } from 'react';
import {
  UserPlus,
  Building2,
  Key,
  Lock,
  Unlock,
  RefreshCw,
  Users,
  Crown,
  CheckCircle2,
} from 'lucide-react';
import staffApi from '../api/staff.api';
import rbacApi from '../../rbac/api/rbac.api';
import CreateStaffModal from '../components/CreateStaffModal';
import EffectivePermissionsModal from '../../rbac/components/EffectivePermissionsModal';
import AssignDepartmentModal from '../components/AssignDepartmentModal';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { usePermission } from '../../../shared/hooks/usePermission';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  AdminSummaryCards,
  StatusBadge,
  ReasonDialog,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { normalizePagination } from '../../../shared/lib/pagination';

const STAFF_STATUS_MAP = {
  ACTIVE: { tone: 'success', label: 'ACTIVE' },
  LOCKED: { tone: 'danger', label: 'LOCKED' },
  INACTIVE: { tone: 'neutral', label: 'INACTIVE' },
};

export default function StaffListPage() {
  const { hasPerm } = usePermission();
  const { showSuccess, showError } = useAdminFeedback();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    locked: 0,
    inactive: 0,
    heads: 0,
    admins: 0,
  });
  const [departments, setDepartments] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [reloadKey, setReloadKey] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [positionFilter, setPositionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals & Dialogs
  const [showCreate, setShowCreate] = useState(false);
  const [permTarget, setPermTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [lockTarget, setLockTarget] = useState(null);
  const [locking, setLocking] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadInit() {
      try {
        const [deptRes, catRes] = await Promise.all([
          rbacApi.listDepartments({ limit: 50 }).catch(() => ({ data: { items: [] } })),
          rbacApi.getPermissionCatalog().catch(() => ({ data: null })),
        ]);
        if (!active) return;
        setDepartments(deptRes?.data?.items || []);
        setCatalog(catRes?.data || null);
      } catch {
        // ignore secondary init error
      }
    }
    loadInit();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');
        const params = { page, limit: 15 };
        if (search.trim()) params.search = search.trim();
        if (deptFilter) params.department_id = deptFilter;
        if (positionFilter) params.position = positionFilter;
        if (statusFilter) params.status = statusFilter;

        const res = await staffApi.listStaff(params);
        if (!active) return;
        const list = res?.data?.items || [];
        setItems(list);
        if (res?.data?.summary) {
          setSummary(res.data.summary);
        } else {
          setSummary({
            total: res?.data?.pagination?.total ?? list.length,
            active: list.filter((u) => u.status === 'ACTIVE').length,
            locked: list.filter((u) => u.status === 'LOCKED').length,
            inactive: list.filter((u) => u.status === 'INACTIVE').length,
            heads: list.filter((u) => u.position === 'HEAD').length,
            admins: list.filter((u) => u.role_id?.code === 'admin').length,
          });
        }
        setPagination(normalizePagination(res?.data?.pagination, { page, limit: 15 }));
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách nhân viên').message);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [page, search, deptFilter, positionFilter, statusFilter, reloadKey]);

  const handleConfirmToggleLock = async (reason) => {
    if (!lockTarget) return;
    const nextStatus = lockTarget.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    try {
      setLocking(true);
      await staffApi.changeStaffStatus(lockTarget._id, {
        status: nextStatus,
        reason: reason.trim(),
      });
      showSuccess(
        nextStatus === 'LOCKED'
          ? `Đã khóa tài khoản ${lockTarget.full_name}`
          : `Đã mở khóa tài khoản ${lockTarget.full_name}`,
      );
      setLockTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      showError(parseAdminError(err, 'Không thể đổi trạng thái tài khoản').message);
    } finally {
      setLocking(false);
    }
  };

  const columns = [
    {
      key: 'user',
      title: 'Nhân viên',
      render: (u) => (
        <div>
          <div className="admin-cell-strong">{u.full_name}</div>
          <div className="admin-cell-sub">
            {u.email} • {u.phone}
          </div>
          {u.must_change_password && (
            <div style={{ marginTop: '4px' }}>
              <StatusBadge tone="warning" label="Chưa đổi MK tạm" />
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'department',
      title: 'Phòng ban',
      render: (u) =>
        u.role_id?.code === 'admin' ? (
          <StatusBadge tone="purple" label="Ban Quản trị (Admin)" />
        ) : u.department_id ? (
          <div>
            <div className="admin-cell-strong">{u.department_id.name}</div>
            <div className="admin-cell-sub admin-mono">{u.department_id.code}</div>
          </div>
        ) : (
          <span className="admin-cell-sub" style={{ fontStyle: 'italic' }}>
            Chưa gán phòng
          </span>
        ),
    },
    {
      key: 'position',
      title: 'Chức vụ',
      align: 'center',
      render: (u) =>
        u.role_id?.code === 'admin' ? (
          <StatusBadge tone="purple" label="Admin" />
        ) : u.position === 'HEAD' ? (
          <StatusBadge
            tone="warning"
            label={
              <span className="admin-row-gap-sm" style={{ gap: '4px' }}>
                <Crown size={12} /> Trưởng phòng
              </span>
            }
          />
        ) : (
          <StatusBadge tone="neutral" label="Nhân viên" />
        ),
    },
    {
      key: 'created_by',
      title: 'Người tạo',
      render: (u) => (
        <span className="admin-cell-sub">{u.created_by?.full_name || 'Hệ thống / Tự ĐK'}</span>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      align: 'center',
      render: (u) => <StatusBadge status={u.status} statusMap={STAFF_STATUS_MAP} />,
    },
    {
      key: 'actions',
      title: 'Hành động',
      align: 'center',
      render: (u) => (
        <div
          className="admin-row-gap-sm"
          style={{ flexWrap: 'wrap', justifyContent: 'center', gap: '6px' }}
        >
          {hasPerm(PERMISSIONS.DEPARTMENT_MANAGE) && u.role_id?.code !== 'admin' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setAssignTarget(u)}
              title="Gán / Chuyển phòng ban"
            >
              <Building2 size={14} /> Phòng
            </button>
          )}
          {hasPerm(PERMISSIONS.DEPARTMENT_MANAGE) && (
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => setPermTarget(u)}
              title="Xem quyền hiệu lực & Cấu hình ngoại lệ"
            >
              <Key size={14} /> Quyền
            </button>
          )}
          {hasPerm(PERMISSIONS.USER_MANAGE) && (
            <button
              type="button"
              className={`btn btn-sm ${
                u.status === 'ACTIVE' ? 'btn-outline-danger' : 'btn-outline-success'
              }`}
              onClick={() => setLockTarget(u)}
              title={u.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
              aria-label={u.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
            >
              {u.status === 'ACTIVE' ? <Lock size={14} /> : <Unlock size={14} />}
            </button>
          )}
        </div>
      ),
    },
  ];

  const isLockingAction = lockTarget?.status === 'ACTIVE';

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <Users size={24} className="admin-text-primary" /> Quản lý Tài khoản Nhân viên
          </span>
        }
        subtitle="Tạo tài khoản email đăng nhập nhân viên, phân bổ phòng ban, chức vụ và cấu hình ngoại lệ quyền (tách biệt khỏi Khách hàng)"
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
            <Can perform={PERMISSIONS.USER_MANAGE}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowCreate(true)}
              >
                <UserPlus size={18} /> Tạo nhân viên
              </button>
            </Can>
          </>
        }
      />

      <AdminSummaryCards
        loading={loading && items.length === 0}
        items={[
          {
            key: 'total',
            label: 'Tổng nhân sự',
            value: summary.total,
            subtext: summary.admins > 0 ? `Gồm ${summary.admins} Quản trị viên` : 'Toàn hệ thống',
            icon: Users,
            tone: 'primary',
            active: statusFilter === '' && positionFilter === '',
            onClick: () => {
              setStatusFilter('');
              setPositionFilter('');
              setPage(1);
            },
          },
          {
            key: 'active',
            label: 'Đang hoạt động',
            value: summary.active,
            icon: CheckCircle2,
            tone: 'success',
            active: statusFilter === 'ACTIVE' && positionFilter === '',
            onClick: () => {
              setPositionFilter('');
              setStatusFilter(statusFilter === 'ACTIVE' ? '' : 'ACTIVE');
              setPage(1);
            },
          },
          {
            key: 'heads',
            label: 'Trưởng phòng',
            value: summary.heads,
            icon: Crown,
            tone: 'purple',
            active: positionFilter === 'HEAD',
            onClick: () => {
              setStatusFilter('');
              setPositionFilter(positionFilter === 'HEAD' ? '' : 'HEAD');
              setPage(1);
            },
          },
          {
            key: 'locked',
            label: 'Bị khóa / Tạm ngưng',
            value: summary.locked + summary.inactive,
            subtext: `${summary.locked} bị khóa · ${summary.inactive} vô hiệu`,
            icon: Lock,
            tone: 'danger',
            active: statusFilter === 'LOCKED',
            onClick: () => {
              setPositionFilter('');
              setStatusFilter(statusFilter === 'LOCKED' ? '' : 'LOCKED');
              setPage(1);
            },
          },
        ]}
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo tên, email, SĐT nhân viên..."
        onSearchSubmit={() => {
          setPage(1);
          setReloadKey((k) => k + 1);
        }}
        filters={[
          {
            key: 'dept',
            label: 'Phòng ban',
            value: deptFilter,
            onChange: (val) => {
              setDeptFilter(val);
              setPage(1);
            },
            options: [
              { value: '', label: 'Tất cả phòng ban' },
              ...departments.map((d) => ({ value: d._id, label: d.name })),
            ],
          },
          {
            key: 'position',
            label: 'Chức vụ',
            value: positionFilter,
            onChange: (val) => {
              setPositionFilter(val);
              setPage(1);
            },
            options: [
              { value: '', label: 'Tất cả' },
              { value: 'HEAD', label: 'Trưởng phòng' },
              { value: 'MEMBER', label: 'Nhân viên' },
            ],
          },
          {
            key: 'status',
            label: 'Trạng thái',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(1);
            },
            options: [
              { value: '', label: 'Tất cả' },
              { value: 'ACTIVE', label: 'Hoạt động' },
              { value: 'LOCKED', label: 'Bị khóa' },
              { value: 'INACTIVE', label: 'Vô hiệu' },
            ],
          },
        ]}
        onClearFilters={() => {
          setSearch('');
          setDeptFilter('');
          setPositionFilter('');
          setStatusFilter('');
          setPage(1);
        }}
      />

      <AdminDataTable
        columns={columns}
        data={items}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        pagination={pagination}
        onPageChange={(p) => setPage(p)}
        emptyMessage="Không tìm thấy nhân viên nào"
      />

      {showCreate && (
        <CreateStaffModal
          show
          mode="admin"
          departments={departments}
          onClose={() => setShowCreate(false)}
          onSuccess={() => {
            setPage(1);
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      {permTarget && (
        <EffectivePermissionsModal
          show
          staff={permTarget}
          catalog={catalog}
          onClose={() => setPermTarget(null)}
          onSaved={() => setReloadKey((k) => k + 1)}
        />
      )}

      {assignTarget && (
        <AssignDepartmentModal
          show
          user={assignTarget}
          departments={departments}
          onClose={() => setAssignTarget(null)}
          onSaved={() => setReloadKey((k) => k + 1)}
        />
      )}

      <ReasonDialog
        show={Boolean(lockTarget)}
        title={isLockingAction ? 'Khóa tài khoản nhân viên' : 'Mở khóa tài khoản nhân viên'}
        description={
          lockTarget
            ? isLockingAction
              ? `Nhập lý do khóa tài khoản ${lockTarget.full_name} (tối thiểu 10 ký tự theo BR-12).`
              : `Nhập lý do mở khóa tài khoản ${lockTarget.full_name} (tối thiểu 10 ký tự theo BR-12).`
            : ''
        }
        label="Lý do thực hiện"
        defaultValue={
          isLockingAction
            ? 'Tạm khóa tài khoản theo yêu cầu quản trị'
            : 'Mở khóa tài khoản hoạt động trở lại'
        }
        minLength={10}
        required
        confirmText={isLockingAction ? 'Khóa tài khoản' : 'Mở khóa'}
        variant={isLockingAction ? 'danger' : 'primary'}
        loading={locking}
        onConfirm={handleConfirmToggleLock}
        onClose={() => !locking && setLockTarget(null)}
      />
    </div>
  );
}
