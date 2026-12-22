import { createContext, useState, useEffect, useCallback, useRef } from 'react';
import axiosAdmin from '../shared/lib/api-client';
import { AdminNotificationProvider } from '../features/notifications/context/AdminNotificationContext';
import { AdminFeedbackProvider } from '../shared/context/AdminFeedbackContext';
import {
  getAdminToken,
  getAdminUser,
  setAdminUser,
  clearAdminSession,
} from '../shared/constants/storageKeys';

export const AuthContext = createContext(null);

const FORCE_REFRESH_COOLDOWN_MS = 3000;

function sortedPermsKey(perms) {
  if (!Array.isArray(perms)) return '';
  return [...perms].sort().join('|');
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getAdminUser());
  const [loading, setLoading] = useState(() => Boolean(getAdminToken()));
  const [permissionNotice, setPermissionNotice] = useState(null);
  const prevPermsKeyRef = useRef(sortedPermsKey(getAdminUser()?.permissions));
  const initialSyncedRef = useRef(false);
  const inFlightRefreshRef = useRef(null);
  const lastForceRefreshAtRef = useRef(0);

  // Đăng xuất quản trị: chỉ xóa phiên tourgo_admin_*, tuyệt đối không làm rớt phiên Khách hàng (CRIT-02)
  const logout = useCallback(() => {
    clearAdminSession();
    initialSyncedRef.current = false;
    setUser(null);
    window.location.href = '/admin/login';
  }, []);

  const updateLocalUser = useCallback((nextUser) => {
    if (!nextUser) return;
    setAdminUser(nextUser);
    prevPermsKeyRef.current = sortedPermsKey(nextUser.permissions);
    setUser(nextUser);
  }, []);

  const refreshAuth = useCallback(async ({ silent = true } = {}) => {
    const token = getAdminToken();
    if (!token) {
      initialSyncedRef.current = false;
      setUser(null);
      setLoading(false);
      return null;
    }

    if (inFlightRefreshRef.current) {
      return inFlightRefreshRef.current;
    }

    // Chỉ bật trạng thái loading chặn màn hình trong lần đồng bộ đầu tiên để tránh unmount/remount trang đang mở
    if (!silent && !initialSyncedRef.current) {
      setLoading(true);
    }

    const requestPromise = (async () => {
      try {
        const res = await axiosAdmin.get('/auth/me');
        const freshUser = res?.data;
        if (freshUser) {
          const nextKey = sortedPermsKey(freshUser.permissions);
          if (initialSyncedRef.current && nextKey !== prevPermsKeyRef.current) {
            setPermissionNotice('Quyền truy cập của bạn vừa được thay đổi. Giao diện đã tự động cập nhật.');
          }
          prevPermsKeyRef.current = nextKey;
          initialSyncedRef.current = true;
          setAdminUser(freshUser);
          setUser(freshUser);
          return freshUser;
        }
        return null;
      } catch {
        return null;
      } finally {
        inFlightRefreshRef.current = null;
        setLoading(false);
      }
    })();

    inFlightRefreshRef.current = requestPromise;
    return requestPromise;
  }, []);

  // 1. Gọi /auth/me ngay khi vào khu vực /admin
  useEffect(() => {
    refreshAuth({ silent: false });
  }, [refreshAuth]);

  // 2. Đồng bộ lại khi tab được focus hoặc visible (FR-UI-06)
  useEffect(() => {
    const handleFocus = () => {
      refreshAuth({ silent: true });
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshAuth({ silent: true });
      }
    };
    const handleForceRefresh = () => {
      const now = Date.now();
      if (now - lastForceRefreshAtRef.current < FORCE_REFRESH_COOLDOWN_MS) {
        return;
      }
      lastForceRefreshAtRef.current = now;
      refreshAuth({ silent: true });
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('tourgo:refresh-auth', handleForceRefresh);

    // 3. Đồng bộ định kỳ mỗi 60 giây (FR-UI-06, TC-20)
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshAuth({ silent: true });
      }
    }, 60000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('tourgo:refresh-auth', handleForceRefresh);
      window.clearInterval(intervalId);
    };
  }, [refreshAuth]);

  const dismissNotice = useCallback(() => setPermissionNotice(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        permissionNotice,
        dismissNotice,
        refreshAuth,
        updateLocalUser,
        logout,
      }}
    >
      <AdminNotificationProvider user={user}>
        <AdminFeedbackProvider>{children}</AdminFeedbackProvider>
      </AdminNotificationProvider>
    </AuthContext.Provider>
  );
}

export const AdminAuthProvider = AuthProvider;
export default AuthProvider;
