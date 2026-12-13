import { useState, useEffect } from 'react';
import { Navbar, Container, Nav, NavDropdown, Button } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { Phone, Mail, MapPin, ShoppingCart } from 'lucide-react';
import Logo from '../shared/components/Logo';
import { getCustomerContactLinks } from '../shared/lib/contactLinks';
import useCart from '../features/cart/hooks/useCart';
import NotificationBell from '../features/notifications/components/NotificationBell';

/**
 * Header Component - Thanh điều hướng thương hiệu TourGo
 * Gồm 2 phần:
 * 1. Topbar màu cam: Hotline, Email, Địa chỉ
 * 2. Main Navbar: Logo TourGo, Menu (Trang Chủ, Tour Trong Nước, Tour Nước Ngoài, Tin Tức, Liên Hệ), Giỏ hàng và Đăng nhập/Đăng ký
 */
const Header = ({ user, onOpenLogin, onOpenRegister: _onOpenRegister, onLogout: _onLogout, settings }) => {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { cart, fetchCart } = useCart();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll);

    // Lắng nghe sự kiện cập nhật giỏ hàng từ các component khác
    const handleCartUpdate = () => {
      fetchCart();
    };
    window.addEventListener('cartUpdated', handleCartUpdate);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('cartUpdated', handleCartUpdate);
    };
  }, [fetchCart]);

  const cartCount = cart?.items?.length || 0;
  const {
    phoneDisplay,
    telHref,
    email: contactEmail,
    address: contactAddress,
  } = getCustomerContactLinks(settings);

  const isActive = (path) => location.pathname === path;
  const isTourActive = location.pathname.startsWith('/tour') || location.pathname.startsWith('/tours');
  const isPromotionActive = location.pathname === '/uu-dai' || location.pathname === '/khuyen-mai';

  return (
    <header className="customer-header">
      {/* 1. Top Bar nền cam cũ nhạt hơn 10% (#ec6924), chữ màu trắng */}
      <div className="header-topbar">
        <Container>
          <div className="d-flex flex-wrap justify-content-center justify-content-md-end align-items-center gap-3 gap-md-4">
            {/* Phone */}
            {phoneDisplay && (
              telHref ? (
                <a href={telHref} className="header-topbar-item">
                  <Phone size={14} aria-hidden="true" />
                  <span>{phoneDisplay}</span>
                </a>
              ) : (
                <span className="header-topbar-item">
                  <Phone size={14} aria-hidden="true" />
                  <span>{phoneDisplay}</span>
                </span>
              )
            )}

            {/* Email */}
            {contactEmail && (
              <a href={`mailto:${contactEmail}`} className="header-topbar-item">
                <Mail size={14} aria-hidden="true" />
                <span>{contactEmail}</span>
              </a>
            )}

            {/* Address */}
            {contactAddress && (
              <span className="header-topbar-item d-none d-sm-inline-flex">
                <MapPin size={14} aria-hidden="true" />
                <span>{contactAddress}</span>
              </span>
            )}
          </div>
        </Container>
      </div>

      {/* 2. Main Navbar */}
      <Navbar
        expand="lg"
        className={`header-main-nav ${scrolled ? 'scrolled' : ''}`}
      >
        <Container>
          {/* Logo TourGo */}
          <Navbar.Brand as={Link} to="/" className="p-0">
            <Logo height={47} logoUrl={settings?.logo_url} />
          </Navbar.Brand>

          <Navbar.Toggle aria-controls="main-navbar-nav" />

          <Navbar.Collapse id="main-navbar-nav">
            {/* Menu chính */}
            <Nav className="mx-auto align-items-lg-center">
              <Nav.Link
                as={Link}
                to="/"
                className={`header-nav-link ${isActive('/') ? 'active' : ''}`}
              >
                Trang Chủ
              </Nav.Link>

              {/* Dropdown Tour (Gộp Tour Trong Nước và Tour Nước Ngoài) */}
              <NavDropdown
                title="Tour"
                id="tours-dropdown"
                className={`header-nav-dropdown header-nav-link p-0 ${isTourActive ? 'active' : ''}`}
              >
                <div className="tour-dropdown-mega p-3">
                  <div className="d-flex flex-column flex-md-row gap-3">
                    {/* Cột 1: Tour Trong Nước */}
                    <div className="tour-dropdown-section">
                      <div className="mb-2">
                        <Link to="/tour-trong-nuoc" className="tour-dropdown-header-link">
                          Tour trong nước
                        </Link>
                      </div>
                      <NavDropdown.Item as={Link} to="/tour-trong-nuoc" className="tour-dropdown-subitem">
                        Tất cả tour trong nước
                      </NavDropdown.Item>
                      <NavDropdown.Item as={Link} to="/tour-trong-nuoc/mien-bac" className="tour-dropdown-subitem">
                        Tour Miền Bắc
                      </NavDropdown.Item>
                      <NavDropdown.Item as={Link} to="/tour-trong-nuoc/mien-trung" className="tour-dropdown-subitem">
                        Tour Miền Trung
                      </NavDropdown.Item>
                      <NavDropdown.Item as={Link} to="/tour-trong-nuoc/mien-nam" className="tour-dropdown-subitem">
                        Tour Miền Nam
                      </NavDropdown.Item>
                    </div>

                    {/* Cột 2: Tour Nước Ngoài */}
                    <div className="tour-dropdown-section border-start ps-md-3">
                      <div className="mb-2">
                        <Link to="/tour-nuoc-ngoai" className="tour-dropdown-header-link">
                          Tour nước ngoài
                        </Link>
                      </div>
                      <NavDropdown.Item as={Link} to="/tour-nuoc-ngoai" className="tour-dropdown-subitem">
                        Tất cả tour nước ngoài
                      </NavDropdown.Item>
                      <NavDropdown.Item as={Link} to="/tour-nuoc-ngoai/chau-a" className="tour-dropdown-subitem">
                        Tour Châu Á
                      </NavDropdown.Item>
                      <NavDropdown.Item as={Link} to="/tour-nuoc-ngoai/chau-au" className="tour-dropdown-subitem">
                        Tour Châu Âu
                      </NavDropdown.Item>
                      <NavDropdown.Item as={Link} to="/tour-nuoc-ngoai/chau-my" className="tour-dropdown-subitem">
                        Tour Châu Mỹ
                      </NavDropdown.Item>
                    </div>
                  </div>

                  <NavDropdown.Divider className="my-2" />
                  <NavDropdown.Item as={Link} to="/tours" className="tour-dropdown-all">
                    Xem tất cả tour
                  </NavDropdown.Item>
                </div>
              </NavDropdown>

              {/* Menu Ưu Đãi */}
              <Nav.Link
                as={Link}
                to="/uu-dai"
                className={`header-nav-link ${isPromotionActive ? 'active' : ''}`}
              >
                Ưu Đãi
              </Nav.Link>

              <Nav.Link
                as={Link}
                to="/tin-tuc"
                className={`header-nav-link ${isActive('/tin-tuc') ? 'active' : ''}`}
              >
                Tin Tức
              </Nav.Link>

              <Nav.Link
                as={Link}
                to="/lien-he"
                className={`header-nav-link ${isActive('/lien-he') ? 'active' : ''}`}
              >
                Liên Hệ
              </Nav.Link>
            </Nav>

            {/* Phía bên phải: Giỏ hàng + Tài khoản */}
            <div className="d-flex align-items-center gap-2 ms-lg-3 mt-3 mt-lg-0">
              {/* Nút Giỏ Hàng có số lượng */}
              <Link
                to="/gio-hang"
                className="header-cart-btn"
                aria-label="Giỏ hàng"
                title="Giỏ hàng của bạn"
              >
                <ShoppingCart size={22} aria-hidden="true" />
                {cartCount > 0 && (
                  <span className="header-cart-badge">{cartCount}</span>
                )}
              </Link>

              {/* User Authentication Actions */}
              {user ? (
                <div className="d-flex align-items-center gap-2">
                  <NotificationBell />
                  <Link
                    to="/ho-so-ca-nhan"
                    className="header-avatar-link"
                    title="Hồ sơ cá nhân"
                    aria-label="Hồ sơ cá nhân"
                  >
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={`Ảnh đại diện ${user.full_name || 'tài khoản'}`}
                        className="header-avatar-img"
                      />
                    ) : (
                      <span className="header-avatar-fallback" aria-hidden="true">
                        {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                      </span>
                    )}
                  </Link>
                  {(user.can_access_admin === true ||
                    user.role?.code === 'admin' ||
                    (user.role?.code === 'staff' && Boolean(user.department || user.department_id))) && (
                    <Button
                      as={Link}
                      to="/admin"
                      variant="outline-primary"
                      size="sm"
                      className="cust-btn-fill-hover ms-1"
                    >
                      Quản trị
                    </Button>
                  )}
                </div>
              ) : (
                <div className="d-flex align-items-center gap-2">
                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={onOpenLogin}
                    className="cust-btn-fill-hover"
                  >
                    Đăng nhập
                  </Button>
                </div>
              )}
            </div>
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </header>
  );
};

export default Header;
