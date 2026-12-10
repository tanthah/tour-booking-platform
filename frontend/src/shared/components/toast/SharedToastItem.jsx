import { useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';

/**
 * Thẻ Toast dùng chung cho cả Customer và Admin.
 * - Dùng 100% biến CSS `--toast-*` (thừa hưởng từ `.customer-root` / `.admin-root`).
 * - Hỗ trợ pause khi hover, focus bàn phím và chạm giữ trên mobile.
 * - A11y: `role="alert"` cho `danger`, `role="status"` cho các loại khác; nút đóng `aria-label="Đóng thông báo"`; nhấn `Escape` để đóng.
 */
export function SharedToastItem({ toast, onDismiss, onPause, onResume }) {
  const [isPaused, setIsPaused] = useState(false);

  const variant = toast.variant || 'info';
  const duration = typeof toast.duration === 'number' ? toast.duration : 4500;
  const isClickable = typeof toast.onClick === 'function';
  const role = variant === 'danger' ? 'alert' : 'status';

  const handlePause = () => {
    if (duration <= 0) return;
    setIsPaused(true);
    onPause?.(toast.id);
  };

  const handleResume = () => {
    if (duration <= 0) return;
    setIsPaused(false);
    onResume?.(toast.id);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onDismiss?.(toast.id);
    } else if (isClickable && (event.key === 'Enter' || event.key === ' ')) {
      if (event.target.closest('button')) return;
      event.preventDefault();
      toast.onClick();
    }
  };

  const handleCardClick = (event) => {
    if (!isClickable) return;
    if (event.target.closest('button')) return;
    toast.onClick();
  };

  return (
    <section
      className={`tg-toast-item tg-toast-item--${variant} ${isClickable ? 'tg-toast-item--clickable' : ''} ${isPaused ? 'is-paused' : ''}`.trim()}
      role={role}
      tabIndex={0}
      style={duration > 0 ? { '--toast-duration': `${duration}ms` } : undefined}
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      onFocus={handlePause}
      onBlur={handleResume}
      onTouchStart={handlePause}
      onTouchEnd={handleResume}
      onTouchCancel={handleResume}
      onKeyDown={handleKeyDown}
      onClick={handleCardClick}
    >
      {toast.icon && (
        <span className={`tg-toast-icon tg-toast-icon--${variant}`} aria-hidden="true">
          {toast.icon}
        </span>
      )}

      <div className="tg-toast-main">
        <div className="tg-toast-head">
          {toast.badgeLabel ? (
            <>
              <span className={`tg-toast-badge tg-toast-badge--${variant}`}>{toast.badgeLabel}</span>
              {toast.timeText && <span className="tg-toast-time">{toast.timeText}</span>}
            </>
          ) : (
            toast.title && <span className="tg-toast-title">{toast.title}</span>
          )}

          <button
            type="button"
            className="tg-toast-close"
            aria-label="Đóng thông báo"
            onClick={(event) => {
              event.stopPropagation();
              onDismiss?.(toast.id);
            }}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        {toast.badgeLabel && toast.title && (
          <div className="tg-toast-title">{toast.title}</div>
        )}

        {toast.message && <div className="tg-toast-message">{toast.message}</div>}

        {isClickable && toast.actionLabel && (
          <span className={`tg-toast-action tg-toast-action--${variant}`}>
            <span>{toast.actionLabel}</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </span>
        )}
      </div>

      {duration > 0 && (
        <span className={`tg-toast-progress tg-toast-progress--${variant}`} aria-hidden="true" />
      )}
    </section>
  );
}

export default SharedToastItem;
