/**
 * AdminPageHeader — Tiêu đề và nhóm nút hành động chính của trang Admin.
 */
function AdminPageHeader({ title, subtitle, actions, className = '', children }) {
  return (
    <div className={`page-header ${className}`.trim()}>
      <div className="page-header-title">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>

      {(actions || children) && (
        <div className="page-header-actions">
          {actions}
          {children}
        </div>
      )}
    </div>
  );
}

export default AdminPageHeader;
