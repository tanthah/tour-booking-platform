import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';

/**
 * EmptyState — Trạng thái không có dữ liệu / không khớp bộ lọc chuẩn v2.0.
 */
function EmptyState({
  icon = null,
  title = 'Chưa có dữ liệu',
  description = '',
  actionLabel = '',
  onAction = null,
  actionTo = '',
  actionVariant = 'primary',
  plain = false,
  className = '',
}) {
  const btnClass = actionVariant === 'secondary' ? 'btn btn-secondary' : 'btn btn-primary';

  return (
    <div
      className={`cust-state-box ${plain ? 'cust-state-box--plain' : ''} ${className}`.trim()}
    >
      <div className="cust-state-icon" aria-hidden="true">
        {icon || <Inbox size={40} />}
      </div>
      {title && <h4 className="cust-state-title">{title}</h4>}
      {description && <p className="cust-state-desc">{description}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className={`${btnClass} mt-2`}>
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <button type="button" className={`${btnClass} mt-2`} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
