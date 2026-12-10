import SharedToastItem from './SharedToastItem';
import './shared-toast.css';

/**
 * Container hiển thị danh sách Toast dùng chung cho Customer và Admin.
 * Mount trực tiếp trong `.customer-root` / `.admin-root` (KHÔNG portal ra document.body)
 * để kế thừa chính xác bộ biến bridge `--toast-*`.
 */
export function SharedToastHost({
  items = [],
  onDismiss,
  onPause,
  onResume,
  className = '',
  ariaLabel = 'Thông báo',
}) {
  if (!items || items.length === 0) return null;

  return (
    <div
      className={`tg-toast-host ${className}`.trim()}
      role="region"
      aria-label={ariaLabel}
      aria-live="polite"
      aria-atomic="false"
    >
      {items.map((toast) => (
        <SharedToastItem
          key={toast.id}
          toast={toast}
          onDismiss={onDismiss}
          onPause={onPause}
          onResume={onResume}
        />
      ))}
    </div>
  );
}

export default SharedToastHost;
