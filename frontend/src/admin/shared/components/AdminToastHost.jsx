import { createElement, useContext, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { useAdminFeedback } from '../hooks/useAdminFeedback';
import AdminNotificationContext from '../../features/notifications/context/AdminNotificationContext';
import { getAdminNotificationVisual } from '../../features/notifications/utils/adminNotificationVisuals';
import { SharedToastHost, useToastQueue } from '../../../shared/components/toast';
import { formatRelativeTime } from '../../../shared/utils/formatRelativeTime';

const ACTION_ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

/**
 * AdminToastHost — Wrapper mỏng kết nối AdminFeedbackContext + AdminNotificationContext
 * vào SharedToastHost & useToastQueue dùng chung (maxStack = 5, lỗi thao tác duration = 0 không tự ẩn, realtime = 4500ms).
 */
function AdminToastHost() {
  const { toasts, dismissToast: dismissActionToast } = useAdminFeedback();
  const notifCtx = useContext(AdminNotificationContext);
  const navigate = useNavigate();

  const {
    items,
    enqueueToast,
    dismissToast,
    dismissToastSilent,
    pauseToast,
    resumeToast,
  } = useToastQueue({
    maxStack: 5,
    onBurstSummaryClick: () => navigate('/admin/dashboard'),
  });

  const syncedActionIdsRef = useRef(new Set());
  const incomingToast = notifCtx?.incomingToast || null;

  // Đồng bộ action toasts từ AdminFeedbackContext (giữ error: duration = 0 bền vững)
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

  // Đẩy realtime incomingToast vào queue rồi xóa ngay khỏi Context
  useEffect(() => {
    if (!incomingToast || !notifCtx) return;

    const toastId = incomingToast._id || `admin-rt-${Date.now()}`;
    const visual = getAdminNotificationVisual(incomingToast.eventType, incomingToast.metadata);
    const target = incomingToast.link?.startsWith('/') ? incomingToast.link : '/admin';

    enqueueToast({
      id: toastId,
      dedupeKey: incomingToast._id || undefined,
      source: 'realtime',
      variant: visual.variant,
      badgeLabel: visual.badgeLabel,
      title: incomingToast.title || 'Thông báo mới',
      message: incomingToast.body || '',
      timeText: formatRelativeTime(incomingToast.createdAt),
      icon: createElement(visual.Icon, { size: 18 }),
      actionLabel: 'Mở xem',
      duration: 4500,
      onClick: async () => {
        if (incomingToast._id && !incomingToast.isRead) {
          await notifCtx.markAsRead(incomingToast._id);
        }
        dismissToastSilent(toastId);
        navigate(target);
      },
    });

    notifCtx.clearIncomingToast();
  }, [incomingToast, notifCtx, enqueueToast, dismissToastSilent, navigate]);

  return (
    <SharedToastHost
      items={items}
      onDismiss={dismissToast}
      onPause={pauseToast}
      onResume={resumeToast}
      ariaLabel="Thông báo quản trị"
    />
  );
}

export default AdminToastHost;
