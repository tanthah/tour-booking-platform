import { AlertCircle, AlertTriangle, CheckCircle2, Info, RefreshCw, X } from 'lucide-react';

const VARIANT_ICONS = {
  danger: AlertCircle,
  warning: AlertTriangle,
  success: CheckCircle2,
  info: Info,
};

function GlobalAlert({
  variant = 'danger',
  title = '',
  message = '',
  onRetry,
  retryLabel = 'Thử lại',
  onClose,
  className = '',
  children,
}) {
  if (!message && !title && !children) return null;

  const safeVariant = VARIANT_ICONS[variant] ? variant : 'danger';
  const Icon = VARIANT_ICONS[safeVariant];
  const role = safeVariant === 'danger' || safeVariant === 'warning' ? 'alert' : 'status';

  return (
    <div
      className={`admin-global-alert admin-global-alert--${safeVariant} ${className}`.trim()}
      role={role}
    >
      <Icon size={18} className="admin-global-alert-icon" aria-hidden="true" />
      <div className="admin-global-alert-body">
        {title && <div className="admin-global-alert-title">{title}</div>}
        {message && <div className="admin-global-alert-message">{message}</div>}
        {children}
      </div>
      <div className="admin-global-alert-actions">
        {onRetry && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRetry}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
        )}
        {onClose && (
          <button
            type="button"
            className="admin-global-alert-close"
            onClick={onClose}
            aria-label="Đóng thông báo"
            title="Đóng thông báo"
          >
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

export default GlobalAlert;
