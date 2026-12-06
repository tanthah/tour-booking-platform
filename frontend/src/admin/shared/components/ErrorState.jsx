import { AlertCircle, RefreshCw, WifiOff } from 'lucide-react';
import { ADMIN_ERROR_TYPES, parseAdminError } from '../lib/error-handler';

function ErrorState({
  error = null,
  title,
  message,
  onRetry,
  retryable,
  retryLabel = 'Thử lại',
  compact = false,
  className = '',
}) {
  const parsed =
    error && typeof error === 'object' && 'type' in error
      ? error
      : error
        ? parseAdminError(typeof error === 'string' ? { message: error } : error)
        : null;

  const displayTitle = title || parsed?.title || 'Không thể tải dữ liệu';
  const displayMessage =
    message || parsed?.message || 'Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại.';
  const canRetry =
    typeof retryable === 'boolean'
      ? retryable && Boolean(onRetry)
      : Boolean(onRetry) && (parsed ? parsed.retryable !== false : true);
  const isNetwork = parsed?.type === ADMIN_ERROR_TYPES.NETWORK;
  const Icon = isNetwork ? WifiOff : AlertCircle;

  return (
    <div
      className={`admin-state admin-state--error ${compact ? 'admin-state--compact' : ''} ${className}`.trim()}
      role="alert"
    >
      <Icon
        size={compact ? 22 : 34}
        className="admin-state-icon admin-state-icon--danger"
        aria-hidden="true"
      />
      <div className="admin-state-title">{displayTitle}</div>
      <p className="admin-state-desc">{displayMessage}</p>
      {canRetry && (
        <div className="admin-state-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default ErrorState;
