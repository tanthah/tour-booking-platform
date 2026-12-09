import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Building2, Eye, Power, RefreshCw, CheckCircle2, Users } from 'lucide-react';
import rbacApi from '../api/rbac.api';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  AdminSummaryCards,
  StatusBadge,
  AdminModal,
  ConfirmDialog,
  GlobalAlert,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

export default function Departments() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    with_head: 0,
    total_members: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Modal tạo phòng
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', code: '', description: '' });
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  // Xác nhận đổi trạng thái phòng
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');
        const params = { limit: 50 };
        if (search.trim()) params.search = search.trim();
        if (statusFilter !== '') params.is_active = statusFilter;
        const res = await rbacApi.listDepartments(params);
        if (!active) return;
        const list = res?.data?.items || [];
        setItems(list);
        if (res?.data?.summary) {
          setSummary(res.data.summary);
        } else {
          setSummary({
            total: list.length,
            active: list.filter((d) => d.is_active).length,
            inactive: list.filter((d) => !d.is_active).length,
            with_head: list.filter((d) => Boolean(d.head_id)).length,
            total_members: list.reduce((sum, d) => sum + (d.member_count || 0), 0),
          });
        }
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách phòng ban').message);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [search, statusFilter, reloadKey]);

  const handleCloseCreate = () => {
    if (creating) return;
    setShowCreate(false);
    setCreateError('');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreating(true);
    try {
      await rbacApi.createDepartment(createForm);
      showSuccess('Tạo phòng ban mới thành công!');
      setShowCreate(false);
      setCreateForm({ name: '', code: '', description: '' });
      setReloadKey((k) => k + 1);
    } catch (err) {
      const msg = parseAdminError(err, 'Lỗi khi tạo phòng ban').message;
      setCreateError(msg);
      showError(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!toggleTarget) return;
    const nextActive = !toggleTarget.is_active;
    try {
      setToggling(true);
      await rbacApi.changeDepartmentStatus(toggleTarget._id, {
        is_active: nextActive,
        version: toggleTarget.version,
      });
      showSuccess(
        nextActive
          ? `Đã kích hoạt lại phòng ban "${toggleTarget.name}"`
          : `Đã tạm ngưng phòng ban "${toggleTarget.name}"`,
      );
      setToggleTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      showError(parseAdminError(err, 'Không thể cập nhật trạng thái phòng ban').message);
    } finally {
      setToggling(false);
    }
  };

  const columns = [
    {
      key: 'name',
      title: 'Phòng ban',
      render: (d) => (
        <div>
          <div className="admin-cell-strong">{d.name}</div>
          <div className="admin-cell-sub admin-mono">{d.code}</div>
        </div>
      ),
    },
    {
      key: 'head',
      title: 'Trưởng phòng',
      render: (d) =>
        d.head_id ? (
          <div>
            <div className="admin-cell-strong">{d.head_id.full_name}</div>
            <div className="admin-cell-sub">{d.head_id.email}</div>
          </div>
        ) : (
          <span className="admin-cell-sub" style={{ fontStyle: 'italic' }}>
            Chưa chỉ định
          </span>
        ),
    },
    {
      key: 'member_count',
      title: 'Thành viên',
      align: 'center',
      render: (d) => <span className="admin-cell-strong">{d.member_count || 0}</span>,
    },
    {
      key: 'allowed_permissions_count',
      title: 'Quyền trong trần',
      align: 'center',
      render: (d) => (
        <StatusBadge tone="primary" label={`${d.allowed_permissions_count || 0} mã`} />
      ),
    },
    {
      key: 'is_active',
      title: 'Trạng thái',
      align: 'center',
      render: (d) => (
        <StatusBadge
          tone={d.is_active ? 'success' : 'danger'}
          label={d.is_active ? 'Đang hoạt động' : 'Tạm ngưng'}
        />
      ),
    },
    {
      key: 'actions',
      title: 'Hành động',
      align: 'center',
      render: (d) => (
        <div className="admin-row-gap-sm" style={{ justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={() => navigate(`/admin/departments/${d._id}`)}
          >
            <Eye size={14} /> Chi tiết
          </button>
          <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
            <button
              type="button"
              className={`btn btn-sm ${d.is_active ? 'btn-outline-danger' : 'btn-outline-success'}`}
              onClick={() => setToggleTarget(d)}
              title={d.is_active ? 'Vô hiệu hóa phòng' : 'Kích hoạt lại phòng'}
            >
              <Power size={14} /> {d.is_active ? 'Tạm ngưng' : 'Kích hoạt'}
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
          <span className="admin-row-gap-sm">
            <Building2 size={24} className="admin-text-primary" /> Quản lý Phòng ban &amp; Trần quyền
          </span>
        }
        subtitle="Cấu hình cơ cấu phòng ban, trần quyền tối đa, quyền nền Trưởng phòng và gói quyền gợi ý"
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
            <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setCreateError('');
                  setShowCreate(true);
                }}
              >
                <Plus size={18} /> Tạo phòng ban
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
            label: 'Tổng phòng ban',
            value: summary.total,
            icon: Building2,
            tone: 'primary',
            active: statusFilter === '',
            onClick: () => setStatusFilter(''),
          },
          {
            key: 'active',
            label: 'Đang hoạt động',
            value: summary.active,
            icon: CheckCircle2,
            tone: 'success',
            active: statusFilter === 'true',
            onClick: () => setStatusFilter(statusFilter === 'true' ? '' : 'true'),
          },
          {
            key: 'inactive',
            label: 'Tạm ngưng',
            value: summary.inactive,
            icon: Power,
            tone: 'danger',
            active: statusFilter === 'false',
            onClick: () => setStatusFilter(statusFilter === 'false' ? '' : 'false'),
          },
          {
            key: 'members',
            label: 'Tổng nhân sự thuộc phòng',
            value: summary.total_members,
            subtext: `${summary.with_head}/${summary.total} phòng đã có Trưởng phòng`,
            icon: Users,
            tone: 'info',
          },
        ]}
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên hoặc mã phòng ban..."
        onSearchSubmit={() => setReloadKey((k) => k + 1)}
        filters={[
          {
            key: 'status',
            label: 'Trạng thái',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: '', label: 'Tất cả' },
              { value: 'true', label: 'Đang hoạt động' },
              { value: 'false', label: 'Tạm ngưng' },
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
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyMessage="Chưa có phòng ban nào"
      />

      <AdminModal
        show={showCreate}
        onClose={handleCloseCreate}
        title="Tạo phòng ban mới"
        loading={creating}
      >
        <form onSubmit={handleCreate} className="admin-stack-sm">
          {createError && (
            <GlobalAlert
              variant="error"
              message={createError}
              onDismiss={() => setCreateError('')}
            />
          )}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              Tên phòng ban <span className="admin-text-danger">*</span>
            </label>
            <input
              type="text"
              required
              className="form-control"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder="Ví dụ: Chăm sóc khách hàng VIP"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              Mã phòng (a-z0-9_) <span className="admin-text-danger">*</span>
            </label>
            <input
              type="text"
              required
              className="form-control admin-mono"
              value={createForm.code}
              onChange={(e) =>
                setCreateForm({ ...createForm, code: e.target.value.toLowerCase() })
              }
              placeholder="vip_cs"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Mô tả nhiệm vụ</label>
            <textarea
              rows={3}
              className="form-control"
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            />
          </div>

          <div
            className="admin-row-gap-sm"
            style={{ justifyContent: 'flex-end', marginTop: '8px' }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCloseCreate}
              disabled={creating}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Đang tạo...' : 'Tạo phòng'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        show={Boolean(toggleTarget)}
        title={toggleTarget?.is_active ? 'Tạm ngưng phòng ban' : 'Kích hoạt lại phòng ban'}
        message={
          toggleTarget
            ? toggleTarget.is_active
              ? `Vô hiệu hóa phòng ban "${toggleTarget.name}"? Toàn bộ thành viên trong phòng sẽ mất quyền hiệu lực ngay lập tức.`
              : `Kích hoạt lại phòng ban "${toggleTarget.name}"?`
            : ''
        }
        confirmText={toggleTarget?.is_active ? 'Tạm ngưng' : 'Kích hoạt'}
        variant={toggleTarget?.is_active ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => !toggling && setToggleTarget(null)}
      />
    </div>
  );
}
