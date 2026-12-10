import { createElement, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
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
  XCircle,
} from 'lucide-react';
import { useCustomerFeedback } from '../hooks/useCustomerFeedback';
import { useNotification } from '../../features/notifications/hooks/useNotification';
import { getEventBadge } from '../../features/notifications/utils/notificationHelper';
import { SharedToastHost, useToastQueue } from '../../../shared/components/toast';
import { formatRelativeTime } from '../../../shared/utils/formatRelativeTime';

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

const ACTION_ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const CUSTOMER_EVENT_VARIANTS = {
  ORDER_CREATED: 'accent',
  PAYMENT_SUCCESS: 'success',
  REFUND_SUCCESS: 'success',
  PAYMENT_REMINDER: 'warning',
  MEETING_POINT_CHANGED: 'warning',
  CANCEL_REQUESTED: 'info',
  CANCEL_APPROVED: 'info',
  CANCEL_REJECTED: 'danger',
  DEPARTURE_CANCELLED: 'danger',
  ORDER_AUTO_CANCELLED: 'danger',
  DEPARTURE_REMINDER: 'accent',
  JOURNEY_UPDATED: 'accent',
  NEWS_PUBLISHED: 'accent',
  CARD_PUBLISHED: 'accent',
};

/**
 * CustomerToastHost — Wrapper mỏng kết nối CustomerFeedbackContext + NotificationContext
 * vào SharedToastHost & useToastQueue dùng chung (maxStack = 4, realtime = 4500ms).
 */
function CustomerToastHost() {
  const { toasts, dismissToast: dismissActionToast } = useCustomerFeedback();
  const { incomingToast, clearIncomingToast, markAsRead } = useNotification();
  const navigate = useNavigate();

  const {
    items,
    enqueueToast,
    dismissToast,
    dismissToastSilent,
    pauseToast,
    resumeToast,
  } = useToastQueue({
    maxStack: 4,
    onBurstSummaryClick: () => navigate('/ho-so-ca-nhan?tab=notifications'),
  });

  const syncedActionIdsRef = useRef(new Set());

  // Đồng bộ action toasts từ CustomerFeedbackContext (ánh xạ error -> danger)
  useEffect(() => {
    const activeIds = new Set(toasts.map((t) => t.id));

    for (const oldId of syncedActionIdsRef.current) {
      if (!activeIds.has(oldId)) {
        dismissToastSilent(oldId);
        syncedActionIdsRef.current.delete(oldId);
      }
    }

    for (const toast of toasts) {
      if (syncedActionIdsRef.current.has(toast.id)) continue;
      syncedActionIdsRef.current.add(toast.id);
      const IconComponent = ACTION_ICONS[toast.variant] || Info;
      const mappedVariant = toast.variant === 'error' ? 'danger' : (toast.variant || 'info');

      enqueueToast({
        id: toast.id,
        source: 'action',
        variant: mappedVariant,
        title: toast.title,
        message: toast.message,
        icon: createElement(IconComponent, { size: 18 }),
        duration: toast.autoHide ? (toast.delay || 4000) : 0,
        onDismiss: () => {
          syncedActionIdsRef.current.delete(toast.id);
          dismissActionToast(toast.id);
        },
        onExpire: () => {
          syncedActionIdsRef.current.delete(toast.id);
          dismissActionToast(toast.id);
        },
      });
    }
  }, [toasts, enqueueToast, dismissToastSilent, dismissActionToast]);

  // Đẩy realtime incomingToast vào queue rồi xóa ngay khỏi Context (không giữ timer ở Host/Context)
  useEffect(() => {
    if (!incomingToast) return;

    const toastId = incomingToast._id || `cust-rt-${Date.now()}`;
    const badge = getEventBadge(incomingToast.eventType);
    const IconComponent = (badge && REALTIME_ICONS[badge.iconName]) || Bell;
    const variant = CUSTOMER_EVENT_VARIANTS[incomingToast.eventType] || 'accent';
    const target = incomingToast.link?.startsWith('/')
      ? incomingToast.link
      : '/ho-so-ca-nhan?tab=notifications';

    enqueueToast({
      id: toastId,
      dedupeKey: incomingToast._id || undefined,
      source: 'realtime',
      variant,
      badgeLabel: badge?.label || 'Cập nhật mới',
      title: incomingToast.title || 'Bạn có cập nhật mới',
      message: incomingToast.body || '',
      timeText: formatRelativeTime(incomingToast.createdAt),
      icon: createElement(IconComponent, { size: 18 }),
      actionLabel: 'Xem chi tiết',
      duration: 4500,
      onClick: () => {
        if (incomingToast._id) {
          markAsRead(incomingToast._id);
        }
        dismissToastSilent(toastId);
        navigate(target);
      },
    });

    clearIncomingToast();
  }, [incomingToast, clearIncomingToast, enqueueToast, markAsRead, dismissToastSilent, navigate]);

  return (
    <SharedToastHost
      items={items}
      onDismiss={dismissToast}
      onPause={pauseToast}
      onResume={resumeToast}
      ariaLabel="Thông báo khách hàng"
    />
  );
}

export default CustomerToastHost;
