import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Shield,
  Users,
  Package,
  ClipboardList,
  Save,
  Plus,
  Trash2,
} from 'lucide-react';
import rbacApi from '../api/rbac.api';
import PermissionMatrix from '../components/PermissionMatrix';
import DepartmentCeilingTab from '../components/DepartmentCeilingTab';
import DepartmentMembersTab from '../components/DepartmentMembersTab';
import Can from '../../../shared/components/Can';
import { PERMISSIONS, PERMISSION_LEVELS } from '../../../shared/constants/permission-keys';
import {
  AdminPageHeader,
  StatusBadge,
  LoadingState,
  ErrorState,
  EmptyState,
  ReasonDialog,
  ConfirmDialog,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

const TABS = [
  { key: 'info', label: 'Thông tin', icon: Building2 },
  { key: 'permissions', label: 'Trần quyền & Quyền nền TP', icon: Shield },
  { key: 'members', label: 'Thành viên', icon: Users },
  { key: 'presets', label: 'Gói quyền gợi ý', icon: Package },
  { key: 'logs', label: 'Nhật ký phòng', icon: ClipboardList },
];

export default function DepartmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();

  const [activeTab, setActiveTab] = useState('info');
  const [dept, setDept] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);

  // Editable states
  const [infoForm, setInfoForm] = useState({ name: '', code: '', description: '' });
  const [ceilingPerms, setCeilingPerms] = useState([]);
  const [headPerms, setHeadPerms] = useState([]);
  const [presets, setPresets] = useState([]);
  const [newPreset, setNewPreset] = useState({ name: '', description: '', permissions: [] });

  // Dialog states
  const [headAction, setHeadAction] = useState(null); // { userId, memberName }
  const [deletePresetIdx, setDeletePresetIdx] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadAll() {
      try {
        setLoading(true);
        setError('');
        const [deptRes, catRes, logRes] = await Promise.all([
          rbacApi.getDepartmentById(id),
          rbacApi.getPermissionCatalog(),
          rbacApi.getDepartmentAuditLogs(id, { limit: 30 }).catch(() => ({ data: { items: [] } })),
        ]);
        if (!active) return;
        const d = deptRes?.data;
        setDept(d);
        setCatalog(catRes?.data || null);
        setLogs(logRes?.data?.items || []);

        if (d) {
          setInfoForm({ name: d.name || '', code: d.code || '', description: d.description || '' });
          setCeilingPerms(d.allowed_permissions || []);
          setHeadPerms(d.head_permissions || []);
          setPresets(d.presets || []);
        }
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải chi tiết phòng ban').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAll();
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const handleReload = () => setReloadKey((k) => k + 1);

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await rbacApi.updateDepartment(id, { ...infoForm, version: dept.version });
      showSuccess('Cập nhật thông tin phòng ban thành công!');
      handleReload();
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi cập nhật thông tin').message);
    } finally {
      setSaving(false);
    }
  };

  const handleCeilingChange = (next) => {
    const added = next.filter((p) => !ceilingPerms.includes(p));
    setCeilingPerms(next);
    setHeadPerms((prev) =>
      Array.from(new Set([...prev.filter((p) => next.includes(p)), ...added])),
    );
  };

  const handleSavePermissions = async () => {
    setSaving(true);
    try {
      const ceilingSet = new Set(ceilingPerms);
      const filteredHead = headPerms.filter((p) => ceilingSet.has(p));
      await rbacApi.updateDepartmentPermissions(id, {
        allowed_permissions: ceilingPerms,
        head_permissions: filteredHead,
        version: dept.version,
      });
      showSuccess('Cập nhật trần quyền & quyền nền Trưởng phòng thành công!');
      handleReload();
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi lưu cấu hình quyền phòng ban').message);
    } finally {
      setSaving(false);
    }
  };

  const handleRequestSetHead = (userId, member) => {
    setHeadAction({
      userId,
      memberName: member?.full_name || '',
      isRemove: userId === null,
    });
  };

  const handleConfirmSetHead = async (reason) => {
    if (!headAction) return;
    setSaving(true);
    try {
      await rbacApi.setDepartmentHead(id, {
        user_id: headAction.userId,
        reason: reason.trim(),
        version: dept.version,
      });
      showSuccess('Đã cập nhật Trưởng phòng thành công!');
      setHeadAction(null);
      handleReload();
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi chỉ định Trưởng phòng').message);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePresets = async (nextPresets) => {
    setSaving(true);
    try {
      await rbacApi.updateDepartmentPresets(id, {
        presets: nextPresets,
        version: dept.version,
      });
      showSuccess('Cập nhật gói quyền gợi ý thành công!');
      setNewPreset({ name: '', description: '', permissions: [] });
      setDeletePresetIdx(null);
      handleReload();
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi lưu gói quyền').message);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !dept) {
    return <LoadingState message="Đang tải chi tiết phòng ban..." />;
  }

  if (error || !dept) {
    return (
      <div>
        <AdminPageHeader
          title="Chi tiết phòng ban"
          actions={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/departments')}
            >
              <ArrowLeft size={16} /> Quay lại
            </button>
          }
        />
        <ErrorState
          title="Không thể tải chi tiết phòng ban"
          message={error || 'Không tìm thấy phòng ban'}
          onRetry={handleReload}
        />
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title={dept.name}
        subtitle={
          <span className="admin-row-gap-sm" style={{ flexWrap: 'wrap', marginTop: '4px' }}>
            <span>
              Mã: <code className="admin-code-text">{dept.code}</code> • Phiên bản v{dept.version}
            </span>
            <StatusBadge
              tone={dept.is_active ? 'success' : 'danger'}
              label={dept.is_active ? 'Đang hoạt động' : 'Đang tạm ngưng'}
            />
          </span>
        }
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/admin/departments')}
          >
            <ArrowLeft size={16} /> Quay lại
          </button>
        }
      />

      {/* Tabs */}
      <div className="admin-tabs" style={{ flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              className={`admin-tab-btn admin-row-gap-sm ${active ? 'is-active' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >
              <Icon size={16} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Thông tin */}
      {activeTab === 'info' && (
        <form onSubmit={handleSaveInfo} className="card admin-stack-sm" style={{ maxWidth: '600px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Tên phòng ban</label>
            <input
              type="text"
              required
              className="form-control"
              value={infoForm.name}
              onChange={(e) => setInfoForm({ ...infoForm, name: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              Mã phòng ban{' '}
              {dept.member_count > 0 && (
                <span className="admin-text-muted" style={{ fontWeight: 400 }}>
                  (đã có thành viên — không được sửa)
                </span>
              )}
            </label>
            <input
              type="text"
              disabled={dept.member_count > 0}
              className="form-control admin-mono"
              value={infoForm.code}
              onChange={(e) => setInfoForm({ ...infoForm, code: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Mô tả nhiệm vụ</label>
            <textarea
              rows={3}
              className="form-control"
              value={infoForm.description}
              onChange={(e) => setInfoForm({ ...infoForm, description: e.target.value })}
            />
          </div>

          <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
            <div style={{ marginTop: '6px' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} /> {saving ? 'Đang lưu...' : 'Lưu thông tin'}
              </button>
            </div>
          </Can>
        </form>
      )}

      {/* Tab 2: Trần quyền & Quyền nền Trưởng phòng */}
      {activeTab === 'permissions' && (
        <DepartmentCeilingTab
          catalog={catalog}
          ceilingPerms={ceilingPerms}
          headPerms={headPerms}
          onChangeCeiling={handleCeilingChange}
          onChangeHead={setHeadPerms}
          onSave={handleSavePermissions}
          saving={saving}
        />
      )}

      {/* Tab 3: Thành viên */}
      {activeTab === 'members' && (
        <DepartmentMembersTab
          members={dept.members || []}
          catalog={catalog}
          onSetHead={handleRequestSetHead}
          onPermissionsSaved={handleReload}
        />
      )}

      {/* Tab 4: Gói quyền gợi ý */}
      {activeTab === 'presets' && (
        <div className="admin-stack-md">
          <div className="card">
            <h4 className="admin-card-title" style={{ marginBottom: '12px' }}>
              Các gói quyền gợi ý hiện có ({presets.length})
            </h4>
            {presets.length === 0 ? (
              <EmptyState compact title="Chưa có gói quyền gợi ý nào." />
            ) : (
              <div className="admin-stack-sm">
                {presets.map((pr, idx) => (
                  <div
                    key={pr._id || idx}
                    className="admin-subcard"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div className="admin-cell-strong">{pr.name}</div>
                      {pr.description && (
                        <div className="admin-cell-sub" style={{ marginBottom: '6px' }}>
                          {pr.description}
                        </div>
                      )}
                      <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap', gap: '4px' }}>
                        {(pr.permissions || []).map((c) => (
                          <span key={c} className="admin-code-pill" style={{ fontSize: '0.7rem' }}>
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                    <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => setDeletePresetIdx(idx)}
                        title="Xóa gói quyền"
                      >
                        <Trash2 size={15} />
                      </button>
                    </Can>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
            <div className="card">
              <h4 className="admin-card-title" style={{ marginBottom: '12px' }}>
                <Plus size={16} /> Thêm gói quyền gợi ý mới
              </h4>
              <div className="admin-grid-2" style={{ marginBottom: '12px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Tên gói (vd: Biên tập viên)"
                  value={newPreset.name}
                  onChange={(e) => setNewPreset({ ...newPreset, name: e.target.value })}
                />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Mô tả ngắn"
                  value={newPreset.description}
                  onChange={(e) => setNewPreset({ ...newPreset, description: e.target.value })}
                />
              </div>
              <PermissionMatrix
                catalog={catalog}
                selected={newPreset.permissions}
                onChange={(perms) => setNewPreset({ ...newPreset, permissions: perms })}
                mode="delegate"
                allowedScope={ceilingPerms.filter(
                  (p) => catalog?.meta?.[p]?.level === PERMISSION_LEVELS.DELEGABLE,
                )}
                hideAdminOnly
              />
              <div style={{ marginTop: '12px' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={saving || !newPreset.name.trim() || newPreset.permissions.length === 0}
                  onClick={() => handleSavePresets([...presets, newPreset])}
                >
                  Lưu gói quyền mới
                </button>
              </div>
            </div>
          </Can>
        </div>
      )}

      {/* Tab 5: Nhật ký phòng */}
      {activeTab === 'logs' && (
        <div className="card">
          <h4 className="admin-card-title" style={{ marginBottom: '14px' }}>
            Nhật ký thay đổi của phòng ({logs.length})
          </h4>
          {logs.length === 0 ? (
            <EmptyState compact title="Chưa có bản ghi nhật ký nào cho phòng ban này." />
          ) : (
            <div className="admin-stack-sm">
              {logs.map((log) => (
                <div
                  key={log._id}
                  style={{
                    borderBottom: '1px solid var(--admin-border-subtle)',
                    paddingBottom: '10px',
                    fontSize: '0.85rem',
                  }}
                >
                  <div className="admin-kv-row" style={{ marginBottom: '4px' }}>
                    <strong>{log.action}</strong>
                    <span className="admin-cell-sub">
                      {new Date(log.created_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <div className="admin-cell-sub">
                    Thực hiện: <strong>{log.actor_user_id?.full_name || 'Hệ thống'}</strong>
                    {log.target_user_id && (
                      <>
                        {' '}
                        → Đối tượng: <strong>{log.target_user_id.full_name}</strong>
                      </>
                    )}
                  </div>
                  {log.reason && (
                    <div className="admin-cell-sub" style={{ marginTop: '2px' }}>
                      Lý do: {log.reason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ReasonDialog
        show={Boolean(headAction)}
        title={headAction?.isRemove ? 'Gỡ chức Trưởng phòng' : 'Chỉ định Trưởng phòng'}
        description={
          headAction?.isRemove
            ? `Gỡ chức Trưởng phòng của ${headAction.memberName || 'nhân viên hiện tại'} (yêu cầu lý do tối thiểu 10 ký tự theo BR-12).`
            : `Bổ nhiệm ${headAction?.memberName || 'nhân viên'} làm Trưởng phòng ${dept.name} (yêu cầu lý do tối thiểu 10 ký tự theo BR-12).`
        }
        label="Lý do thay đổi Trưởng phòng"
        defaultValue={
          headAction?.isRemove
            ? 'Điều chỉnh nhân sự Trưởng phòng theo quyết định quản trị'
            : 'Bổ nhiệm Trưởng phòng phụ trách nghiệp vụ'
        }
        minLength={10}
        required
        confirmText={headAction?.isRemove ? 'Gỡ chức Trưởng phòng' : 'Xác nhận chỉ định'}
        variant={headAction?.isRemove ? 'danger' : 'primary'}
        loading={saving}
        onConfirm={handleConfirmSetHead}
        onClose={() => !saving && setHeadAction(null)}
      />

      <ConfirmDialog
        show={deletePresetIdx !== null}
        title="Xóa gói quyền gợi ý"
        message={
          deletePresetIdx !== null && presets[deletePresetIdx]
            ? `Bạn có chắc chắn muốn xóa gói quyền "${presets[deletePresetIdx].name}"?`
            : ''
        }
        confirmText="Xóa gói quyền"
        variant="danger"
        loading={saving}
        onConfirm={() => handleSavePresets(presets.filter((_, i) => i !== deletePresetIdx))}
        onCancel={() => !saving && setDeletePresetIdx(null)}
      />
    </div>
  );
}
