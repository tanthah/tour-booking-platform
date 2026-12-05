import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  getMyNotifications,
  getUnreadCount as fetchUnreadCountApi,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification as deleteNotificationApi,
  createNotificationSocket,
} from '../api/notifications.api';
import { getCustomerToken } from '../../../shared/constants/storageKeys';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children, user }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [incomingToast, setIncomingToast] = useState(null);

  const socketRef = useRef(null);

  const refreshUnreadCount = useCallback(async () => {
    const token = getCustomerToken();
    if (!token || !user) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await fetchUnreadCountApi();
      const count = res?.data?.unreadCount ?? res?.unreadCount ?? 0;
      setUnreadCount(count);
    } catch {
      // Bỏ qua lỗi mạng tạm thời khi đồng bộ số chưa đọc
    }
  }, [user]);

  const fetchNotifications = useCallback(async (page = 1, limit = 20) => {
    const token = getCustomerToken();
    if (!token || !user) return;

    setLoading(true);
    try {
      const res = await getMyNotifications({ page, limit });
      const data = res?.data || res;
      setNotifications(data?.notifications || []);
      if (data?.pagination) {
        setPagination(data.pagination);
      }
      if (typeof data?.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
      }
    } catch {
      // Giữ nguyên state hiện tại nếu request tạm thời lỗi
    } finally {
      setLoading(false);
    }
  }, [user]);

  const markAsRead = useCallback(async (id) => {
    try {
      await markNotificationRead(id);
      const target = notifications.find((n) => n._id === id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      if (!target || !target.isRead) setUnreadCount((prev) => Math.max(0, prev - 1));
      return true;
    } catch {
      return false;
    }
  }, [notifications]);

  const markAllAsRead = useCallback(async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      return true;
    } catch {
      return false;
    }
  }, []);

  const deleteNotification = useCallback(async (id) => {
    try {
      await deleteNotificationApi(id);
      const target = notifications.find((n) => n._id === id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (target && !target.isRead) setUnreadCount((c) => Math.max(0, c - 1));
      return true;
    } catch {
      return false;
    }
  }, [notifications]);

  const clearIncomingToast = useCallback(() => {
    setIncomingToast(null);
  }, []);

  useEffect(() => {
    const token = getCustomerToken();
    if (!token || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return undefined;
    }

    let active = true;

    getMyNotifications({ page: 1, limit: 10 })
      .then((res) => {
        if (!active) return;
        const data = res?.data || res;
        setNotifications(data?.notifications || []);
        if (data?.pagination) setPagination(data.pagination);
        if (typeof data?.unreadCount === 'number') setUnreadCount(data.unreadCount);
      })
      .catch(() => {});

    const socket = createNotificationSocket();
    if (!socket) return () => { active = false; };
    socketRef.current = socket;

    socket.on('notification:new', (newNotif) => {
      if (!active) return;
      setUnreadCount((prev) => prev + 1);
      setNotifications((prev) => [newNotif, ...prev]);
      setIncomingToast(newNotif);

      try {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.volume = 0.4;
        audio.play().catch(() => {});
      } catch {
        // Trình duyệt có thể chặn autoplay
      }
    });

    return () => {
      active = false;
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  const isAuthenticated = Boolean(user && getCustomerToken());
  const value = {
    unreadCount: isAuthenticated ? unreadCount : 0,
    notifications: isAuthenticated ? notifications : [],
    pagination,
    loading,
    incomingToast: isAuthenticated ? incomingToast : null,
    refreshUnreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearIncomingToast,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification phải được sử dụng bên trong NotificationProvider');
  }
  return context;
};
