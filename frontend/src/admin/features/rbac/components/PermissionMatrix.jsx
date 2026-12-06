import { useState, useMemo } from 'react';
import { Search, Lock } from 'lucide-react';
import { PERMISSION_LEVELS } from '../../../shared/constants/permission-keys';

/**
 * Ma trận quyền dùng chung cho:
 * - Cấu hình trần phòng ban (mode = 'ceiling')
 * - Cấu hình quyền nền Trưởng phòng (mode = 'head_base')
 * - Ủy quyền Trưởng phòng -> Nhân viên (mode = 'delegate')
 */
export default function PermissionMatrix({
  catalog,
  selected = [],
  onChange,
  mode = 'ceiling',
  allowedScope = null, // tập giới hạn (vd: ceiling khi chọn head_base, hoặc grantable khi delegate)
  lockedCodes = [], // mã bị khóa luôn chọn (vd: staff.view, staff.grant ở ceiling)
  disabledReasons = {}, // { [code]: 'lý do không chọn được' }
  hideAdminOnly = false,
}) {
  const [search, setSearch] = useState('');

  const groups = useMemo(() => {
    const rawGroups = catalog?.groups || [];
    const q = search.trim().toLowerCase();

    return rawGroups
      .map((group) => {
        const perms = (group.permissions || []).filter((p) => {
          if (hideAdminOnly && p.level === PERMISSION_LEVELS.ADMIN_ONLY) return false;
          if (!q) return true;
          return (
            p.code.toLowerCase().includes(q) ||
            (p.label || p.name || '').toLowerCase().includes(q) ||
            (group.name || '').toLowerCase().includes(q)
          );
        });
        return { ...group, permissions: perms };
      })
      .filter((g) => g.permissions.length > 0);
  }, [catalog, search, hideAdminOnly]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const lockedSet = useMemo(() => new Set(lockedCodes), [lockedCodes]);
  const scopeSet = useMemo(() => (Array.isArray(allowedScope) ? new Set(allowedScope) : null), [allowedScope]);

  const getDisableInfo = (perm) => {
    if (disabledReasons[perm.code]) {
      return { disabled: true, reason: disabledReasons[perm.code] };
    }
    if (lockedSet.has(perm.code)) {
      return { disabled: true, reason: 'Bắt buộc trong trần phòng' };
    }
    if (mode === 'ceiling' && perm.level === PERMISSION_LEVELS.ADMIN_ONLY) {
      return { disabled: true, reason: 'Chỉ Admin' };
    }
    if (scopeSet && !scopeSet.has(perm.code)) {
      if (mode === 'head_base') return { disabled: true, reason: 'Ngoài trần phòng' };
      if (perm.level === PERMISSION_LEVELS.ADMIN_ONLY || perm.level === PERMISSION_LEVELS.HEAD_ONLY) {
        return { disabled: true, reason: 'Quyền nhạy cảm / ngoài phạm vi ủy quyền' };
      }
      return { disabled: true, reason: 'Ngoài phạm vi hoặc bạn chưa có' };
    }
    return { disabled: false, reason: '' };
  };

  const toggleOne = (perm) => {
    const { disabled } = getDisableInfo(perm);
    if (disabled) return;
    const next = new Set(selected);
    if (next.has(perm.code)) {
      next.delete(perm.code);
    } else {
      next.add(perm.code);
      // Tự động bật quyền phụ thuộc nếu quyền phụ thuộc cũng nằm trong phạm vi chọn được
      (perm.requires || []).forEach((reqCode) => {
        if (!scopeSet || scopeSet.has(reqCode)) {
          next.add(reqCode);
        }
      });
    }
    onChange(Array.from(next));
  };

  const toggleGroup = (group) => {
    const selectable = group.permissions.filter((p) => !getDisableInfo(p).disabled).map((p) => p.code);
    if (selectable.length === 0) return;
    const allChecked = selectable.every((c) => selectedSet.has(c));
    const next = new Set(selected);
    if (allChecked) {
      selectable.forEach((c) => next.delete(c));
    } else {
      selectable.forEach((c) => next.add(c));
    }
    onChange(Array.from(next));
  };

  return (
    <div>
      <div style={{ position: 'relative', marginBottom: '14px' }}>
        <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm mã quyền hoặc tên chức năng (ví dụ: tour.update, hoàn tiền)..."
          style={{ width: '100%', padding: '9px 12px 9px 36px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
        />
      </div>

      <div style={{ display: 'grid', gap: '12px' }}>
        {groups.map((group) => {
          const selectable = group.permissions.filter((p) => !getDisableInfo(p).disabled);
          const allSelected = selectable.length > 0 && selectable.every((p) => selectedSet.has(p.code));

          return (
            <div key={group.module} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#fff' }}>
              <div style={{ background: '#f8fafc', padding: '10px 14px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '13px', color: '#0f172a' }}>{group.name}</strong>
                {selectable.length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group)}
                    style={{ fontSize: '12px', color: '#2563eb', fontWeight: 600 }}
                  >
                    {allSelected ? 'Bỏ chọn nhóm' : 'Chọn cả nhóm'}
                  </button>
                )}
              </div>

              <div style={{ padding: '10px 14px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '8px' }}>
                {group.permissions.map((perm) => {
                  const checked = selectedSet.has(perm.code) || lockedSet.has(perm.code);
                  const { disabled, reason } = getDisableInfo(perm);

                  return (
                    <label
                      key={perm.code}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: `1px solid ${checked ? '#bfdbfe' : '#e2e8f0'}`,
                        background: disabled ? '#f8fafc' : checked ? '#eff6ff' : '#fff',
                        opacity: disabled ? 0.65 : 1,
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        fontSize: '13px',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggleOne(perm)}
                        style={{ marginTop: '3px' }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span>{perm.label || perm.name}</span>
                          {perm.optIn && (
                            <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '10px', padding: '1px 6px', borderRadius: '999px', fontWeight: 700 }}>
                              Opt-in TP
                            </span>
                          )}
                          {perm.level === PERMISSION_LEVELS.ADMIN_ONLY && (
                            <span style={{ background: '#fee2e2', color: '#991b1b', fontSize: '10px', padding: '1px 6px', borderRadius: '999px', fontWeight: 700 }}>
                              Admin
                            </span>
                          )}
                          {disabled && <Lock size={12} color="#64748b" />}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>{perm.code}</div>
                        {reason && (
                          <div style={{ fontSize: '11px', color: '#b45309', marginTop: '2px' }}>({reason})</div>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
