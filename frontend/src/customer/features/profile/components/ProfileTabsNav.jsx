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
export default function ProfileTabsNav({ activeTab, unreadCount = 0, onSelectTab, onLogout }) {
  return (
    <Nav variant="pills" className="flex-column gap-1" activeKey={activeTab} onSelect={onSelectTab}>
      {TAB_ITEMS.map(({ key, label, icon: Icon, showUnread }) => {
        const isActive = activeTab === key;
        return (
          <Nav.Item key={key}>
            <Nav.Link
              eventKey={key}
              className="d-flex align-items-center justify-content-between py-2 px-3 rounded-3"
              style={{
                backgroundColor: isActive ? '#eff6ff' : 'transparent',
                color: isActive ? '#0066cc' : '#475569',
                fontWeight: isActive ? 600 : 500,
                fontSize: '14.5px',
                cursor: 'pointer',
              }}
            >
              <span className="d-flex align-items-center gap-2">
                <Icon size={18} /> {label}
              </span>
              {showUnread && unreadCount > 0 && (
                <span
                  style={{
                    backgroundColor: '#ef4444',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: '999px',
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
        <Nav.Link
          onClick={onLogout}
          className="d-flex align-items-center gap-2 py-2 px-3 rounded-3 text-danger"
          style={{ fontWeight: 500, fontSize: '14.5px', cursor: 'pointer' }}
        >
          <LogOut size={18} /> Đăng xuất
        </Nav.Link>
      </Nav.Item>
    </Nav>
  );
}
