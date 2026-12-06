import { useState, useEffect, useMemo } from 'react';
import { ShieldCheck, Lock, AlertTriangle, Save } from 'lucide-react';
import rbacApi from '../api/rbac.api';
import { PERMISSION_LEVELS } from '../../../shared/constants/permission-keys';
import {
  AdminModal,
  StatCard,
  StatusBadge,
  LoadingState,
  GlobalAlert,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

/**
 * Modal Quyền hiệu lực & Permission Overrides dành cho Admin (FR-AD-05, FR-UI-09)
 * Đọc đúng group.module / group.name, hiển thị quyền nền, trần phòng, vượt trần, lý do, hạn và cờ khóa.
 */
export default function EffectivePermissionsModal({
  show = true,
  staff,
  catalog,
  onClose,
  onSaved,
}) {
  const { showSuccess } = useAdminFeedback();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Map override đang chỉnh sửa: { [code]: { effect: 'ALLOW'|'DENY', locked_by_admin: bool, expires_at: string } }
  const [overrideMap, setOverrideMap] = useState({});
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const staffId = staff?._id;

  useEffect(() => {
    if (!show || !staffId) return;
    let active = true;
    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await rbacApi.getStaffPermissions(staffId);
        if (!active) return;
        const d = res?.data;
        setData(d);
        const map = {};
        (d?.overrides || []).forEach((o) => {
          map[o.permission] = {
            effect: o.effect,
            locked_by_admin: Boolean(o.locked_by_admin),
            expires_at: o.expires_at ? new Date(o.expires_at).toISOString().slice(0, 10) : '',
            granted_by: o.granted_by,
            reason: o.reason,
            out_of_ceiling: o.out_of_ceiling,
            is_expired: o.is_expired,
          };
        });
        setOverrideMap(map);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải quyền hiệu lực').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [show, staffId]);

  const ceilingSet = useMemo(() => new Set(data?.ceiling_permissions || []), [data]);
  const baseSet = useMemo(() => new Set(data?.base_permissions || []), [data]);
  const effectiveSet = useMemo(() => new Set(data?.effective_permissions || []), [data]);

  const setItemEffect = (code, effect) => {
    setOverrideMap((prev) => {
      const next = { ...prev };
      if (!effect) {
        delete next[code];
      } else {
        next[code] = {
          ...(next[code] || {}),
          effect,
          locked_by_admin: next[code]?.locked_by_admin || false,
          expires_at: next[code]?.expires_at || '',
        };
      }
      return next;
    });
  };

  const toggleLock = (code) => {
    setOverrideMap((prev) => {
      if (!prev[code]) return prev;
      return {
        ...prev,
        [code]: { ...prev[code], locked_by_admin: !prev[code].locked_by_admin },
      };
    });
  };

  const setExpiry = (code, dateStr) => {
    setOverrideMap((prev) => {
      if (!prev[code]) return prev;
      return {
        ...prev,
        [code]: { ...prev[code], expires_at: dateStr },
      };
    });
  };

  const handleSave = async () => {
    setError('');
    if (reason.trim().length < 10) {
      setError('Vui lòng nhập lý do cập nhật quyền tối thiểu 10 ký tự.');
      return;
    }

    const overrides = Object.entries(overrideMap).map(([permission, cfg]) => ({
      permission,
      effect: cfg.effect,
      locked_by_admin: Boolean(cfg.locked_by_admin),
      expires_at: cfg.expires_at ? new Date(`${cfg.expires_at}T23:59:59Z`).toISOString() : null,
    }));

    setSaving(true);
    try {
      await rbacApi.setAdminOverrides(staff._id, {
        overrides,
        reason: reason.trim(),
        version: data?.user?.version,
      });
      showSuccess('Cập nhật quyền riêng (overrides) thành công!');
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      const extra = err?.missing ? ` (Thiếu: ${err.missing.join(', ')})` : '';
      setError(`${parseAdminError(err, 'Lỗi khi lưu quyền').message}${extra}`);
    } finally {
      setSaving(false);
    }
  };

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (catalog?.groups || [])
      .map((g) => ({
        ...g,
        permissions: (g.permissions || []).filter((p) => {
          if (p.level === PERMISSION_LEVELS.ADMIN_ONLY) return false;
          if (!q) return true;
          return (
            p.code.toLowerCase().includes(q) ||
            (p.label || p.name || '').toLowerCase().includes(q) ||
            (g.name || '').toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.permissions.length > 0);
  }, [catalog, search]);

  if (!staff) return null;

  const canEditOverrides = !loading && data && !data.is_admin && data.department;

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      size="xl"
      loading={saving}
      title={
        <span className="admin-row-gap-sm">
          <ShieldCheck size={20} className="admin-text-primary" />
          <span>Quyền hiệu lực &amp; Ngoại lệ — {staff.full_name}</span>
        </span>
      }
      subtitle={`${staff.email} • ${
        data?.department
          ? `Phòng ${data.department.name} (${data.position || 'MEMBER'})`
          : data?.is_admin
            ? 'Quản trị viên (Toàn quyền)'
            : 'Chưa thuộc phòng ban'
      }`}
      footer={
        canEditOverrides ? (
          <div
            className="admin-row-gap-sm"
            style={{ width: '100%', flexWrap: 'wrap', justifyContent: 'space-between' }}
          >
            <input
              type="text"
              className="form-control"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError('');
              }}
              placeholder="Lý do thay đổi quyền (bắt buộc tối thiểu 10 ký tự)..."
              style={{ flex: 1, minWidth: '240px' }}
            />
            <div className="admin-row-gap-sm">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={saving}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={handleSave}
              >
                <Save size={15} />
                <span>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
        )
      }
    >
      {loading ? (
        <LoadingState compact message="Đang tải dữ liệu phân quyền..." />
      ) : data?.is_admin ? (
        <div className="admin-info-box" style={{ padding: '16px' }}>
          Tài khoản Quản trị viên (Admin) luôn sở hữu toàn bộ{' '}
          <strong>{data.effective_permissions.length}</strong> quyền hệ thống và không áp dụng ngoại
          lệ.
        </div>
      ) : !data?.department ? (
        <div className="admin-warning-box" style={{ padding: '16px' }}>
          Nhân viên chưa được gán vào phòng ban nào nên chưa thể cấu hình quyền (BR-02). Hãy gán
          phòng ban trước.
        </div>
      ) : (
        <div className="admin-stack-sm">
          <div className="admin-grid-4">
            <StatCard
              label="Trần phòng ban"
              value={data.ceiling_permissions.length}
              tone="neutral"
            />
            <StatCard label="Quyền nền (TP)" value={data.base_permissions.length} tone="success" />
            <StatCard
              label="Hiệu lực hiện tại"
              value={data.effective_permissions.length}
              tone="primary"
            />
            <StatCard
              label="Vượt trần (vô hiệu)"
              value={data.out_of_ceiling_permissions.length}
              tone="danger"
            />
          </div>

          {data.out_of_ceiling_permissions.length > 0 && (
            <div className="admin-warning-box">
              <AlertTriangle size={16} />
              <span>
                Các mã vượt trần (đang bị vô hiệu do trần phòng thu hẹp):{' '}
                {data.out_of_ceiling_permissions.join(', ')}
              </span>
            </div>
          )}

          {error && (
            <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />
          )}

          <input
            type="text"
            className="form-control"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã quyền..."
          />

          <div className="admin-stack-sm">
            {filteredGroups.map((group) => (
              <div key={group.module} className="admin-perm-group">
                <div className="admin-perm-group-header">{group.name}</div>
                <div style={{ padding: '8px 14px' }} className="admin-stack-sm">
                  {group.permissions.map((perm) => {
                    const inCeiling = ceilingSet.has(perm.code);
                    const inBase = baseSet.has(perm.code);
                    const isEff = effectiveSet.has(perm.code);
                    const ov = overrideMap[perm.code];

                    const rowClass = !inCeiling
                      ? 'is-out'
                      : ov?.effect === 'DENY'
                        ? 'is-deny'
                        : ov?.effect === 'ALLOW'
                          ? 'is-allow'
                          : '';

                    return (
                      <div key={perm.code} className={`admin-override-row ${rowClass}`.trim()}>
                        <div style={{ flex: 1, minWidth: '220px' }}>
                          <div
                            className="admin-row-gap-sm"
                            style={{ flexWrap: 'wrap', gap: '6px', fontWeight: 500 }}
                          >
                            <span>{perm.label || perm.name}</span>
                            {inBase && <StatusBadge tone="success" label="Quyền nền" />}
                            {isEff && <StatusBadge tone="primary" label="Hiệu lực" />}
                            {!inCeiling && <StatusBadge tone="danger" label="Ngoài trần" />}
                          </div>
                          <div className="admin-cell-sub admin-mono">
                            {perm.code}
                            {ov?.granted_by?.full_name
                              ? ` • Cấp bởi: ${ov.granted_by.full_name}`
                              : ''}
                          </div>
                        </div>

                        <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap', gap: '6px' }}>
                          <select
                            disabled={!inCeiling}
                            value={ov?.effect || ''}
                            onChange={(e) => setItemEffect(perm.code, e.target.value)}
                            className="form-control"
                            style={{ width: 'auto', padding: '4px 8px', fontSize: '0.78rem' }}
                          >
                            <option value="">Mặc định</option>
                            <option value="ALLOW">ALLOW (Cấp)</option>
                            <option value="DENY">DENY (Chặn)</option>
                          </select>

                          {ov && (
                            <>
                              <input
                                type="date"
                                value={ov.expires_at || ''}
                                onChange={(e) => setExpiry(perm.code, e.target.value)}
                                title="Hạn hiệu lực (tùy chọn)"
                                className="form-control"
                                style={{ width: 'auto', padding: '3px 6px', fontSize: '0.75rem' }}
                              />
                              <label
                                className="admin-row-gap-sm admin-text-danger"
                                style={{ gap: '3px', fontSize: '0.75rem', cursor: 'pointer' }}
                                title="Khóa không cho Trưởng phòng gỡ"
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(ov.locked_by_admin)}
                                  onChange={() => toggleLock(perm.code)}
                                />
                                <Lock size={12} /> Khóa
                              </label>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminModal>
  );
}
