import {
  AlertTriangle,
  Bell,
  FileText,
  Package,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getAdminEventVisual(eventType) {
  switch (eventType) {
    case 'ADMIN_NEW_ORDER':
      return { Icon: Package, bg: '#fff7ed', color: '#ea580c' };
    case 'ADMIN_CANCEL_REQUEST':
    case 'ADMIN_CANCEL_PENDING_APPROVAL':
    case 'ADMIN_REFUND_FAILED':
    case 'ADMIN_DEPARTURE_ALERT':
      return { Icon: AlertTriangle, bg: '#fef2f2', color: '#dc2626' };
    case 'ADMIN_ARTICLE_REVIEW':
    case 'ADMIN_ARTICLE_RESULT':
      return { Icon: FileText, bg: '#eff6ff', color: '#2563eb' };
    case 'ADMIN_CARD_REVIEW':
    case 'ADMIN_CARD_RESULT':
      return { Icon: Sparkles, bg: '#faf5ff', color: '#9333ea' };
    case 'ADMIN_NEW_EMPLOYEE':
      return { Icon: UserPlus, bg: '#ecfdf5', color: '#059669' };
    case 'ADMIN_PERMISSION_CHANGED':
      return { Icon: ShieldCheck, bg: '#f0f9ff', color: '#0284c7' };
    default:
      return { Icon: Bell, bg: '#f1f5f9', color: '#475569' };
  }
}

/**
 * NotificationList — Danh sách thông báo quản trị bên trong dropdown chuông Header Admin.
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
    return (
      <div style={{ padding: '24px 16px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
        Đang tải thông báo...
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div style={{ padding: '28px 16px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
        Chưa có thông báo quản trị nào.
      </div>
    );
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
    <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
      {notifications.map((item) => {
        const { Icon, bg, color } = getAdminEventVisual(item.eventType);
        return (
          <div
            key={item._id}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '12px 14px',
              borderBottom: '1px solid #f1f5f9',
              backgroundColor: item.isRead ? '#ffffff' : '#fff7ed',
              cursor: 'pointer',
              transition: 'background-color 0.15s ease',
            }}
            onClick={() => handleOpen(item)}
          >
            <span
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: bg,
                color,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Icon size={17} />
            </span>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: item.isRead ? 600 : 700,
                  color: '#0f172a',
                  lineHeight: 1.35,
                  marginBottom: '2px',
                }}
              >
                {item.title}
              </div>
              <div
                style={{
                  fontSize: '12px',
                  color: '#475569',
                  lineHeight: 1.4,
                  marginBottom: '4px',
                  wordBreak: 'break-word',
                }}
              >
                {item.body}
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                {formatRelativeTime(item.createdAt)}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              {!item.isRead && (
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: '#ea580c',
                    display: 'inline-block',
                  }}
                  title="Chưa đọc"
                />
              )}
              <button
                type="button"
                title="Xóa thông báo"
                aria-label="Xóa thông báo"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete?.(item._id);
                }}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'inline-flex',
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default NotificationList;
