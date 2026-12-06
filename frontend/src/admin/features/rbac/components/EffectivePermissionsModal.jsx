import { useState, useEffect, useMemo } from 'react';
import { X, ShieldCheck, Lock, AlertTriangle, Save } from 'lucide-react';
import rbacApi from '../api/rbac.api';
import { PERMISSION_LEVELS } from '../../../shared/constants/permission-keys';

/**
 * Modal Quyền hiệu lực & Permission Overrides dành cho Admin (FR-AD-05, FR-UI-09)
 * Đọc đúng group.module / group.name, hiển thị quyền nền, trần phòng, vượt trần, lý do, hạn và cờ khóa.
 */
export default function EffectivePermissionsModal({ staff, catalog, onClose, onSaved }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Map override đang chỉnh sửa: { [code]: { effect: 'ALLOW'|'DENY', locked_by_admin: bool, expires_at: string } }
  const [overrideMap, setOverrideMap] = useState({});
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await rbacApi.getStaffPermissions(staff._id);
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
        setError(err?.message || 'Không thể tải quyền hiệu lực');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [staff._id]);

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
      window.alert('Cập nhật quyền riêng (overrides) thành công!');
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      const extra = err?.missing ? ` (Thiếu: ${err.missing.join(', ')})` : '';
      setError(`${err?.message || 'Lỗi khi lưu quyền'}${extra}`);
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

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div style={{ width: '100%', maxWidth: '900px', maxHeight: '90vh', background: '#fff', borderRadius: '14px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={22} color="#2563eb" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '16px' }}>Quyền hiệu lực & Ngoại lệ — {staff.full_name}</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {staff.email} • {data?.department ? `Phòng ${data.department.name} (${data.position || 'MEMBER'})` : data?.is_admin ? 'Quản trị viên (Toàn quyền)' : 'Chưa thuộc phòng ban'}
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ color: '#64748b' }}><X size={20} /></button>
        </div>

        <div style={{ padding: '18px 20px', overflowY: 'auto', flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>Đang tải dữ liệu phân quyền...</div>
          ) : data?.is_admin ? (
            <div style={{ background: '#eff6ff', padding: '18px', borderRadius: '10px', color: '#1e40af' }}>
              Tài khoản Quản trị viên (Admin) luôn sở hữu toàn bộ <strong>{data.effective_permissions.length}</strong> quyền hệ thống và không áp dụng ngoại lệ.
            </div>
          ) : !data?.department ? (
            <div style={{ background: '#fef3c7', padding: '18px', borderRadius: '10px', color: '#92400e' }}>
              Nhân viên chưa được gán vào phòng ban nào nên chưa thể cấu hình quyền (BR-02). Hãy gán phòng ban trước.
            </div>
          ) : (
            <>
              {/* Tóm tắt */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '14px' }}>
                <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Trần phòng ban</div>
                  <div style={{ fontSize: '18px', fontWeight: 700 }}>{data.ceiling_permissions.length}</div>
                </div>
                <div style={{ background: '#f0fdf4', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                  <div style={{ fontSize: '11px', color: '#15803d' }}>Quyền nền (TP)</div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#166534' }}>{data.base_permissions.length}</div>
                </div>
                <div style={{ background: '#eff6ff', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                  <div style={{ fontSize: '11px', color: '#1d4ed8' }}>Hiệu lực hiện tại</div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#1e40af' }}>{data.effective_permissions.length}</div>
                </div>
                <div style={{ background: '#fef2f2', padding: '10px 12px', borderRadius: '8px', border: '1px solid #fecaca' }}>
                  <div style={{ fontSize: '11px', color: '#b91c1c' }}>Vượt trần (vô hiệu)</div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#991b1b' }}>{data.out_of_ceiling_permissions.length}</div>
                </div>
              </div>

              {data.out_of_ceiling_permissions.length > 0 && (
                <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={16} />
                  <span>Các mã vượt trần (đang bị vô hiệu do trần phòng thu hẹp): {data.out_of_ceiling_permissions.join(', ')}</span>
                </div>
              )}

              {error && (
                <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', marginBottom: '12px' }}>
                  {error}
                </div>
              )}

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã quyền..."
                style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', marginBottom: '12px' }}
              />

              <div style={{ display: 'grid', gap: '12px' }}>
                {filteredGroups.map((group) => (
                  <div key={group.module} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                    <div style={{ background: '#f8fafc', padding: '8px 14px', fontWeight: 700, fontSize: '13px', borderBottom: '1px solid #e2e8f0' }}>
                      {group.name}
                    </div>
                    <div style={{ padding: '8px 14px', display: 'grid', gap: '6px' }}>
                      {group.permissions.map((perm) => {
                        const inCeiling = ceilingSet.has(perm.code);
                        const inBase = baseSet.has(perm.code);
                        const isEff = effectiveSet.has(perm.code);
                        const ov = overrideMap[perm.code];

                        return (
                          <div
                            key={perm.code}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '10px',
                              padding: '6px 8px',
                              borderRadius: '6px',
                              background: !inCeiling ? '#f8fafc' : ov?.effect === 'DENY' ? '#fef2f2' : ov?.effect === 'ALLOW' ? '#eff6ff' : '#fff',
                              opacity: !inCeiling ? 0.65 : 1,
                              fontSize: '13px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <div style={{ flex: 1, minWidth: '220px' }}>
                              <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span>{perm.label || perm.name}</span>
                                {inBase && <span style={{ background: '#dcfce7', color: '#166534', fontSize: '10px', padding: '1px 6px', borderRadius: '999px' }}>Quyền nền</span>}
                                {isEff && <span style={{ background: '#dbeafe', color: '#1e40af', fontSize: '10px', padding: '1px 6px', borderRadius: '999px' }}>Hiệu lực</span>}
                                {!inCeiling && <span style={{ background: '#fee2e2', color: '#991b1b', fontSize: '10px', padding: '1px 6px', borderRadius: '999px' }}>Ngoài trần</span>}
                              </div>
                              <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>
                                {perm.code}
                                {ov?.granted_by?.full_name ? ` • Cấp bởi: ${ov.granted_by.full_name}` : ''}
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <select
                                disabled={!inCeiling}
                                value={ov?.effect || ''}
                                onChange={(e) => setItemEffect(perm.code, e.target.value)}
                                style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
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
                                    style={{ padding: '3px 6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '11px' }}
                                  />
                                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: '#b91c1c', cursor: 'pointer' }} title="Khóa không cho Trưởng phòng gỡ">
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
            </>
          )}
        </div>

        {!loading && data && !data.is_admin && data.department && (
          <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Lý do thay đổi quyền (bắt buộc tối thiểu 10 ký tự)..."
              style={{ flex: 1, minWidth: '240px', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
            />
            <button type="button" onClick={onClose} style={{ padding: '9px 14px', borderRadius: '8px', background: '#e2e8f0', fontWeight: 600, fontSize: '13px' }}>
              Hủy
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 18px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 600, fontSize: '13px' }}
            >
              <Save size={15} />
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
