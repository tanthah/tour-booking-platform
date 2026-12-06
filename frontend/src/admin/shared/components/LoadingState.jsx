import { Loader2 } from 'lucide-react';

function LoadingState({ message = 'Đang tải dữ liệu...', compact = false, className = '' }) {
  return (
    <div
      className={`admin-state admin-state--loading ${compact ? 'admin-state--compact' : ''} ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <Loader2 size={compact ? 20 : 28} className="spinning admin-state-icon admin-state-icon--primary" aria-hidden="true" />
      <span className="admin-state-message">{message}</span>
    </div>
  );
}

export default LoadingState;
