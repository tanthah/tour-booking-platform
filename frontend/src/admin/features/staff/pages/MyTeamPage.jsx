import { useState, useEffect, useMemo } from 'react';
import { UserCog, UserPlus, Save, Package, History, Crown, RefreshCw, Users, ShieldCheck, ShieldAlert, Key } from 'lucide-react';
import staffApi from '../api/staff.api';
import rbacApi from '../../rbac/api/rbac.api';
import PermissionMatrix from '../../rbac/components/PermissionMatrix';
import CreateStaffModal from '../components/CreateStaffModal';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { usePermission } from '../../../shared/hooks/usePermission';
import {
  AdminPageHeader,
  AdminSummaryCards,
  LoadingState,
  ErrorState,
  EmptyState,
  GlobalAlert,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

export default function MyTeamPage() {
  const { user, hasPerm } = usePermission();
  const { showSuccess, showError, showWarning } = useAdminFeedback();

  const [teamData, setTeamData] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [grantable, setGrantable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [teamReloadKey, setTeamReloadKey] = useState(0);

  // Selected member & detail
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [memberDetail, setMemberDetail] = useState(null);
  const [loadingMember, setLoadingMember] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [memberReloadKey, setMemberReloadKey] = useState(0);

  // Editing permissions state
  const [checkedPerms, setCheckedPerms] = useState([]);
  const [initialPerms, setInitialPerms] = useState([]);
  const [reason, setReason] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);

  // Views & Modals
  const [activeView, setActiveView] = useState('members'); // 'members' | 'history'
  const [historyItems, setHistoryItems] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const canGrant = hasPerm(PERMISSIONS.STAFF_GRANT);

  useEffect(() => {
    let active = true;
    async function loadTeam() {
      try {
        setLoading(true);
        setError('');
        const [teamRes, catRes, grantRes] = await Promise.all([
          staffApi.getMyTeam(),
          rbacApi.getPermissionCatalog(),
          canGrant
            ? staffApi
                .getGrantablePermissions()
                .catch(() => ({ data: { grantable_permissions: [] } }))
            : Promise.resolve({ data: { grantable_permissions: [] } }),
        ]);
        if (!active) return;
        const td = teamRes?.data;
        setTeamData(td);
        setCatalog(catRes?.data || null);
        setGrantable(grantRes?.data?.grantable_permissions || []);

        const members = td?.members || [];
        setSelectedMemberId((prev) => {
          if (prev) return prev;
          if (members.length === 0) return null;
          const firstMember = members.find((m) => m.position === 'MEMBER') || members[0];
          return firstMember._id;
        });
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải thông tin phòng ban').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadTeam();
    return () => {
      active = false;
    };
  }, [canGrant, teamReloadKey]);

  useEffect(() => {
    if (!selectedMemberId) return;
    let active = true;
    async function loadMemberDetail() {
      try {
        setLoadingMember(true);
        setMemberError('');
        setActionError('');
        const res = await staffApi.getTeamMemberPermissions(selectedMemberId);
        if (!active) return;
        const detail = res?.data;
        setMemberDetail(detail);
        const eff = detail?.effective_permissions || [];
        setCheckedPerms(eff);
        setInitialPerms(eff);
        setReason('');
        setExpiresAt('');
        setSelectedPresetId('');
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        const msg = parseAdminError(err, 'Không thể tải quyền của nhân viên').message;
        setMemberError(msg);
      } finally {
        if (active) setLoadingMember(false);
      }
    }
    loadMemberDetail();
    return () => {
      active = false;
    };
  }, [selectedMemberId, memberReloadKey]);

  useEffect(() => {
    if (activeView !== 'history') return;
    let active = true;
    async function loadHistory() {
      try {
        const res = await staffApi.getTeamHistory({ limit: 50 });
        if (!active) return;
        setHistoryItems(res?.data?.items || []);
      } catch {
        // ignore history error
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, [activeView, teamReloadKey]);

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
    setActionError('');

    if (reason.trim().length < 10) {
      setActionError('Vui lòng nhập lý do cấp/thu hồi quyền tối thiểu 10 ký tự.');
      return;
    }

    const grant = checkedPerms.filter((p) => !initialPerms.includes(p));
    const revoke = initialPerms.filter((p) => !checkedPerms.includes(p));

    if (grant.length === 0 && revoke.length === 0) {
      showWarning('Chưa có thay đổi quyền nào để lưu.');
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
      showSuccess('Cập nhật quyền cho nhân viên thành công!');
      setTeamReloadKey((k) => k + 1);
      setMemberReloadKey((k) => k + 1);
    } catch (err) {
      const extra = err?.missing ? ` (Thiếu quyền phụ thuộc: ${err.missing.join(', ')})` : '';
      const msg = `${parseAdminError(err, 'Lỗi khi cập nhật quyền').message}${extra}`;
      setActionError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleApplyPreset = async () => {
    if (!memberDetail || !selectedPresetId) return;
    setActionError('');

    if (reason.trim().length < 10) {
      setActionError('Vui lòng nhập lý do áp dụng gói quyền tối thiểu 10 ký tự.');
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
      showSuccess('Áp dụng gói quyền gợi ý thành công!');
      setTeamReloadKey((k) => k + 1);
      setMemberReloadKey((k) => k + 1);
    } catch (err) {
      const vList = Array.isArray(err?.violations)
        ? ` — ${err.violations.map((v) => `${v.permission}: ${v.message}`).join('; ')}`
        : '';
      const msg = `${parseAdminError(err, 'Không thể áp dụng gói quyền').message}${vList}`;
      setActionError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !teamData) {
    return <LoadingState message="Đang tải dữ liệu nhóm của bạn..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Không thể tải thông tin phòng ban"
        message={error}
        onRetry={() => setTeamReloadKey((k) => k + 1)}
      />
    );
  }

  const dept = teamData?.department;
  const members = teamData?.members || [];
  const presets = dept?.presets || [];
  const membersWithPerms = members.filter((m) => (m.effective_permissions_count || 0) > 0).length;
  const membersWithoutPerms = members.length - membersWithPerms;

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <UserCog size={24} className="admin-text-primary" />
            <span>Nhóm của tôi — Phòng {dept?.name}</span>
          </span>
        }
        subtitle={`Cấp và thu hồi quyền trong phạm vi trần phòng ban (${grantable.length} quyền có thể ủy quyền)`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setActiveView(activeView === 'members' ? 'history' : 'members')}
              className="btn btn-secondary"
            >
              <History size={16} />
              <span>{activeView === 'members' ? 'Lịch sử phòng' : 'Quay lại phân quyền'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTeamReloadKey((k) => k + 1);
                if (selectedMemberId) setMemberReloadKey((k) => k + 1);
              }}
              className="btn btn-secondary"
              aria-label="Làm mới dữ liệu nhóm"
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
            </button>
            <Can perform={PERMISSIONS.STAFF_CREATE}>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary"
              >
                <UserPlus size={16} />
                <span>Tạo nhân viên</span>
              </button>
            </Can>
          </>
        }
      />

      <AdminSummaryCards
        loading={loading && members.length === 0}
        items={[
          {
            key: 'members',
            label: 'Tổng thành viên phòng',
            value: members.length,
            icon: Users,
            tone: 'primary',
          },
          {
            key: 'with_perms',
            label: 'Đã được cấp quyền',
            value: membersWithPerms,
            icon: ShieldCheck,
            tone: 'success',
          },
          {
            key: 'without_perms',
            label: 'Chưa có quyền',
            value: membersWithoutPerms,
            icon: ShieldAlert,
            tone: 'warning',
          },
          {
            key: 'grantable',
            label: 'Quyền có thể ủy quyền',
            value: grantable.length,
            subtext: `${presets.length} gói quyền gợi ý`,
            icon: Key,
            tone: 'purple',
          },
        ]}
      />

      {activeView === 'history' ? (
        <div className="card">
          <h4 className="admin-card-title" style={{ marginBottom: '14px' }}>
            Lịch sử phân quyền &amp; tạo nhân viên trong phòng ({historyItems.length})
          </h4>
          {historyItems.length === 0 ? (
            <EmptyState compact title="Chưa có lịch sử nào." />
          ) : (
            <div className="admin-stack-sm">
              {historyItems.map((item) => (
                <div
                  key={item._id}
                  style={{
                    borderBottom: '1px solid var(--admin-border-subtle)',
                    paddingBottom: '10px',
                    fontSize: '0.85rem',
                  }}
                >
                  <div className="admin-kv-row" style={{ marginBottom: '2px' }}>
                    <strong>{item.action}</strong>
                    <span className="admin-cell-sub">
                      {new Date(item.created_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <div className="admin-cell-sub">
                    {item.actor_user_id?.full_name || 'Hệ thống'} →{' '}
                    <strong>{item.target_user_id?.full_name || '-'}</strong>
                  </div>
                  {item.reason && <div className="admin-cell-sub">Lý do: {item.reason}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="admin-grid-sidebar">
          {/* Cột trái: Danh sách nhân viên cùng phòng */}
          <div className="card admin-card-flush">
            <div className="admin-perm-group-header">Nhân viên trong phòng ({members.length})</div>
            <div>
              {members.map((m) => {
                const isSelected = selectedMemberId === m._id;
                const isMe = user?._id === m._id;
                return (
                  <button
                    key={m._id}
                    type="button"
                    onClick={() => setSelectedMemberId(m._id)}
                    className={`admin-team-member-btn ${isSelected ? 'is-selected' : ''}`}
                  >
                    <div className="admin-row-gap-sm" style={{ gap: '6px' }}>
                      <span className="admin-cell-strong" style={{ fontSize: '0.85rem' }}>
                        {m.full_name}
                      </span>
                      {m.position === 'HEAD' && (
                        <Crown size={13} className="admin-text-accent" />
                      )}
                      {isMe && (
                        <span className="admin-text-primary" style={{ fontSize: '0.7rem' }}>
                          (Bạn)
                        </span>
                      )}
                    </div>
                    <div className="admin-cell-sub" style={{ marginTop: '2px' }}>
                      {m.email}
                    </div>
                    <div
                      className="admin-kv-row admin-cell-sub"
                      style={{ marginTop: '4px', marginBottom: 0 }}
                    >
                      <span>{m.position === 'HEAD' ? 'Trưởng phòng' : 'Nhân viên'}</span>
                      <span
                        className={`admin-cell-strong ${
                          m.effective_permissions_count > 0
                            ? 'admin-text-success'
                            : 'admin-text-accent'
                        }`}
                      >
                        {m.effective_permissions_count} quyền
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cột phải: Bảng quyền & Gói quyền */}
          <div className="card">
            {loadingMember ? (
              <LoadingState compact message="Đang tải quyền nhân viên..." />
            ) : memberError ? (
              <ErrorState
                compact
                title="Không thể tải quyền nhân viên"
                message={memberError}
                onRetry={() => setMemberReloadKey((k) => k + 1)}
              />
            ) : !memberDetail ? (
              <EmptyState compact title="Chọn một nhân viên ở cột trái để xem và cấp quyền." />
            ) : (
              <>
                <div className="admin-card-header-row">
                  <div>
                    <div className="admin-cell-strong" style={{ fontSize: '1rem' }}>
                      {memberDetail.user.full_name} —{' '}
                      {memberDetail.user.position === 'HEAD'
                        ? 'Trưởng phòng (HEAD)'
                        : 'Nhân viên (MEMBER)'}
                    </div>
                    <div className="admin-cell-sub">
                      {memberDetail.user.email} • Đang có{' '}
                      {memberDetail.effective_permissions?.length || 0} quyền hiệu lực
                    </div>
                  </div>

                  {memberDetail.user.position === 'MEMBER' && presets.length > 0 && canGrant && (
                    <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
                      <Package size={16} className="admin-text-primary" />
                      <select
                        className="form-control"
                        style={{ width: 'auto', padding: '6px 10px' }}
                        value={selectedPresetId}
                        onChange={(e) => setSelectedPresetId(e.target.value)}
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
                        className="btn btn-outline-primary btn-sm"
                        disabled={saving || !selectedPresetId}
                        onClick={handleApplyPreset}
                      >
                        Áp dụng
                      </button>
                    </div>
                  )}
                </div>

                {actionError && (
                  <GlobalAlert
                    variant="error"
                    message={actionError}
                    onDismiss={() => setActionError('')}
                  />
                )}

                <PermissionMatrix
                  catalog={catalog}
                  selected={checkedPerms}
                  onChange={setCheckedPerms}
                  mode="delegate"
                  allowedScope={grantable}
                  disabledReasons={disabledReasons}
                  hideAdminOnly
                />

                {memberDetail.user.position === 'MEMBER' && canGrant && (
                  <div
                    className="admin-stack-sm"
                    style={{
                      marginTop: '18px',
                      paddingTop: '16px',
                      borderTop: '1px solid var(--admin-border)',
                    }}
                  >
                    <div className="admin-reason-expiry-grid">
                      <div>
                        <label className="form-label">
                          Lý do cấp / thu hồi quyền (bắt buộc tối thiểu 10 ký tự){' '}
                          <span className="admin-text-danger">*</span>
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          value={reason}
                          onChange={(e) => {
                            setReason(e.target.value);
                            if (actionError) setActionError('');
                          }}
                          placeholder="Ví dụ: Phân công biên tập bài viết và lịch khởi hành quý 4"
                        />
                      </div>
                      <div>
                        <label className="form-label">Hạn hiệu lực (tùy chọn)</label>
                        <input
                          type="date"
                          className="form-control"
                          value={expiresAt}
                          onChange={(e) => setExpiresAt(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setCheckedPerms(initialPerms)}
                        disabled={saving}
                      >
                        Hủy thay đổi
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={saving}
                        onClick={handleSavePermissions}
                      >
                        <Save size={15} />
                        <span>{saving ? 'Đang lưu...' : 'Lưu phân quyền'}</span>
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
          show
          mode="head"
          lockedDepartment={dept}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => setTeamReloadKey((k) => k + 1)}
        />
      )}
    </div>
  );
}
