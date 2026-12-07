import { Spinner } from 'react-bootstrap';

/**
 * LoadingState — Trạng thái đang tải thống nhất với Spinner màu --cust-primary (#ea580c).
 */
function LoadingState({
  message = 'Đang tải dữ liệu...',
  minHeight = '240px',
  compact = false,
  className = '',
}) {
  if (compact) {
    return (
      <div
        className={`d-flex align-items-center justify-content-center gap-2 py-4 ${className}`.trim()}
        role="status"
        aria-live="polite"
      >
        <Spinner animation="border" size="sm" className="cust-spinner" />
        {message && <span className="text-muted small">{message}</span>}
      </div>
    );
  }

  return (
    <div
      className={`d-flex flex-column align-items-center justify-content-center text-center py-5 ${className}`.trim()}
      style={{ minHeight }}
      role="status"
      aria-live="polite"
    >
      <Spinner animation="border" className="cust-spinner" />
      {message && (
        <div className="mt-3 text-muted fw-medium" style={{ fontSize: '0.875rem' }}>
          {message}
        </div>
      )}
    </div>
  );
}

export default LoadingState;
