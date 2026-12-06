import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/**
 * AdminBreadcrumb — Breadcrumb cho trang chi tiết / tạo / sửa.
 * Theo Q15: tên nhóm hiển thị dạng chữ không bấm (`isGroup: true`).
 * @param {{ items: Array<{ label: string, to?: string, isGroup?: boolean }> }} props
 */
function AdminBreadcrumb({ items = [], className = '' }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <nav className={`admin-breadcrumb ${className}`.trim()} aria-label="Đường dẫn trang">
      <ol className="admin-breadcrumb-list">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const key = `${item.label}-${idx}`;

          return (
            <Fragment key={key}>
              {idx > 0 && (
                <li className="admin-breadcrumb-sep" aria-hidden="true">
                  <ChevronRight size={14} />
                </li>
              )}
              <li className="admin-breadcrumb-item">
                {item.isGroup ? (
                  <span className="admin-breadcrumb-group">{item.label}</span>
                ) : !isLast && item.to ? (
                  <Link to={item.to} className="admin-breadcrumb-link">
                    {item.label}
                  </Link>
                ) : (
                  <span className="admin-breadcrumb-current" aria-current={isLast ? 'page' : undefined}>
                    {item.label}
                  </span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

export default AdminBreadcrumb;
