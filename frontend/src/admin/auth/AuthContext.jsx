import { createContext, useState, useEffect, useCallback, useRef } from 'react';
import axiosAdmin from '../config/axiosAdmin';

export const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function sortedPermsKey(perms) {
  if (!Array.isArray(perms)) return '';
  return [...perms].sort().join('|');
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));
  const [permissionNotice, setPermissionNotice] = useState(null);
  const prevPermsKeyRef = useRef(sortedPermsKey(readStoredUser()?.permissions));
  const initialSyncedRef = useRef(false);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    window.location.href = '/';
  }, []);

  const updateLocalUser = useCallback((nextUser) => {
    if (!nextUser) return;
    localStorage.setItem('user', JSON.stringify(nextUser));
    prevPermsKeyRef.current = sortedPermsKey(nextUser.permissions);
    setUser(nextUser);
  }, []);

  const refreshAuth = useCallback(async ({ silent = true } = {}) => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    if (!silent) setLoading(true);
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
        localStorage.setItem('user', JSON.stringify(freshUser));
        setUser(freshUser);
        return freshUser;
      }
      return null;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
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
      refreshAuth({ silent: false });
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
      {children}
    </AuthContext.Provider>
  );
}
