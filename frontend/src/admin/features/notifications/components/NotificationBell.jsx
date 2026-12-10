import { useState, useEffect, useRef } from 'react';
import { Bell, CheckCheck, Volume2, VolumeX } from 'lucide-react';
import { useAdminNotification } from '../context/AdminNotificationContext';
import NotificationList from './NotificationList';
import {
  isNotificationSoundEnabled,
  setNotificationSoundEnabled,
} from '../../../../shared/components/toast';

/**
 * NotificationBell — Chuông thông báo realtime cho Admin / Staff trên Header quản trị (HIGH-06).
 * Chuẩn hóa 100% class CSS dùng token `--admin-*` (không inline hex), có nút bật/tắt âm thanh.
 */
function NotificationBell() {
  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useAdminNotification();

  const [open, setOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => isNotificationSoundEnabled('admin'));
  const containerRef = useRef(null);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => setNotificationSoundEnabled('admin', !prev));
  };

  useEffect(() => {
    if (!open) return undefined;
    fetchNotifications(1, 15);

    const handleOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, fetchNotifications]);

  return (
    <div ref={containerRef} className="admin-noti-wrapper">
      <button
        type="button"
        className="icon-btn admin-noti-trigger"
        title={`Thông báo quản trị${unreadCount > 0 ? ` (${unreadCount} chưa đọc)` : ''}`}
        aria-label={`Thông báo quản trị${unreadCount > 0 ? `, ${unreadCount} chưa đọc` : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
      >
        <Bell size={20} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="admin-noti-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Thông báo quản trị" className="admin-noti-dropdown">
          <div className="admin-noti-header">
            <div className="admin-noti-header-left">
              <strong className="admin-noti-header-title">Thông báo quản trị</strong>
              {unreadCount > 0 && (
                <span className="admin-noti-header-pill">{unreadCount} mới</span>
              )}
            </div>
            <div className="admin-noti-header-actions">
              <button
                type="button"
                className={`admin-noti-sound-btn ${soundEnabled ? 'is-enabled' : ''}`.trim()}
                title={soundEnabled ? 'Tắt âm thanh thông báo' : 'Bật âm thanh thông báo'}
                aria-label={soundEnabled ? 'Tắt âm thanh thông báo' : 'Bật âm thanh thông báo'}
                aria-pressed={soundEnabled}
                onClick={handleToggleSound}
              >
                {soundEnabled ? (
                  <Volume2 size={14} aria-hidden="true" />
                ) : (
                  <VolumeX size={14} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                disabled={unreadCount === 0}
                onClick={markAllAsRead}
                className="admin-noti-mark-all"
              >
                <CheckCheck size={14} aria-hidden="true" />
                <span>Đọc tất cả</span>
              </button>
            </div>
          </div>

          <NotificationList
            notifications={notifications}
            loading={loading}
            onMarkRead={markAsRead}
            onDelete={deleteNotification}
            onClose={() => setOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
