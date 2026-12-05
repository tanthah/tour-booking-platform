import { useState, useEffect, useRef } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdminNotification } from '../context/AdminNotificationContext';
import NotificationList from './NotificationList';

/**
 * NotificationBell — Chuông thông báo realtime cho Admin / Staff trên Header quản trị (HIGH-06).
 */
function NotificationBell() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    incomingToast,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearIncomingToast,
  } = useAdminNotification();

  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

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

  const handleToastClick = async () => {
    if (!incomingToast) return;
    if (incomingToast._id && !incomingToast.isRead) {
      await markAsRead(incomingToast._id);
    }
    const target = incomingToast.link?.startsWith('/') ? incomingToast.link : '/admin';
    clearIncomingToast();
    navigate(target);
  };

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className="icon-btn"
        title={`Thông báo quản trị${unreadCount > 0 ? ` (${unreadCount} chưa đọc)` : ''}`}
        aria-label={`Thông báo quản trị${unreadCount > 0 ? `, ${unreadCount} chưa đọc` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        style={{ position: 'relative', color: '#334155' }}
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              borderRadius: '999px',
              backgroundColor: '#ef4444',
              color: '#ffffff',
              fontSize: '10px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #ffffff',
              lineHeight: 1,
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Thông báo quản trị"
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            right: 0,
            width: '380px',
            maxWidth: '92vw',
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 16px 40px rgba(15, 23, 42, 0.16)',
            zIndex: 1100,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 14px',
              borderBottom: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <strong style={{ fontSize: '14px', color: '#0f172a' }}>Thông báo quản trị</strong>
              {unreadCount > 0 && (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    backgroundColor: '#ffedd5',
                    color: '#c2410c',
                    padding: '2px 7px',
                    borderRadius: '999px',
                  }}
                >
                  {unreadCount} mới
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={unreadCount === 0}
              onClick={markAllAsRead}
              style={{
                border: 'none',
                background: 'transparent',
                color: unreadCount === 0 ? '#94a3b8' : '#2563eb',
                fontSize: '12px',
                fontWeight: 600,
                cursor: unreadCount === 0 ? 'default' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <CheckCheck size={14} />
              <span>Đọc tất cả</span>
            </button>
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

      {/* Toast realtime khi có thông báo quản trị mới */}
      {incomingToast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '76px',
            right: '20px',
            width: '340px',
            maxWidth: '90vw',
            backgroundColor: '#ffffff',
            border: '1px solid #fed7aa',
            borderLeft: '4px solid #ea580c',
            borderRadius: '10px',
            boxShadow: '0 12px 30px rgba(15, 23, 42, 0.16)',
            padding: '12px 14px',
            zIndex: 1200,
            cursor: 'pointer',
          }}
          onClick={handleToastClick}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' }}>
              Thông báo mới
            </span>
            <button
              type="button"
              aria-label="Đóng"
              onClick={(e) => {
                e.stopPropagation();
                clearIncomingToast();
              }}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'inline-flex',
              }}
            >
              <X size={15} />
            </button>
          </div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '2px' }}>
            {incomingToast.title}
          </div>
          <div style={{ fontSize: '12px', color: '#475569', lineHeight: 1.4 }}>
            {incomingToast.body}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
