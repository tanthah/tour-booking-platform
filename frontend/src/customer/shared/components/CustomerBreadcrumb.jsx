import { Fragment } from 'react';
import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

/**
 * CustomerBreadcrumb — Thanh điều hướng đường dẫn thống nhất ngay dưới Header
 * cho toàn bộ trang thuộc phân hệ Khách hàng (trừ Trang chủ).
 * Kiểu chuẩn đồng bộ với TourListPage: [Home icon] Trang chủ > ... > Trang hiện tại.
 *
 * @param {{ items?: Array<{ label: string, to?: string }>, boxed?: boolean, className?: string }} props
 */
function CustomerBreadcrumb({ items = [], boxed = false, className = '' }) {
  const validItems = Array.isArray(items) ? items.filter((item) => item && item.label) : [];

  const content = (
    <div className="cust-breadcrumb-inner">
      <Link to="/" className="cust-breadcrumb-link">
        <Home size={13} aria-hidden="true" />
        <span>Trang chủ</span>
      </Link>

      {validItems.map((item, idx) => {
        const isLast = idx === validItems.length - 1;
        return (
          <Fragment key={`${item.label}-${idx}`}>
            <ChevronRight size={14} className="cust-breadcrumb-sep" aria-hidden="true" />
            {item.to && !isLast ? (
              <Link to={item.to} className="cust-breadcrumb-link">
                <span>{item.label}</span>
              </Link>
            ) : (
              <span
                className="cust-breadcrumb-current"
                aria-current={isLast ? 'page' : undefined}
                title={item.label}
              >
                {item.label}
              </span>
            )}
          </Fragment>
        );
      })}
    </div>
  );

  if (boxed) {
    return (
      <nav
        aria-label="Điều hướng đường dẫn"
        className={`cust-breadcrumb-bar cust-breadcrumb-bar--boxed ${className}`.trim()}
      >
        {content}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Điều hướng đường dẫn"
      className={`cust-breadcrumb-bar ${className}`.trim()}
    >
      <Container>{content}</Container>
    </nav>
  );
}

export default CustomerBreadcrumb;
