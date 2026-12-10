import { Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatRelativeTime } from '../../../../shared/utils/formatRelativeTime';
import { getAdminNotificationVisual } from '../utils/adminNotificationVisuals';

/**
 * NotificationList — Danh sách thông báo quản trị bên trong dropdown chuông Header Admin.
 * Dùng chung `getAdminNotificationVisual` & token `--admin-*` (không inline hex).
 */
function NotificationList({
  notifications = [],
  loading = false,
  onMarkRead,
  onDelete,
  onClose,
}) {
  const navigate = useNavigate();

  if (loading && notifications.length === 0) {
    return <div className="admin-noti-state">Đang tải thông báo...</div>;
  }

  if (notifications.length === 0) {
    return <div className="admin-noti-state">Chưa có thông báo quản trị nào.</div>;
  }

  const handleOpen = async (item) => {
    if (!item.isRead) {
      await onMarkRead?.(item._id);
    }
    onClose?.();
    const target = item.link?.startsWith('/') ? item.link : '/admin';
    navigate(target);
  };

  return (
    <div className="admin-noti-list">
      {notifications.map((item) => {
        const { Icon, tone } = getAdminNotificationVisual(item.eventType, item.metadata);
        return (
          <div
            key={item._id}
            className={`admin-noti-item ${item.isRead ? '' : 'is-unread'}`.trim()}
            onClick={() => handleOpen(item)}
          >
            <span className={`admin-noti-icon admin-noti-icon--${tone}`} aria-hidden="true">
              <Icon size={17} />
            </span>

            <div className="admin-noti-content">
              <div className="admin-noti-title">{item.title}</div>
              <div className="admin-noti-body">{item.body}</div>
              <div className="admin-noti-time">{formatRelativeTime(item.createdAt)}</div>
            </div>

            <div className="admin-noti-side">
              {!item.isRead && <span className="admin-noti-dot" title="Chưa đọc" />}
              <button
                type="button"
                title="Xóa thông báo"
                aria-label="Xóa thông báo"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete?.(item._id);
                }}
                className="admin-noti-delete"
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default NotificationList;
