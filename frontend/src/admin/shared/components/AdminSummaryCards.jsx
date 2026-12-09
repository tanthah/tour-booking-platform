import StatCard from './StatCard';

const GRID_CLASS_BY_COLUMNS = {
  2: 'admin-grid-2',
  3: 'admin-grid-3',
  4: 'admin-grid-4',
};

function formatCardValue(value, loading) {
  if (loading && (value === null || value === undefined)) {
    return '—';
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value.toLocaleString('vi-VN') : '0';
  }
  if (value === null || value === undefined || value === '') {
    return '0';
  }
  return value;
}

/**
 * AdminSummaryCards — Thanh thẻ thông tin tổng quan (KPI) dùng chung cho các trang quản lý Admin.
 * Tái sử dụng `StatCard`, tự định dạng số liệu chuẩn `vi-VN`, hỗ trợ responsive 2/3/4 cột và lọc nhanh khi bấm thẻ.
 */
function AdminSummaryCards({
  items = [],
  columns,
  loading = false,
  className = '',
  ariaLabel = 'Thống kê tổng quan',
}) {
  const visibleItems = Array.isArray(items)
    ? items.filter((item) => item && !item.hidden)
    : [];

  if (visibleItems.length === 0) return null;

  const resolvedColumns = columns || Math.min(4, Math.max(2, visibleItems.length));
  const gridClass = GRID_CLASS_BY_COLUMNS[resolvedColumns] || 'admin-grid-4';

  return (
    <section
      aria-label={ariaLabel}
      className={`admin-summary-cards ${gridClass} ${className}`.trim()}
    >
      {visibleItems.map((item, index) => (
        <StatCard
          key={item.key || `${item.label}-${index}`}
          label={item.label}
          value={formatCardValue(item.value, loading)}
          subtext={item.subtext}
          icon={item.icon}
          tone={item.tone || 'primary'}
          active={Boolean(item.active)}
          onClick={item.onClick}
          className={item.className || ''}
        />
      ))}
    </section>
  );
}

export default AdminSummaryCards;
