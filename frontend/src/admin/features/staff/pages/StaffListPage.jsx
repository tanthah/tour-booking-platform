import { useState, useEffect, useCallback } from 'react';
import { UserPlus, Building2, Key, Lock, Unlock, RefreshCw, Users, Crown } from 'lucide-react';
import staffApi from '../api/staff.api';
import rbacApi from '../../rbac/api/rbac.api';
import CreateStaffModal from '../components/CreateStaffModal';
import EffectivePermissionsModal from '../../rbac/components/EffectivePermissionsModal';
import AssignDepartmentModal from '../components/AssignDepartmentModal';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { usePermission } from '../../../shared/hooks/usePermission';
import { AdminPageHeader, AdminFilterBar, AdminDataTable } from '../../../shared/components';

export default function StaffListPage() {
  const { hasPerm } = usePermission();
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, total_pages: 1 });

  // Filters
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [positionFilter, setPositionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [showCreate, setShowCreate] = useState(false);
  const [permTarget, setPermTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);

  useEffect(() => {
    const loadInit = async () => {
      try {
        const [deptRes, catRes] = await Promise.all([
          rbacApi.listDepartments({ limit: 50 }).catch(() => ({ data: { items: [] } })),
          rbacApi.getPermissionCatalog().catch(() => ({ data: null })),
        ]);
        setDepartments(deptRes?.data?.items || []);
        setCatalog(catRes?.data || null);
      } catch {
        // ignore
      }
    };
    loadInit();
  }, []);

  const fetchStaff = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError('');
        const params = { page, limit: pagination.limit };
        if (search.trim()) params.search = search.trim();
        if (deptFilter) params.department_id = deptFilter;
        if (positionFilter) params.position = positionFilter;
        if (statusFilter) params.status = statusFilter;

        const res = await staffApi.listStaff(params);
        setItems(res?.data?.items || []);
        setPagination(res?.data?.pagination || { page, limit: 15, total: 0, total_pages: 1 });
      } catch (err) {
        setError(err?.message || 'Không thể tải danh sách nhân viên');
      } finally {
        setLoading(false);
      }
    },
    [search, deptFilter, positionFilter, statusFilter, pagination.limit]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchStaff(1), 200);
    return () => clearTimeout(t);
  }, [fetchStaff]);

  const handleToggleLock = async (staff) => {
    const nextStatus = staff.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    const reason = window.prompt(
      nextStatus === 'LOCKED'
        ? `Nhập lý do khóa tài khoản ${staff.full_name}:`
        : `Nhập lý do mở khóa tài khoản ${staff.full_name}:`,
      nextStatus === 'LOCKED' ? 'Tạm khóa theo yêu cầu quản trị' : 'Mở khóa hoạt động lại'
    );
    if (reason === null) return;
    try {
      await staffApi.changeStaffStatus(staff._id, { status: nextStatus, reason });
      fetchStaff(pagination.page);
    } catch (err) {
      window.alert(err?.message || 'Không thể đổi trạng thái tài khoản');
    }
  };

  const columns = [
    {
      key: 'user',
      title: 'Nhân viên',
      render: (u) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{u.full_name}</div>
          <div style={{ fontSize: '12px', color: '#64748b' }}>{u.email} • {u.phone}</div>
          {u.must_change_password && (
            <span style={{ fontSize: '10px', background: '#fef3c7', color: '#92400e', padding: '1px 6px', borderRadius: '999px', fontWeight: 600 }}>
              Chưa đổi MK tạm
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'department',
      title: 'Phòng ban',
      render: (u) =>
        u.role_id?.code === 'admin' ? (
          <span style={{ background: '#ede9fe', color: '#6d28d9', padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 700 }}>
            Ban Quản trị (Admin)
          </span>
        ) : u.department_id ? (
          <div>
            <div style={{ fontWeight: 600, fontSize: '13px' }}>{u.department_id.name}</div>
            <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>{u.department_id.code}</div>
          </div>
        ) : (
          <span style={{ color: '#94a3b8', fontSize: '12px', fontStyle: 'italic' }}>Chưa gán phòng</span>
        ),
    },
    {
      key: 'position',
      title: 'Chức vụ',
      align: 'center',
      render: (u) =>
        u.role_id?.code === 'admin' ? (
          <span style={{ fontWeight: 700, fontSize: '12px', color: '#6d28d9' }}>Admin</span>
        ) : u.position === 'HEAD' ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 700 }}>
            <Crown size={12} /> Trưởng phòng
          </span>
        ) : (
          <span style={{ background: '#f1f5f9', color: '#334155', padding: '3px 10px', borderRadius: '999px', fontSize: '12px' }}>Nhân viên</span>
        ),
    },
    {
      key: 'created_by',
      title: 'Người tạo',
      render: (u) => (
        <span style={{ fontSize: '12px', color: '#475569' }}>
          {u.created_by?.full_name || 'Hệ thống / Tự ĐK'}
        </span>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      align: 'center',
      render: (u) => (
        <span
          style={{
            padding: '3px 10px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 600,
            background: u.status === 'ACTIVE' ? '#dcfce7' : '#fee2e2',
            color: u.status === 'ACTIVE' ? '#166534' : '#991b1b',
          }}
        >
          {u.status}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Hành động',
      align: 'center',
      render: (u) => (
        <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
          {hasPerm(PERMISSIONS.DEPARTMENT_MANAGE) && u.role_id?.code !== 'admin' && (
            <button
              type="button"
              onClick={() => setAssignTarget(u)}
              title="Gán / Chuyển phòng ban"
              style={{ padding: '5px 8px', borderRadius: '6px', background: '#f1f5f9', color: '#334155', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Building2 size={14} /> Phòng
            </button>
          )}
          {hasPerm(PERMISSIONS.DEPARTMENT_MANAGE) && (
            <button
              type="button"
              onClick={() => setPermTarget(u)}
              title="Xem quyền hiệu lực & Cấu hình ngoại lệ"
              style={{ padding: '5px 8px', borderRadius: '6px', background: '#eff6ff', color: '#2563eb', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Key size={14} /> Quyền
            </button>
          )}
          {hasPerm(PERMISSIONS.USER_MANAGE) && (
            <button
              type="button"
              onClick={() => handleToggleLock(u)}
              title={u.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
              style={{ padding: '5px 8px', borderRadius: '6px', background: u.status === 'ACTIVE' ? '#fef2f2' : '#ecfdf5', color: u.status === 'ACTIVE' ? '#dc2626' : '#059669', fontSize: '12px' }}
            >
              {u.status === 'ACTIVE' ? <Lock size={14} /> : <Unlock size={14} />}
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
            <Users size={24} color="var(--primary-color)" /> Quản lý Tài khoản Nhân viên
          </span>
        }
        subtitle="Tạo tài khoản email đăng nhập nhân viên, phân bổ phòng ban, chức vụ và cấu hình ngoại lệ quyền (tách biệt khỏi Khách hàng)"
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => fetchStaff(pagination.page)}>
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
            <Can perform={PERMISSIONS.USER_MANAGE}>
              <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
                <UserPlus size={18} /> Tạo nhân viên
              </button>
            </Can>
          </>
        }
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên, email, SĐT nhân viên..."
        onSearchSubmit={() => fetchStaff(1)}
        filters={[
          {
            key: 'dept',
            label: 'Phòng ban',
            value: deptFilter,
            onChange: setDeptFilter,
            options: [
              { value: '', label: 'Tất cả phòng ban' },
              ...departments.map((d) => ({ value: d._id, label: d.name })),
            ],
          },
          {
            key: 'position',
            label: 'Chức vụ',
            value: positionFilter,
            onChange: setPositionFilter,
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
            onChange: setStatusFilter,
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
        }}
      />

      {error && <div style={{ color: '#dc2626', marginBottom: '12px' }}>{error}</div>}

      <AdminDataTable
        columns={columns}
        data={items}
        loading={loading}
        pagination={pagination}
        onPageChange={(p) => fetchStaff(p)}
        emptyMessage="Không tìm thấy nhân viên nào"
      />

      {showCreate && (
        <CreateStaffModal
          mode="admin"
          departments={departments}
          onClose={() => setShowCreate(false)}
          onSuccess={() => fetchStaff(1)}
        />
      )}

      {permTarget && (
        <EffectivePermissionsModal
          staff={permTarget}
          catalog={catalog}
          onClose={() => setPermTarget(null)}
          onSaved={() => fetchStaff(pagination.page)}
        />
      )}

      {assignTarget && (
        <AssignDepartmentModal
          user={assignTarget}
          departments={departments}
          onClose={() => setAssignTarget(null)}
          onSaved={() => fetchStaff(pagination.page)}
        />
      )}
    </div>
  );
}
