import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Shield, Users, Package, ClipboardList, Save, Plus, Trash2 } from 'lucide-react';
import rbacApi from '../api/rbac.api';
import PermissionMatrix from '../components/PermissionMatrix';
import DepartmentCeilingTab from '../components/DepartmentCeilingTab';
import DepartmentMembersTab from '../components/DepartmentMembersTab';
import Can from '../../../shared/components/Can';
import { PERMISSIONS, PERMISSION_LEVELS } from '../../../shared/constants/permission-keys';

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

  const [activeTab, setActiveTab] = useState('info');
  const [dept, setDept] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Editable states
  const [infoForm, setInfoForm] = useState({ name: '', code: '', description: '' });
  const [ceilingPerms, setCeilingPerms] = useState([]);
  const [headPerms, setHeadPerms] = useState([]);
  const [presets, setPresets] = useState([]);
  const [newPreset, setNewPreset] = useState({ name: '', description: '', permissions: [] });

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [deptRes, catRes, logRes] = await Promise.all([
        rbacApi.getDepartmentById(id),
        rbacApi.getPermissionCatalog(),
        rbacApi.getDepartmentAuditLogs(id, { limit: 30 }).catch(() => ({ data: { items: [] } })),
      ]);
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
      window.alert(err?.message || 'Không thể tải chi tiết phòng ban');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await rbacApi.updateDepartment(id, { ...infoForm, version: dept.version });
      window.alert('Cập nhật thông tin phòng ban thành công!');
      loadAll();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi cập nhật thông tin');
    } finally {
      setSaving(false);
    }
  };

  const handleCeilingChange = (next) => {
    const added = next.filter((p) => !ceilingPerms.includes(p));
    setCeilingPerms(next);
    setHeadPerms((prev) => Array.from(new Set([...prev.filter((p) => next.includes(p)), ...added])));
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
      window.alert('Cập nhật trần quyền & quyền nền Trưởng phòng thành công!');
      loadAll();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi lưu cấu hình quyền phòng ban');
    } finally {
      setSaving(false);
    }
  };

  const handleSetHead = async (userId) => {
    const reason = window.prompt('Nhập lý do chỉ định/thay đổi Trưởng phòng (tối thiểu 10 ký tự):', 'Bổ nhiệm Trưởng phòng phụ trách nghiệp vụ');
    if (!reason || reason.trim().length < 10) return;
    try {
      await rbacApi.setDepartmentHead(id, {
        user_id: userId,
        reason: reason.trim(),
        version: dept.version,
      });
      window.alert('Đã cập nhật Trưởng phòng thành công!');
      loadAll();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi chỉ định Trưởng phòng');
    }
  };

  const handleSavePresets = async (nextPresets) => {
    setSaving(true);
    try {
      await rbacApi.updateDepartmentPresets(id, {
        presets: nextPresets,
        version: dept.version,
      });
      window.alert('Cập nhật gói quyền gợi ý thành công!');
      setNewPreset({ name: '', description: '', permissions: [] });
      loadAll();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi lưu gói quyền');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Đang tải chi tiết phòng ban...</div>;
  }
  if (!dept) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#dc2626' }}>Không tìm thấy phòng ban</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <button
          type="button"
          onClick={() => navigate('/admin/departments')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '8px', background: '#f1f5f9', fontWeight: 600, fontSize: '13px' }}
        >
          <ArrowLeft size={16} /> Quay lại
        </button>
        <div>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 700 }}>{dept.name}</h2>
          <div style={{ fontSize: '12px', color: '#64748b' }}>
            Mã: <code>{dept.code}</code> • Phiên bản v{dept.version} • {dept.is_active ? 'Đang hoạt động' : 'Đang tạm ngưng'}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '6px', borderBottom: '1px solid #e2e8f0', marginBottom: '20px', flexWrap: 'wrap' }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 16px',
                borderBottom: active ? '2px solid #2563eb' : '2px solid transparent',
                color: active ? '#2563eb' : '#64748b',
                fontWeight: active ? 700 : 500,
                fontSize: '14px',
              }}
            >
              <Icon size={16} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Thông tin */}
      {activeTab === 'info' && (
        <form onSubmit={handleSaveInfo} style={{ maxWidth: '600px', background: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'grid', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Tên phòng ban</label>
            <input
              type="text"
              required
              value={infoForm.name}
              onChange={(e) => setInfoForm({ ...infoForm, name: e.target.value })}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
              Mã phòng ban {dept.member_count > 0 && <span style={{ color: '#64748b', fontWeight: 400 }}>(đã có thành viên — không được sửa)</span>}
            </label>
            <input
              type="text"
              disabled={dept.member_count > 0}
              value={infoForm.code}
              onChange={(e) => setInfoForm({ ...infoForm, code: e.target.value })}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontFamily: 'monospace', background: dept.member_count > 0 ? '#f8fafc' : '#fff' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Mô tả nhiệm vụ</label>
            <textarea
              rows={3}
              value={infoForm.description}
              onChange={(e) => setInfoForm({ ...infoForm, description: e.target.value })}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
          </div>
          <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
            <div>
              <button type="submit" disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 18px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 600 }}>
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
          onSetHead={handleSetHead}
          onPermissionsSaved={loadAll}
        />
      )}

      {/* Tab 4: Gói quyền gợi ý */}
      {activeTab === 'presets' && (
        <div style={{ display: 'grid', gap: '16px' }}>
          <div style={{ background: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: '15px' }}>Các gói quyền gợi ý hiện có ({presets.length})</h4>
            {presets.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '13px' }}>Chưa có gói quyền gợi ý nào.</p>
            ) : (
              <div style={{ display: 'grid', gap: '10px' }}>
                {presets.map((pr, idx) => (
                  <div key={pr._id || idx} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14px' }}>{pr.name}</div>
                      {pr.description && <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '6px' }}>{pr.description}</div>}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {(pr.permissions || []).map((c) => (
                          <span key={c} style={{ background: '#eff6ff', color: '#1d4ed8', fontSize: '11px', padding: '2px 7px', borderRadius: '6px', fontFamily: 'monospace' }}>
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                    <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
                      <button
                        type="button"
                        onClick={() => handleSavePresets(presets.filter((_, i) => i !== idx))}
                        style={{ color: '#dc2626', padding: '6px' }}
                        title="Xóa gói quyền"
                      >
                        <Trash2 size={16} />
                      </button>
                    </Can>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
            <div style={{ background: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h4 style={{ margin: '0 0 12px', fontSize: '15px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Plus size={16} /> Thêm gói quyền gợi ý mới
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <input
                  type="text"
                  placeholder="Tên gói (vd: Biên tập viên)"
                  value={newPreset.name}
                  onChange={(e) => setNewPreset({ ...newPreset, name: e.target.value })}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <input
                  type="text"
                  placeholder="Mô tả ngắn"
                  value={newPreset.description}
                  onChange={(e) => setNewPreset({ ...newPreset, description: e.target.value })}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <PermissionMatrix
                catalog={catalog}
                selected={newPreset.permissions}
                onChange={(perms) => setNewPreset({ ...newPreset, permissions: perms })}
                mode="delegate"
                allowedScope={ceilingPerms.filter((p) => catalog?.meta?.[p]?.level === PERMISSION_LEVELS.DELEGABLE)}
                hideAdminOnly
              />
              <div style={{ marginTop: '12px' }}>
                <button
                  type="button"
                  disabled={saving || !newPreset.name.trim() || newPreset.permissions.length === 0}
                  onClick={() => handleSavePresets([...presets, newPreset])}
                  style={{ padding: '9px 18px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 600, fontSize: '13px' }}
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
        <div style={{ background: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <h4 style={{ margin: '0 0 14px', fontSize: '15px' }}>Nhật ký thay đổi của phòng ({logs.length})</h4>
          {logs.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '13px' }}>Chưa có bản ghi nhật ký nào cho phòng ban này.</p>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {logs.map((log) => (
                <div key={log._id} style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '10px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <strong>{log.action}</strong>
                    <span style={{ color: '#64748b', fontSize: '12px' }}>
                      {new Date(log.created_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <div style={{ color: '#475569' }}>
                    Thực hiện: <strong>{log.actor_user_id?.full_name || 'Hệ thống'}</strong>
                    {log.target_user_id && <> → Đối tượng: <strong>{log.target_user_id.full_name}</strong></>}
                  </div>
                  {log.reason && <div style={{ color: '#64748b', fontSize: '12px', marginTop: '2px' }}>Lý do: {log.reason}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
