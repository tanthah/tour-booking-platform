import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import '../styles/support.css';

const COMPANY_TABS = [
  { key: 'about', label: 'Giới thiệu', to: '/gioi-thieu' },
  { key: 'terms', label: 'Điều khoản sử dụng', to: '/dieu-khoan' },
  { key: 'privacy', label: 'Chính sách bảo mật', to: '/chinh-sach-bao-mat' },
];

/**
 * CompanyInfoLayout — Khung giao diện Mẫu 1 cho nhóm "Về TourGo"
 * (Giới thiệu, Điều khoản sử dụng, Chính sách bảo mật)
 */
const CompanyInfoLayout = ({ activeTab = 'about', children }) => {
  const currentTab = COMPANY_TABS.find((t) => t.key === activeTab) || COMPANY_TABS[0];

  return (
    <div className="cust-support-page">
      <CustomerBreadcrumb items={[{ label: currentTab.label }]} />
      <Container className="pt-3 cust-company-container">
        <div className="cust-company-header">
          <h1 className="cust-company-title">Về TourGo</h1>
          <nav className="cust-company-tabs" aria-label="Danh mục thông tin Về TourGo">
            {COMPANY_TABS.map((tab) => {
              const isActive = tab.key === activeTab;
              return (
                <Link
                  key={tab.key}
                  to={tab.to}
                  className={`cust-company-tab ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {children}
      </Container>
    </div>
  );
};

export default CompanyInfoLayout;
