import { Inbox } from 'lucide-react';

function EmptyState({
  icon: Icon = Inbox,
  title = 'Chưa có dữ liệu nào.',
  description = '',
  action = null,
  compact = false,
  className = '',
}) {
  return (
    <div
      className={`admin-state admin-state--empty ${compact ? 'admin-state--compact' : ''} ${className}`.trim()}
    >
      <Icon size={compact ? 26 : 36} className="admin-state-icon admin-state-icon--muted" aria-hidden="true" />
      <div className="admin-state-title">{title}</div>
      {description && <p className="admin-state-desc">{description}</p>}
      {action && <div className="admin-state-actions">{action}</div>}
    </div>
  );
}

export default EmptyState;
