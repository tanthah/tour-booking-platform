import { Bell, CheckCheck } from 'lucide-react';
import { formatDateTimeVN } from '../constants/journeyConstants';
import StatusBadge from '../../../shared/components/StatusBadge';

function JourneyNotifications({ notifications = [], onMarkRead, onMarkAllRead }) {
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="cust-card p-3 p-md-4">
      <div className="d-flex justify-content-between align-items-center mb-3 gap-2">
        <div className="d-flex align-items-center gap-2">
          <Bell size={18} color="var(--cust-primary)" aria-hidden="true" />
          <h3 className="mb-0 fw-bold" style={{ fontSize: '1rem', color: 'var(--cust-text)' }}>
            Thông báo hành trình
          </h3>
          {unreadCount > 0 && (
            <StatusBadge tone="danger">{unreadCount} mới</StatusBadge>
          )}
        </div>
        {unreadCount > 0 && onMarkAllRead && (
          <button
            type="button"
            className="btn btn-sm btn-link text-decoration-none p-0 d-inline-flex align-items-center gap-1"
            style={{ color: 'var(--cust-primary-text)', fontSize: '0.8rem', fontWeight: 600 }}
            onClick={onMarkAllRead}
          >
            <CheckCheck size={14} aria-hidden="true" /> Đánh dấu đã đọc
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="text-muted text-center py-3" style={{ fontSize: '0.85rem' }}>
          Chưa có cập nhật mới nào cho hành trình này.
        </div>
      ) : (
        <div style={{ maxHeight: '300px', overflowY: 'auto' }} className="d-flex flex-column gap-2">
          {notifications.map((notif) => (
            <div
              key={notif._id || `${notif.title}-${notif.created_at}`}
              onClick={() => !notif.is_read && notif._id && onMarkRead && onMarkRead(notif._id)}
              className="p-2 px-3 rounded-3"
              style={{
                backgroundColor: notif.is_read ? 'var(--cust-bg-page)' : 'var(--cust-primary-soft)',
                border: notif.is_read ? '1px solid var(--cust-border)' : '1px solid var(--cust-primary-border)',
                cursor: notif.is_read ? 'default' : 'pointer',
              }}
            >
              <div className="d-flex justify-content-between align-items-start gap-2">
                <div className="fw-bold" style={{ fontSize: '0.85rem', color: 'var(--cust-text)' }}>
                  {notif.title}
                </div>
                <span className="text-muted tabular-nums" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                  {formatDateTimeVN(notif.created_at)}
                </span>
              </div>
              <div className="text-secondary mt-1" style={{ fontSize: '0.8125rem' }}>
                {notif.message}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default JourneyNotifications;

