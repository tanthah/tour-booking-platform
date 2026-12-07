import { Link } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';

/**
 * ErrorState — Trạng thái lỗi tải dữ liệu chuẩn v2.0 kèm icon #dc2626 và nút Thử lại (.btn-secondary).
 */
function ErrorState({
  title = 'Không thể tải dữ liệu',
  message = 'Đã có lỗi xảy ra. Vui lòng thử lại sau.',
  onRetry = null,
  retryLabel = 'Thử lại',
  actionTo = '',
  actionLabel = '',
  plain = false,
  className = '',
}) {
  return (
    <div
      className={`cust-state-box ${plain ? 'cust-state-box--plain' : ''} ${className}`.trim()}
      role="alert"
    >
      <div className="cust-state-icon cust-state-icon--error" aria-hidden="true">
        <AlertCircle size={40} />
      </div>
      <h4 className="cust-state-title">{title}</h4>
      {message && <p className="cust-state-desc">{message}</p>}
      <div className="d-flex flex-wrap justify-content-center gap-2 mt-2">
        {onRetry && (
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            <RefreshCw size={15} aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
        )}
        {actionTo && actionLabel && (
          <Link to={actionTo} className="btn btn-primary">
            {actionLabel}
          </Link>
        )}
      </div>
    </div>
  );
}

export default ErrorState;
