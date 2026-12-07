import { useState, useCallback, useRef } from 'react';
import { CustomerFeedbackContext } from './feedbackContext';

const DEFAULT_DELAYS = {
  success: 4000,
  info: 4000,
  warning: 4000,
  error: 6000,
};

const MAX_TOASTS = 4;
const DEDUPE_WINDOW_MS = 1200;

export function CustomerFeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const idCounterRef = useRef(0);
  const lastAddedRef = useRef({ signature: '', at: 0 });
  const confirmResolverRef = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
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
      const id = `cust-toast-${now}-${idCounterRef.current}`;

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
      addToast({ variant: 'error', title: 'Không thể thực hiện', message, ...options }),
    [addToast]
  );

  const showWarning = useCallback(
    (message, options = {}) =>
      addToast({ variant: 'warning', title: 'Lưu ý', message, ...options }),
    [addToast]
  );

  const showInfo = useCallback(
    (message, options = {}) =>
      addToast({ variant: 'info', title: 'Thông báo', message, ...options }),
    [addToast]
  );

  const confirm = useCallback((options = {}) => {
    return new Promise((resolve) => {
      if (confirmResolverRef.current) {
        confirmResolverRef.current(false);
      }
      confirmResolverRef.current = resolve;
      setConfirmState({
        show: true,
        title: options.title || 'Xác nhận thao tác',
        description: options.description || '',
        confirmText: options.confirmText || 'Xác nhận',
        cancelText: options.cancelText || 'Hủy',
        variant: options.variant || 'danger',
      });
    });
  }, []);

  const resolveConfirm = useCallback((result) => {
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmState(null);
    if (resolver) resolver(Boolean(result));
  }, []);

  return (
    <CustomerFeedbackContext.Provider
      value={{
        toasts,
        addToast,
        dismissToast,
        clearToasts,
        showSuccess,
        showError,
        showWarning,
        showInfo,
        confirm,
        confirmState,
        resolveConfirm,
      }}
    >
      {children}
    </CustomerFeedbackContext.Provider>
  );
}

export default CustomerFeedbackProvider;
