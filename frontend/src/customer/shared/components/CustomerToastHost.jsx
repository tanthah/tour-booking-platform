import { createElement, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Calendar,
  CheckCheck,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  Info,
  MapPin,
  Newspaper,
  Package,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useCustomerFeedback } from '../hooks/useCustomerFeedback';
import { useNotification } from '../../features/notifications/hooks/useNotification';
import { getEventBadge } from '../../features/notifications/utils/notificationHelper';

const REALTIME_ICONS = {
  AlertCircle,
  Bell,
  Calendar,
  CheckCheck,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  MapPin,
  Newspaper,
  Package,
  Sparkles,
};

const TOAST_ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

function ActionToastItem({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast.autoHide || !toast.delay) return undefined;
    const timer = window.setTimeout(() => onDismiss(toast.id), toast.delay);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.autoHide, toast.delay, onDismiss]);

  const Icon = TOAST_ICONS[toast.variant] || Info;
  const isError = toast.variant === 'error';

  return (
    <section
      className={`cust-toast-card cust-toast-card--${toast.variant}`}
      role={isError ? 'alert' : 'status'}
      style={{ '--cust-toast-duration': `${toast.delay || 4000}ms` }}
    >
      <span className={`cust-toast-icon cust-toast-icon--${toast.variant}`} aria-hidden="true">
        <Icon size={18} />
      </span>
      <div className="cust-toast-main">
        <div className="cust-toast-head">
          {toast.title && <span className="cust-toast-title">{toast.title}</span>}
          <button
            type="button"
            className="cust-toast-close"
            aria-label="Đóng thông báo"
            onClick={() => onDismiss(toast.id)}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {toast.message && <div className="cust-toast-message">{toast.message}</div>}
      </div>
      {toast.autoHide && <span className="cust-toast-progress" aria-hidden="true" />}
    </section>
  );
}

/**
 * CustomerToastHost — Hợp nhất toàn bộ Toast thao tác và NotificationToast realtime (Socket.IO)
 * về 1 vị trí duy nhất (Top-Right, Mobile Top-Center, z-index: var(--cust-z-toast) = 1200).
 */
function CustomerToastHost() {
  const { toasts, dismissToast } = useCustomerFeedback();
  const { incomingToast, clearIncomingToast, markAsRead } = useNotification();

  useEffect(() => {
    if (!incomingToast) return undefined;
    const timer = window.setTimeout(clearIncomingToast, 4000);
    return () => window.clearTimeout(timer);
  }, [incomingToast, clearIncomingToast]);

  if (toasts.length === 0 && !incomingToast) return null;

  const realtimeTarget = incomingToast?.link?.startsWith('/')
    ? incomingToast.link
    : '/ho-so-ca-nhan?tab=notifications';
  const realtimeBadge = incomingToast ? getEventBadge(incomingToast.eventType) : null;
  const realtimeIconComponent = (realtimeBadge && REALTIME_ICONS[realtimeBadge.iconName]) || Bell;

  return (
    <div className="cust-toast-host" aria-live="polite" aria-atomic="true">
      {incomingToast && (
        <section
          className="cust-toast-card"
          role="status"
          style={{ '--cust-toast-duration': '4000ms' }}
        >
          <span
            className="cust-toast-icon cust-toast-icon--realtime"
            style={
              realtimeBadge
                ? { color: realtimeBadge.color, backgroundColor: realtimeBadge.bg }
                : undefined
            }
            aria-hidden="true"
          >
            {createElement(realtimeIconComponent, { size: 18 })}
          </span>
          <div className="cust-toast-main">
            <div className="cust-toast-head">
              <span className="cust-toast-kicker">Cập nhật mới</span>
              <span className="cust-toast-time">Vừa xong</span>
              <button
                type="button"
                className="cust-toast-close"
                aria-label="Đóng thông báo"
                onClick={clearIncomingToast}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <Link
              to={realtimeTarget}
              className="cust-toast-link"
              onClick={() => {
                if (incomingToast._id) markAsRead(incomingToast._id);
                clearIncomingToast();
              }}
            >
              <strong className="cust-toast-title">
                {incomingToast.title || 'Bạn có cập nhật mới'}
              </strong>
              {incomingToast.body && (
                <span className="cust-toast-message line-clamp-2">{incomingToast.body}</span>
              )}
              <span className="cust-toast-action">
                Xem chi tiết <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </Link>
          </div>
          <span className="cust-toast-progress" aria-hidden="true" />
        </section>
      )}

      {toasts.map((toast) => (
        <ActionToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
}

export default CustomerToastHost;
