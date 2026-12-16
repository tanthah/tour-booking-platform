import { Container, Nav } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Compass, CreditCard, RotateCcw, HelpCircle, Mail, Phone } from 'lucide-react';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import { getCustomerContactLinks } from '../../../shared/lib/contactLinks';
import '../styles/support.css';

const SUPPORT_NAV_ITEMS = [
  { key: 'booking', label: 'Hướng dẫn đặt tour', to: '/ho-tro?tab=booking', icon: Compass },
  { key: 'payment', label: 'Thanh toán', to: '/ho-tro?tab=payment', icon: CreditCard },
  { key: 'refund', label: 'Hoàn / Hủy tour', to: '/ho-tro?tab=refund', icon: RotateCcw },
  { key: 'faq', label: 'Câu hỏi thường gặp', to: '/cau-hoi-thuong-gap', icon: HelpCircle },
  { key: 'contact', label: 'Liên hệ', to: '/lien-he', icon: Mail },
];

/**
 * SupportCenterLayout — Khung giao diện Mẫu 2 cho "Trung tâm Hỗ trợ khách hàng"
 * Sidebar sử dụng đồng bộ style `.user-sidebar-nav` của trang Hồ sơ cá nhân.
 */
const SupportCenterLayout = ({ activeKey = 'booking', settings, children }) => {
  const currentItem = SUPPORT_NAV_ITEMS.find((item) => item.key === activeKey) || SUPPORT_NAV_ITEMS[0];
  const { phoneDisplay, telHref } = getCustomerContactLinks(settings);

  return (
    <div className="cust-support-page">
      <CustomerBreadcrumb
        items={[
          { label: 'Hỗ trợ khách hàng', to: '/ho-tro?tab=booking' },
          { label: currentItem.label },
        ]}
      />

      <Container className="pt-3">
        <div className="cust-support-hero">
          <h1 className="cust-support-hero-title">Trung tâm Hỗ trợ khách hàng</h1>
          <p className="cust-support-hero-subtitle">
            Hướng dẫn chi tiết quy trình đặt tour, thanh toán, hoàn/hủy, giải đáp nhanh và kênh liên hệ trực tiếp.
          </p>
        </div>

        {/* Thanh tab ngang cuộn được trên Mobile / Tablet */}
        <nav className="cust-support-mobile-tabs" aria-label="Danh mục hỗ trợ khách hàng">
          {SUPPORT_NAV_ITEMS.map((item) => {
            const isActive = item.key === activeKey;
            return (
              <Link
                key={item.key}
                to={item.to}
                className={`cust-support-mobile-pill ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="cust-support-shell">
          {/* Sidebar bên trái trên Desktop — đồng bộ kiểu & màu nút với Hồ sơ cá nhân */}
          <aside className="cust-support-sidebar" aria-label="Menu hỗ trợ khách hàng">
            <div className="cust-support-nav-card">
              <div className="cust-support-nav-heading">Danh mục hỗ trợ</div>
              <Nav variant="pills" className="user-sidebar-nav flex-column">
                {SUPPORT_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.key === activeKey;
                  return (
                    <Nav.Item key={item.key}>
                      <Nav.Link
                        as={Link}
                        to={item.to}
                        active={isActive}
                        className={`d-flex align-items-center gap-2 ${isActive ? 'active' : ''}`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <Icon size={18} aria-hidden="true" />
                        <span>{item.label}</span>
                      </Nav.Link>
                    </Nav.Item>
                  );
                })}
              </Nav>
            </div>

            {phoneDisplay && (
              <div className="cust-support-hotline-card">
                <div className="cust-support-hotline-title">Cần hỗ trợ nhanh?</div>
                <p className="cust-support-hotline-desc">
                  Gọi trực tiếp tổng đài TourGo để được tư vấn tour và hỗ trợ đơn hàng.
                </p>
                {telHref ? (
                  <a
                    href={telHref}
                    className="btn btn-primary btn-sm w-100 d-inline-flex align-items-center justify-content-center gap-2 tabular-nums"
                  >
                    <Phone size={14} aria-hidden="true" />
                    <span>{phoneDisplay}</span>
                  </a>
                ) : (
                  <div className="fw-bold tabular-nums" style={{ color: 'var(--cust-primary-text)' }}>
                    {phoneDisplay}
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* Vùng nội dung chính bên phải */}
          <div className="cust-support-main">{children}</div>
        </div>
      </Container>
    </div>
  );
};

export default SupportCenterLayout;
