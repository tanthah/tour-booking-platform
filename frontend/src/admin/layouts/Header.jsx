import { KeyRound, LogOut, RefreshCw, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePermission } from '../shared/hooks/usePermission';
import NotificationBell from '../features/notifications/components/NotificationBell';

function Header() {
  const navigate = useNavigate();
  const { user, isAdmin, isHead, logout, refreshAuth, permissionNotice, dismissNotice } = usePermission();

  const displayName = user?.full_name || 'Quản trị viên';
  const deptName = user?.department?.name;
  const roleLabel = isAdmin
    ? 'Quản trị viên'
    : deptName
      ? `${isHead ? 'Trưởng phòng' : 'Nhân viên'} • ${deptName}`
      : user?.role?.name || 'Nhân viên';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <>
      <header className="topbar">
        <div className="search-box" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
          {deptName && !isAdmin && (
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#334155', background: '#f1f5f9', padding: '4px 10px', borderRadius: '999px' }}>
              Phòng {deptName}
            </span>
          )}
        </div>

        <div className="topbar-right" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            className="icon-btn"
            onClick={() => refreshAuth({ silent: false })}
            title="Đồng bộ lại quyền truy cập"
            style={{ color: '#475569' }}
          >
            <RefreshCw size={18} />
          </button>
          <NotificationBell />
          <div className="user-profile" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="avatar">{initial}</div>
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
              <span style={{ fontWeight: 600, fontSize: '14px' }}>{displayName}</span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{roleLabel}</span>
            </div>
          </div>
          <button
            className="icon-btn"
            onClick={() => navigate('/admin/change-password')}
            title="Đổi mật khẩu"
            style={{ cursor: 'pointer', border: 'none', background: 'transparent', color: '#475569' }}
          >
            <KeyRound size={18} />
          </button>
          <button
            className="icon-btn"
            onClick={logout}
            title="Đăng xuất"
            style={{ cursor: 'pointer', border: 'none', background: 'transparent', color: '#ef4444' }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {permissionNotice && (
        <div
          style={{
            background: '#eff6ff',
            borderBottom: '1px solid #bfdbfe',
            color: '#1e40af',
            padding: '10px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          <span>{permissionNotice}</span>
          <button
            type="button"
            onClick={dismissNotice}
            style={{ color: '#1e40af', display: 'inline-flex', alignItems: 'center' }}
            title="Đóng thông báo"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </>
  );
}

export default Header;
