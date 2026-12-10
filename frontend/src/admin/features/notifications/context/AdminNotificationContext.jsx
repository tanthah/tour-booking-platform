import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import adminNotificationsApi from '../api/notifications.api';
import settingsApi from '../../settings/api/settings.api';
import { getAdminToken } from '../../../shared/constants/storageKeys';
import {
  playNotificationSound,
  setCustomNotificationSoundUrl,
} from '../../../../shared/components/toast';

const AdminNotificationContext = createContext(null);

/**
 * AdminNotificationProvider — Quản lý kênh thông báo realtime cho Admin / Staff (HIGH-06).
 * Kết nối Socket.IO bằng `tourgo_admin_token` (join room `admin:{userId}`), nhận sự kiện `notification:new`.
 */
export function AdminNotificationProvider({ children, user }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [incomingToast, setIncomingToast] = useState(null);
  const socketRef = useRef(null);

  const fetchNotifications = useCallback(async (page = 1, limit = 15) => {
    const token = getAdminToken();
    if (!token || !user) return;
    setLoading(true);
    try {
      const res = await adminNotificationsApi.getNotifications({ page, limit });
      const data = res?.data || res;
      setNotifications(data?.notifications || []);
      if (typeof data?.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
      }
    } catch {
      // Bỏ qua lỗi mạng tạm thời
    } finally {
      setLoading(false);
    }
  }, [user]);

  const markAsRead = useCallback(async (id) => {
    try {
      await adminNotificationsApi.markAsRead(id);
      const target = notifications.find((n) => n._id === id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      if (!target || !target.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      return true;
    } catch {
      return false;
    }
  }, [notifications]);

  const markAllAsRead = useCallback(async () => {
    try {
      await adminNotificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      return true;
    } catch {
      return false;
    }
  }, []);

  const deleteNotification = useCallback(async (id) => {
    try {
      await adminNotificationsApi.deleteNotification(id);
      const target = notifications.find((n) => n._id === id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (target && !target.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      return true;
    } catch {
      return false;
    }
  }, [notifications]);

  const clearIncomingToast = useCallback(() => {
    setIncomingToast(null);
  }, []);

  useEffect(() => {
    const token = getAdminToken();
    if (!token || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return undefined;
    }

    let active = true;

    adminNotificationsApi
      .getNotifications({ page: 1, limit: 15 })
      .then((res) => {
        if (!active) return;
        const data = res?.data || res;
        setNotifications(data?.notifications || []);
        if (typeof data?.unreadCount === 'number') {
          setUnreadCount(data.unreadCount);
        }
      })
      .catch(() => {});

    settingsApi
      .getPublicSettings()
      .then((res) => {
        if (!active) return;
        const soundUrl = res?.data?.notification_sound_url || '';
        setCustomNotificationSoundUrl(soundUrl);
      })
      .catch(() => {});

    const socket = adminNotificationsApi.createSocket();
    if (!socket) return () => { active = false; };
    socketRef.current = socket;

    socket.on('notification:new', (newNotif) => {
      if (!active) return;
      setUnreadCount((prev) => prev + 1);
      setNotifications((prev) => [newNotif, ...prev]);
      setIncomingToast(newNotif);
      playNotificationSound('admin');
    });

    return () => {
      active = false;
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  const isAuthenticated = Boolean(user && getAdminToken());
  const value = {
    unreadCount: isAuthenticated ? unreadCount : 0,
    notifications: isAuthenticated ? notifications : [],
    loading,
    incomingToast: isAuthenticated ? incomingToast : null,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearIncomingToast,
  };

  return (
    <AdminNotificationContext.Provider value={value}>
      {children}
    </AdminNotificationContext.Provider>
  );
}

export function useAdminNotification() {
  const ctx = useContext(AdminNotificationContext);
  if (!ctx) {
    throw new Error('useAdminNotification phải được sử dụng bên trong AdminNotificationProvider');
  }
  return ctx;
}

export default AdminNotificationContext;
