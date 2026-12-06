import { Fragment, useMemo } from 'react';
import {
  KeyRound,
  LogOut,
  Menu,
  RefreshCw,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { usePermission } from '../shared/hooks/usePermission';
import { resolveHeaderBreadcrumb } from '../shared/constants/breadcrumbs.config';
import NotificationBell from '../features/notifications/components/NotificationBell';

function Header({ onOpenMobileMenu }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin, isHead, hasPerm, logout, refreshAuth, permissionNotice, dismissNotice } =
    usePermission();

  const headerBreadcrumbs = useMemo(
    () => resolveHeaderBreadcrumb(location.pathname, { hasPerm, isAdmin }),
    [location.pathname, hasPerm, isAdmin]
  );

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
        <div className="topbar-left">
          {onOpenMobileMenu && (
            <button
              type="button"
              className="topbar-icon-btn topbar-menu-btn"
              onClick={onOpenMobileMenu}
              title="Mở menu điều hướng"
              aria-label="Mở menu điều hướng"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          )}
          {headerBreadcrumbs.length > 0 && (
            <nav className="topbar-breadcrumb" aria-label="Đường dẫn trang hiện tại">
              <ol className="topbar-breadcrumb-list">
                {headerBreadcrumbs.map((item, idx) => {
                  const isLast = idx === headerBreadcrumbs.length - 1;
                  return (
                    <Fragment key={`${item.label}-${idx}`}>
                      {idx > 0 && (
                        <li className="topbar-breadcrumb-sep" aria-hidden="true">
                          /
                        </li>
                      )}
                      <li
                        className={`topbar-breadcrumb-item ${isLast ? 'topbar-breadcrumb-item--current' : ''}`.trim()}
                      >
                        {!isLast && item.to ? (
                          <Link to={item.to} className="topbar-breadcrumb-link">
                            {item.label}
                          </Link>
                        ) : (
                          <span
                            className="topbar-breadcrumb-current"
                            aria-current={isLast ? 'page' : undefined}
                          >
                            {item.label}
                          </span>
                        )}
                      </li>
                    </Fragment>
                  );
                })}
              </ol>
            </nav>
          )}
          {deptName && !isAdmin && (
            <span className="topbar-dept-badge">Phòng {deptName}</span>
          )}
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="topbar-icon-btn"
            onClick={() => refreshAuth({ silent: false })}
            title="Đồng bộ lại quyền truy cập"
            aria-label="Đồng bộ lại quyền truy cập"
          >
            <RefreshCw size={18} aria-hidden="true" />
          </button>
          <NotificationBell />
          <div className="user-profile">
            <div className="avatar" aria-hidden="true">{initial}</div>
            <div className="user-profile-info">
              <span className="user-profile-name">{displayName}</span>
              <span className="user-profile-role">{roleLabel}</span>
            </div>
          </div>
          <button
            type="button"
            className="topbar-icon-btn"
            onClick={() => navigate('/admin/change-password')}
            title="Đổi mật khẩu"
            aria-label="Đổi mật khẩu"
          >
            <KeyRound size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="topbar-icon-btn topbar-icon-btn--danger"
            onClick={logout}
            title="Đăng xuất"
            aria-label="Đăng xuất"
          >
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      {permissionNotice && (
        <div className="admin-permission-banner" role="status">
          <span>{permissionNotice}</span>
          <button
            type="button"
            className="admin-permission-banner-close"
            onClick={dismissNotice}
            title="Đóng thông báo"
            aria-label="Đóng thông báo"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}

export default Header;
