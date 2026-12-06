import { useState, useEffect, useCallback, useMemo } from 'react';
import { UserCog, UserPlus, Save, Package, History, Crown, RefreshCw } from 'lucide-react';
import staffApi from '../api/staff.api';
import rbacApi from '../../rbac/api/rbac.api';
import PermissionMatrix from '../../rbac/components/PermissionMatrix';
import CreateStaffModal from '../components/CreateStaffModal';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { usePermission } from '../../../shared/hooks/usePermission';

export default function MyTeamPage() {
  const { user, hasPerm } = usePermission();
  const [teamData, setTeamData] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [grantable, setGrantable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Selected member & detail
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [memberDetail, setMemberDetail] = useState(null);
  const [loadingMember, setLoadingMember] = useState(false);

  // Editing permissions state
  const [checkedPerms, setCheckedPerms] = useState([]);
  const [initialPerms, setInitialPerms] = useState([]);
  const [reason, setReason] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [saving, setSaving] = useState(false);

  // Modals / Tabs
  const [activeView, setActiveView] = useState('members'); // 'members' | 'history'
  const [historyItems, setHistoryItems] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const loadTeam = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [teamRes, catRes, grantRes] = await Promise.all([
        staffApi.getMyTeam(),
        rbacApi.getPermissionCatalog(),
        hasPerm(PERMISSIONS.STAFF_GRANT)
          ? staffApi.getGrantablePermissions().catch(() => ({ data: { grantable_permissions: [] } }))
          : Promise.resolve({ data: { grantable_permissions: [] } }),
      ]);
      const td = teamRes?.data;
      setTeamData(td);
      setCatalog(catRes?.data || null);
      setGrantable(grantRes?.data?.grantable_permissions || []);

      const members = td?.members || [];
      if (!selectedMemberId && members.length > 0) {
        const firstMember = members.find((m) => m.position === 'MEMBER') || members[0];
        setSelectedMemberId(firstMember._id);
      }
    } catch (err) {
      setError(err?.message || 'Không thể tải thông tin phòng ban');
    } finally {
      setLoading(false);
    }
  }, [hasPerm, selectedMemberId]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const loadMemberDetail = useCallback(async (memberId) => {
    if (!memberId) return;
    try {
      setLoadingMember(true);
      const res = await staffApi.getTeamMemberPermissions(memberId);
      const detail = res?.data;
      setMemberDetail(detail);
      const eff = detail?.effective_permissions || [];
      setCheckedPerms(eff);
      setInitialPerms(eff);
      setReason('');
      setExpiresAt('');
      setSelectedPresetId('');
    } catch (err) {
      window.alert(err?.message || 'Không thể tải quyền của nhân viên');
    } finally {
      setLoadingMember(false);
    }
  }, []);

  useEffect(() => {
    if (selectedMemberId) {
      loadMemberDetail(selectedMemberId);
    }
  }, [selectedMemberId, loadMemberDetail]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await staffApi.getTeamHistory({ limit: 50 });
      setHistoryItems(res?.data?.items || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (activeView === 'history') {
      loadHistory();
    }
  }, [activeView, loadHistory]);

  // Tính lý do disable cho từng mã quyền của nhân viên đang chọn
  const disabledReasons = useMemo(() => {
    const map = {};
    if (!memberDetail) return map;
    if (memberDetail.user?.position !== 'MEMBER') {
      (catalog?.permissions || []).forEach((p) => {
        map[p] = 'Không thể sửa quyền của Trưởng phòng';
      });
      return map;
    }
    (memberDetail.overrides || []).forEach((o) => {
      if (o.locked_by_admin) {
        map[o.permission] = `Admin đã khóa (${o.effect})`;
      }
    });
    return map;
  }, [memberDetail, catalog]);

  const handleSavePermissions = async () => {
    if (!memberDetail) return;
    if (reason.trim().length < 10) {
      window.alert('Vui lòng nhập lý do cấp/thu hồi quyền tối thiểu 10 ký tự.');
      return;
    }

    const grant = checkedPerms.filter((p) => !initialPerms.includes(p));
    const revoke = initialPerms.filter((p) => !checkedPerms.includes(p));

    if (grant.length === 0 && revoke.length === 0) {
      window.alert('Chưa có thay đổi quyền nào để lưu.');
      return;
    }

    setSaving(true);
    try {
      await staffApi.updateMemberPermissions(memberDetail.user._id, {
        grant,
        revoke,
        reason: reason.trim(),
        expires_at: expiresAt ? new Date(`${expiresAt}T23:59:59Z`).toISOString() : null,
        version: memberDetail.user.version,
      });
      window.alert('Cập nhật quyền cho nhân viên thành công!');
      await Promise.all([loadTeam(), loadMemberDetail(memberDetail.user._id)]);
    } catch (err) {
      const extra = err?.missing ? ` (Thiếu quyền phụ thuộc: ${err.missing.join(', ')})` : '';
      window.alert(`${err?.message || 'Lỗi khi cập nhật quyền'}${extra}`);
    } finally {
      setSaving(false);
    }
  };

  const handleApplyPreset = async () => {
    if (!memberDetail || !selectedPresetId) return;
    if (reason.trim().length < 10) {
      window.alert('Vui lòng nhập lý do áp dụng gói quyền tối thiểu 10 ký tự.');
      return;
    }
    setSaving(true);
    try {
      await staffApi.applyPresetToMember(memberDetail.user._id, {
        preset_id: selectedPresetId,
        reason: reason.trim(),
        expires_at: expiresAt ? new Date(`${expiresAt}T23:59:59Z`).toISOString() : null,
        version: memberDetail.user.version,
      });
      window.alert('Áp dụng gói quyền gợi ý thành công!');
      await Promise.all([loadTeam(), loadMemberDetail(memberDetail.user._id)]);
    } catch (err) {
      const vList = Array.isArray(err?.violations)
        ? '\n' + err.violations.map((v) => `- ${v.permission}: ${v.message}`).join('\n')
        : '';
      window.alert(`${err?.message || 'Không thể áp dụng gói quyền'}${vList}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !teamData) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Đang tải dữ liệu nhóm của bạn...</div>;
  }

  if (error) {
    return <div style={{ padding: '24px', color: '#dc2626', background: '#fef2f2', borderRadius: '10px' }}>{error}</div>;
  }

  const dept = teamData?.department;
  const members = teamData?.members || [];
  const presets = dept?.presets || [];

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UserCog size={24} color="var(--primary-color)" />
            Nhóm của tôi — Phòng {dept?.name}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
            Cấp và thu hồi quyền trong phạm vi trần phòng ban ({grantable.length} quyền có thể ủy quyền)
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setActiveView(activeView === 'members' ? 'history' : 'members')}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <History size={16} />
            {activeView === 'members' ? 'Lịch sử phòng' : 'Quay lại phân quyền'}
          </button>
          <button type="button" onClick={loadTeam} className="btn btn-secondary">
            <RefreshCw size={16} />
          </button>
          <Can perform={PERMISSIONS.STAFF_CREATE}>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <UserPlus size={16} /> Tạo nhân viên
            </button>
          </Can>
        </div>
      </div>

      {activeView === 'history' ? (
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
          <h4 style={{ margin: '0 0 14px', fontSize: '15px' }}>Lịch sử phân quyền & tạo nhân viên trong phòng ({historyItems.length})</h4>
          {historyItems.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '13px' }}>Chưa có lịch sử nào.</p>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {historyItems.map((item) => (
                <div key={item._id} style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '10px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{item.action}</strong>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>
                      {new Date(item.created_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <div style={{ color: '#334155', marginTop: '2px' }}>
                    {item.actor_user_id?.full_name || 'Hệ thống'} → <strong>{item.target_user_id?.full_name || '-'}</strong>
                  </div>
                  {item.reason && <div style={{ color: '#64748b', fontSize: '12px' }}>Lý do: {item.reason}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Bố cục 2 cột theo mục 9.2 Đặc tả v2.0 */
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '18px', alignItems: 'start' }}>
          {/* Cột trái: Danh sách nhân viên cùng phòng */}
          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '12px 14px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: 700, fontSize: '13px' }}>
              Nhân viên trong phòng ({members.length})
            </div>
            <div>
              {members.map((m) => {
                const isSelected = selectedMemberId === m._id;
                const isMe = user?._id === m._id;
                return (
                  <button
                    key={m._id}
                    type="button"
                    onClick={() => setSelectedMemberId(m._id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderBottom: '1px solid #f1f5f9',
                      background: isSelected ? '#eff6ff' : '#fff',
                      borderLeft: isSelected ? '3px solid #2563eb' : '3px solid transparent',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: '13px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>{m.full_name}</span>
                      {m.position === 'HEAD' && <Crown size={13} color="#d97706" />}
                      {isMe && <span style={{ fontSize: '10px', color: '#2563eb' }}>(Bạn)</span>}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{m.email}</div>
                    <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{m.position === 'HEAD' ? 'Trưởng phòng' : 'Nhân viên'}</span>
                      <span style={{ fontWeight: 600, color: m.effective_permissions_count > 0 ? '#16a34a' : '#d97706' }}>
                        {m.effective_permissions_count} quyền
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cột phải: Bảng quyền & Gói quyền */}
          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
            {loadingMember ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Đang tải quyền nhân viên...</div>
            ) : !memberDetail ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Chọn một nhân viên ở cột trái để xem và cấp quyền.</div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '16px' }}>
                      {memberDetail.user.full_name} — {memberDetail.user.position === 'HEAD' ? 'Trưởng phòng (HEAD)' : 'Nhân viên (MEMBER)'}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                      {memberDetail.user.email} • Đang có {memberDetail.effective_permissions?.length || 0} quyền hiệu lực
                    </div>
                  </div>

                  {/* Áp dụng Gói quyền gợi ý */}
                  {memberDetail.user.position === 'MEMBER' && presets.length > 0 && hasPerm(PERMISSIONS.STAFF_GRANT) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Package size={16} color="#2563eb" />
                      <select
                        value={selectedPresetId}
                        onChange={(e) => setSelectedPresetId(e.target.value)}
                        style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                      >
                        <option value="">-- Chọn gói quyền gợi ý --</option>
                        {presets.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.name} ({p.permissions?.length || 0} quyền)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={saving || !selectedPresetId}
                        onClick={handleApplyPreset}
                        style={{ padding: '7px 14px', borderRadius: '8px', background: '#0ea5e9', color: '#fff', fontWeight: 600, fontSize: '13px' }}
                      >
                        Áp dụng
                      </button>
                    </div>
                  )}
                </div>

                <PermissionMatrix
                  catalog={catalog}
                  selected={checkedPerms}
                  onChange={setCheckedPerms}
                  mode="delegate"
                  allowedScope={grantable}
                  disabledReasons={disabledReasons}
                  hideAdminOnly
                />

                {memberDetail.user.position === 'MEMBER' && hasPerm(PERMISSIONS.STAFF_GRANT) && (
                  <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid #e2e8f0', display: 'grid', gap: '10px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: '10px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                          Lý do cấp / thu hồi quyền (bắt buộc tối thiểu 10 ký tự) *
                        </label>
                        <input
                          type="text"
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Ví dụ: Phân công biên tập bài viết và lịch khởi hành quý 4"
                          style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                          Hạn hiệu lực (tùy chọn)
                        </label>
                        <input
                          type="date"
                          value={expiresAt}
                          onChange={(e) => setExpiresAt(e.target.value)}
                          style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setCheckedPerms(initialPerms)}
                        style={{ padding: '9px 16px', borderRadius: '8px', background: '#f1f5f9', fontWeight: 600, fontSize: '13px' }}
                      >
                        Hủy thay đổi
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSavePermissions}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 20px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 600, fontSize: '13px' }}
                      >
                        <Save size={15} />
                        {saving ? 'Đang lưu...' : 'Lưu phân quyền'}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {showCreateModal && (
        <CreateStaffModal
          mode="head"
          lockedDepartment={dept}
          onClose={() => setShowCreateModal(false)}
          onSuccess={loadTeam}
        />
      )}
    </div>
  );
}
