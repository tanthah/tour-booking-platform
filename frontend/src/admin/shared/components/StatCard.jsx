/**
 * StatCard — Thẻ KPI dùng chung cho các trang quản lý Admin (trực tiếp hoặc qua AdminSummaryCards).
 * Hỗ trợ `tone`: 'primary' | 'success' | 'warning' | 'danger' | 'accent' | 'info' | 'purple' | 'neutral'.
 */
function StatCard({
  label,
  value,
  subtext = '',
  icon: Icon = null,
  tone = 'primary',
  active = false,
  onClick,
  className = '',
}) {
  const isClickable = typeof onClick === 'function';
  const Tag = isClickable ? 'button' : 'div';

  return (
    <Tag
      type={isClickable ? 'button' : undefined}
      onClick={onClick}
      aria-pressed={isClickable ? Boolean(active) : undefined}
      className={`admin-stat-card admin-stat-card--${tone} ${isClickable ? 'is-clickable' : ''} ${active ? 'is-active' : ''} ${className}`.trim()}
    >
      <div className="admin-stat-card-body">
        <div className="admin-stat-card-label">{label}</div>
        <div className="admin-stat-card-value">{value}</div>
        {subtext && <div className="admin-stat-card-subtext">{subtext}</div>}
      </div>
      {Icon && (
        <div className={`admin-stat-card-icon admin-stat-card-icon--${tone}`} aria-hidden="true">
          <Icon size={20} />
        </div>
      )}
    </Tag>
  );
}

export default StatCard;
