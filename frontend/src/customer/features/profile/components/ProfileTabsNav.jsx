import { Nav } from 'react-bootstrap';
import {
  User as UserIcon,
  KeyRound,
  Package,
  Heart,
  LogOut,
  Sparkles,
  Compass,
  Bell,
} from 'lucide-react';

const TAB_ITEMS = [
  { key: 'profile', label: 'Hồ sơ cá nhân', icon: UserIcon },
  { key: 'password', label: 'Đổi mật khẩu', icon: KeyRound },
  { key: 'orders', label: 'Đơn đặt tour của tôi', icon: Package },
  { key: 'notifications', label: 'Thông báo', icon: Bell, showUnread: true },
  { key: 'journeys', label: 'Hành trình của tôi', icon: Compass },
  { key: 'souvenirs', label: 'Thiệp & Album kỷ niệm', icon: Sparkles },
  { key: 'wishlist', label: 'Tour yêu thích', icon: Heart },
];

/**
 * Thanh điều hướng các tab tài khoản khách hàng (tách từ UserProfilePage - MED-03)
 */
export default function ProfileTabsNav({
  activeTab,
  unreadCount = 0,
  onSelectTab,
  onLogout,
  highlightActive = true,
}) {
  return (
    <Nav
      navbar={false}
      variant="pills"
      className={`user-sidebar-nav flex-column ${highlightActive ? '' : 'user-sidebar-nav--no-active'}`.trim()}
      activeKey={highlightActive ? activeTab : '__none__'}
      onSelect={onSelectTab}
    >
      {TAB_ITEMS.map(({ key, label, icon: Icon, showUnread }) => {
        const isActive = highlightActive && activeTab === key;
        return (
          <Nav.Item key={key}>
            <Nav.Link
              eventKey={key}
              active={isActive}
              className={`d-flex align-items-center justify-content-between ${isActive ? 'active' : ''}`}
            >
              <span className="d-flex align-items-center gap-2">
                <Icon size={18} /> {label}
              </span>
              {showUnread && unreadCount > 0 && (
                <span
                  style={{
                    backgroundColor: isActive ? 'var(--cust-surface)' : 'var(--cust-danger)',
                    color: isActive ? 'var(--cust-primary)' : 'var(--cust-on-primary)',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 'var(--cust-radius-full)',
                  }}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Nav.Link>
          </Nav.Item>
        );
      })}

      <hr className="my-2 border-light" />

      <Nav.Item>
        <Nav.Link onClick={onLogout} className="nav-link-logout d-flex align-items-center gap-2">
          <LogOut size={18} /> Đăng xuất
        </Nav.Link>
      </Nav.Item>
    </Nav>
  );
}
