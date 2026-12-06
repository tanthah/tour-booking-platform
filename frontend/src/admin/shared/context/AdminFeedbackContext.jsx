import { useState, useCallback, useRef } from 'react';
import { AdminFeedbackContext } from './feedbackContext';

const DEFAULT_DELAYS = {
  success: 3500,
  info: 4000,
  warning: 5000,
  error: 0, // Lỗi cần người dùng tự đóng để không bỏ sót thông tin xử lý
};

const MAX_TOASTS = 5;
const DEDUPE_WINDOW_MS = 1500;

export function AdminFeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idCounterRef = useRef(0);
  const lastAddedRef = useRef({ signature: '', at: 0 });

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const addToast = useCallback(
    ({ variant = 'info', title = '', message = '', delay, autoHide } = {}) => {
      const cleanMessage = typeof message === 'string' ? message.trim() : '';
      const cleanTitle = typeof title === 'string' ? title.trim() : '';
      if (!cleanMessage && !cleanTitle) return null;

      const now = Date.now();
      const signature = `${variant}|${cleanTitle}|${cleanMessage}`;
      if (
        lastAddedRef.current.signature === signature &&
        now - lastAddedRef.current.at < DEDUPE_WINDOW_MS
      ) {
        return null;
      }
      lastAddedRef.current = { signature, at: now };

      const resolvedDelay =
        typeof delay === 'number' ? delay : (DEFAULT_DELAYS[variant] ?? 4000);
      const resolvedAutoHide =
        typeof autoHide === 'boolean' ? autoHide : resolvedDelay > 0;

      idCounterRef.current += 1;
      const id = `admin-toast-${now}-${idCounterRef.current}`;

      setToasts((prev) => {
        const next = [
          ...prev,
          {
            id,
            variant,
            title: cleanTitle,
            message: cleanMessage,
            delay: resolvedDelay,
            autoHide: resolvedAutoHide,
          },
        ];
        return next.length > MAX_TOASTS ? next.slice(next.length - MAX_TOASTS) : next;
      });

      return id;
    },
    []
  );

  const showSuccess = useCallback(
    (message, options = {}) =>
      addToast({ variant: 'success', title: 'Thành công', message, ...options }),
    [addToast]
  );

  const showError = useCallback(
    (message, options = {}) =>
      addToast({ variant: 'error', title: 'Đã xảy ra lỗi', message, ...options }),
    [addToast]
  );

  const showWarning = useCallback(
    (message, options = {}) =>
      addToast({ variant: 'warning', title: 'Cảnh báo', message, ...options }),
    [addToast]
  );

  const showInfo = useCallback(
    (message, options = {}) =>
      addToast({ variant: 'info', title: 'Thông báo', message, ...options }),
    [addToast]
  );

  return (
    <AdminFeedbackContext.Provider
      value={{
        toasts,
        addToast,
        dismissToast,
        clearToasts,
        showSuccess,
        showError,
        showWarning,
        showInfo,
      }}
    >
      {children}
    </AdminFeedbackContext.Provider>
  );
}

export default AdminFeedbackProvider;
