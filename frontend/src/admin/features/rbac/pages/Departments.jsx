import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Building2, Eye, Power, RefreshCw, X } from 'lucide-react';
import rbacApi from '../api/rbac.api';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { AdminPageHeader, AdminFilterBar, AdminDataTable } from '../../../shared/components';

export default function Departments() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modal tạo phòng
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', code: '', description: '' });
  const [creating, setCreating] = useState(false);

  const fetchDepartments = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { limit: 50 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== '') params.is_active = statusFilter;
      const res = await rbacApi.listDepartments(params);
      setItems(res?.data?.items || []);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách phòng ban');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(fetchDepartments, 200);
    return () => clearTimeout(t);
  }, [fetchDepartments]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await rbacApi.createDepartment(createForm);
      window.alert('Tạo phòng ban mới thành công!');
      setShowCreate(false);
      setCreateForm({ name: '', code: '', description: '' });
      fetchDepartments();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi tạo phòng ban');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (dept) => {
    const nextActive = !dept.is_active;
    const ok = window.confirm(
      nextActive
        ? `Kích hoạt lại phòng ban "${dept.name}"?`
        : `Vô hiệu hóa phòng ban "${dept.name}"? Toàn bộ thành viên trong phòng sẽ mất quyền hiệu lực ngay lập tức.`
    );
    if (!ok) return;
    try {
      await rbacApi.changeDepartmentStatus(dept._id, {
        is_active: nextActive,
        version: dept.version,
      });
      fetchDepartments();
    } catch (err) {
      window.alert(err?.message || 'Không thể cập nhật trạng thái phòng ban');
    }
  };

  const columns = [
    {
      key: 'name',
      title: 'Phòng ban',
      render: (d) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{d.name}</div>
          <div style={{ fontSize: '12px', color: '#64748b', fontFamily: 'monospace' }}>{d.code}</div>
        </div>
      ),
    },
    {
      key: 'head',
      title: 'Trưởng phòng',
      render: (d) =>
        d.head_id ? (
          <div>
            <div style={{ fontWeight: 600, fontSize: '13px' }}>{d.head_id.full_name}</div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>{d.head_id.email}</div>
          </div>
        ) : (
          <span style={{ color: '#94a3b8', fontSize: '12px', fontStyle: 'italic' }}>Chưa chỉ định</span>
        ),
    },
    {
      key: 'member_count',
      title: 'Thành viên',
      align: 'center',
      render: (d) => <span style={{ fontWeight: 700 }}>{d.member_count || 0}</span>,
    },
    {
      key: 'allowed_permissions_count',
      title: 'Quyền trong trần',
      align: 'center',
      render: (d) => (
        <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 600 }}>
          {d.allowed_permissions_count || 0} mã
        </span>
      ),
    },
    {
      key: 'is_active',
      title: 'Trạng thái',
      align: 'center',
      render: (d) => (
        <span
          style={{
            padding: '3px 10px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 600,
            background: d.is_active ? '#dcfce7' : '#fee2e2',
            color: d.is_active ? '#166534' : '#991b1b',
          }}
        >
          {d.is_active ? 'Đang hoạt động' : 'Tạm ngưng'}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Hành động',
      align: 'center',
      render: (d) => (
        <div style={{ display: 'inline-flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => navigate(`/admin/departments/${d._id}`)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '6px', background: '#eff6ff', color: '#2563eb', fontSize: '12px', fontWeight: 600 }}
          >
            <Eye size={14} /> Chi tiết
          </button>
          <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
            <button
              type="button"
              onClick={() => handleToggleStatus(d)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '6px', background: d.is_active ? '#fef2f2' : '#ecfdf5', color: d.is_active ? '#dc2626' : '#059669', fontSize: '12px', fontWeight: 600 }}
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
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Building2 size={24} color="var(--primary-color)" /> Quản lý Phòng ban & Trần quyền
          </span>
        }
        subtitle="Cấu hình cơ cấu phòng ban, trần quyền tối đa, quyền nền Trưởng phòng và gói quyền gợi ý"
        actions={
          <>
            <button className="btn btn-secondary" onClick={fetchDepartments}>
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
            <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
              <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
                <Plus size={18} /> Tạo phòng ban
              </button>
            </Can>
          </>
        }
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên hoặc mã phòng ban..."
        onSearchSubmit={fetchDepartments}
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

      {error && <div style={{ color: '#dc2626', marginBottom: '12px', fontSize: '14px' }}>{error}</div>}

      <AdminDataTable columns={columns} data={items} loading={loading} emptyMessage="Chưa có phòng ban nào" />

      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ width: '100%', maxWidth: '460px', background: '#fff', borderRadius: '14px', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Tạo phòng ban mới</strong>
              <button type="button" onClick={() => setShowCreate(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreate} style={{ padding: '20px', display: 'grid', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Tên phòng ban *</label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  placeholder="Ví dụ: Chăm sóc khách hàng VIP"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Mã phòng (a-z0-9_) *</label>
                <input
                  type="text"
                  required
                  value={createForm.code}
                  onChange={(e) => setCreateForm({ ...createForm, code: e.target.value.toLowerCase() })}
                  placeholder="vip_cs"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontFamily: 'monospace' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Mô tả nhiệm vụ</label>
                <textarea
                  rows={3}
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                <button type="button" onClick={() => setShowCreate(false)} style={{ padding: '9px 14px', borderRadius: '8px', background: '#f1f5f9', fontWeight: 600 }}>
                  Hủy
                </button>
                <button type="submit" disabled={creating} style={{ padding: '9px 18px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 600 }}>
                  {creating ? 'Đang tạo...' : 'Tạo phòng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
