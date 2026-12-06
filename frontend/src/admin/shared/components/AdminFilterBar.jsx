import { Search, RotateCcw } from 'lucide-react';

/**
 * AdminFilterBar — Khung tìm kiếm và bộ lọc dùng chung cho trang Admin.
 */
function AdminFilterBar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Tìm kiếm...',
  filters = [],
  onClearFilters,
  onSearchSubmit,
  showSearchBtn = false,
  extraActions,
  className = '',
  children,
}) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && onSearchSubmit) {
      e.preventDefault();
      onSearchSubmit();
    }
  };

  return (
    <div className={`card admin-filter-bar ${className}`.trim()}>
      <div className="admin-filter-row">
        {onSearchChange && (
          <div className="admin-filter-search">
            <Search size={16} className="admin-filter-search-icon" aria-hidden="true" />
            <input
              type="text"
              className="form-control admin-filter-search-input"
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label={searchPlaceholder}
            />
          </div>
        )}

        {filters.map((filter) => (
          <div
            key={filter.key || filter.label}
            className="admin-filter-select-wrap"
            style={filter.width ? { width: filter.width } : undefined}
          >
            <select
              className="form-control"
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
              aria-label={filter.label || 'Bộ lọc'}
            >
              {filter.placeholder && <option value="">{filter.placeholder}</option>}
              {filter.options?.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ))}

        {children}

        {showSearchBtn && onSearchSubmit && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onSearchSubmit}
            title="Tìm kiếm"
          >
            <Search size={16} aria-hidden="true" />
            <span>Tìm kiếm</span>
          </button>
        )}

        {onClearFilters && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClearFilters}
            title="Xóa toàn bộ bộ lọc và đặt lại trang 1"
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Xóa lọc</span>
          </button>
        )}

        {extraActions && <div className="admin-filter-extra">{extraActions}</div>}
      </div>
    </div>
  );
}

export default AdminFilterBar;
