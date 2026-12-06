import { useState, useMemo } from 'react';
import { Search, Lock } from 'lucide-react';
import { PERMISSION_LEVELS } from '../../../shared/constants/permission-keys';
import { StatusBadge } from '../../../shared/components';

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
  const scopeSet = useMemo(
    () => (Array.isArray(allowedScope) ? new Set(allowedScope) : null),
    [allowedScope],
  );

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
      if (
        perm.level === PERMISSION_LEVELS.ADMIN_ONLY ||
        perm.level === PERMISSION_LEVELS.HEAD_ONLY
      ) {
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
    const selectable = group.permissions
      .filter((p) => !getDisableInfo(p).disabled)
      .map((p) => p.code);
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
      <div className="admin-search-input-wrap" style={{ marginBottom: '14px' }}>
        <Search size={16} className="admin-search-input-icon" />
        <input
          type="text"
          className="form-control"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm mã quyền hoặc tên chức năng (ví dụ: tour.update, hoàn tiền)..."
        />
      </div>

      <div className="admin-stack-sm">
        {groups.map((group) => {
          const selectable = group.permissions.filter((p) => !getDisableInfo(p).disabled);
          const allSelected =
            selectable.length > 0 && selectable.every((p) => selectedSet.has(p.code));

          return (
            <div key={group.module} className="admin-perm-group">
              <div className="admin-perm-group-header">
                <span>{group.name}</span>
                {selectable.length > 0 && (
                  <button
                    type="button"
                    className="admin-link-btn"
                    style={{ fontSize: '0.78rem' }}
                    onClick={() => toggleGroup(group)}
                  >
                    {allSelected ? 'Bỏ chọn nhóm' : 'Chọn cả nhóm'}
                  </button>
                )}
              </div>

              <div className="admin-perm-grid">
                {group.permissions.map((perm) => {
                  const checked = selectedSet.has(perm.code) || lockedSet.has(perm.code);
                  const { disabled, reason } = getDisableInfo(perm);

                  return (
                    <label
                      key={perm.code}
                      className={`admin-perm-item ${checked ? 'is-checked' : ''} ${
                        disabled ? 'is-disabled' : ''
                      }`.trim()}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggleOne(perm)}
                        style={{ marginTop: '3px' }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          className="admin-row-gap-sm"
                          style={{ gap: '6px', flexWrap: 'wrap', fontWeight: 500 }}
                        >
                          <span>{perm.label || perm.name}</span>
                          {perm.optIn && <StatusBadge tone="warning" label="Opt-in TP" />}
                          {perm.level === PERMISSION_LEVELS.ADMIN_ONLY && (
                            <StatusBadge tone="danger" label="Admin" />
                          )}
                          {disabled && <Lock size={12} className="admin-text-muted" />}
                        </div>
                        <div className="admin-cell-sub admin-mono">{perm.code}</div>
                        {reason && (
                          <div
                            className="admin-text-accent"
                            style={{ fontSize: '0.7rem', marginTop: '2px' }}
                          >
                            ({reason})
                          </div>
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
