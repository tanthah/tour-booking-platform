import { useContext } from 'react';
import { Toast, ToastContainer } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useAdminFeedback } from '../hooks/useAdminFeedback';
import AdminNotificationContext from '../../features/notifications/context/AdminNotificationContext';

const TOAST_META = {
  success: { Icon: CheckCircle2, label: 'Thành công' },
  error: { Icon: XCircle, label: 'Lỗi' },
  warning: { Icon: AlertTriangle, label: 'Cảnh báo' },
  info: { Icon: Info, label: 'Thông báo' },
};

function AdminToastHost() {
  const { toasts, dismissToast } = useAdminFeedback();
  const notifCtx = useContext(AdminNotificationContext);
  const navigate = useNavigate();

  const incomingToast = notifCtx?.incomingToast || null;

  const handleRealtimeToastClick = async () => {
    if (!incomingToast || !notifCtx) return;
    if (incomingToast._id && !incomingToast.isRead) {
      await notifCtx.markAsRead(incomingToast._id);
    }
    const target = incomingToast.link?.startsWith('/') ? incomingToast.link : '/admin';
    notifCtx.clearIncomingToast();
    navigate(target);
  };

  if (toasts.length === 0 && !incomingToast) return null;

  return (
    <ToastContainer
      position="top-end"
      className="admin-root admin-toast-host"
    >
      {incomingToast && (
        <Toast
          show={true}
          onClose={() => notifCtx?.clearIncomingToast()}
          className="admin-toast admin-toast--realtime"
          onClick={handleRealtimeToastClick}
          role="status"
        >
          <Toast.Body className="admin-toast-body">
            <div className="admin-toast-icon admin-toast-icon--realtime" aria-hidden="true">
              <Bell size={18} />
            </div>
            <div className="admin-toast-content">
              <div className="admin-toast-kicker">Thông báo mới</div>
              <div className="admin-toast-title">{incomingToast.title}</div>
              {incomingToast.body && (
                <div className="admin-toast-message">{incomingToast.body}</div>
              )}
            </div>
            <button
              type="button"
              className="admin-toast-close"
              aria-label="Đóng thông báo"
              onClick={(e) => {
                e.stopPropagation();
                notifCtx?.clearIncomingToast();
              }}
            >
              <X size={15} />
            </button>
          </Toast.Body>
        </Toast>
      )}

      {toasts.map((toast) => {
        const meta = TOAST_META[toast.variant] || TOAST_META.info;
        const Icon = meta.Icon;
        return (
          <Toast
            key={toast.id}
            show={true}
            autohide={toast.autoHide}
            delay={toast.autoHide ? toast.delay : undefined}
            onClose={() => dismissToast(toast.id)}
            className={`admin-toast admin-toast--${toast.variant}`}
            role={toast.variant === 'error' ? 'alert' : 'status'}
          >
            <Toast.Body className="admin-toast-body">
              <div className={`admin-toast-icon admin-toast-icon--${toast.variant}`} aria-hidden="true">
                <Icon size={18} />
              </div>
              <div className="admin-toast-content">
                {toast.title && <div className="admin-toast-title">{toast.title}</div>}
                {toast.message && <div className="admin-toast-message">{toast.message}</div>}
              </div>
              <button
                type="button"
                className="admin-toast-close"
                aria-label="Đóng thông báo"
                onClick={() => dismissToast(toast.id)}
              >
                <X size={15} />
              </button>
            </Toast.Body>
          </Toast>
        );
      })}
    </ToastContainer>
  );
}

export default AdminToastHost;
