import axios from 'axios';
import env from '../../../config/env';
import { getAdminToken, clearAdminSession } from '../constants/storageKeys';

/**
 * Axios Client cho Admin Panel (`tourgo_admin_token`).
 * Tự động đính kèm JWT Token quản trị và xử lý lỗi 401 / 403 độc lập khỏi phiên Khách hàng (CRIT-02).
 */
const axiosAdmin = axios.create({
  baseURL: env.API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request Interceptor: Tự động đính kèm JWT Token từ tourgo_admin_token
axiosAdmin.interceptors.request.use(
  (config) => {
    const token = getAdminToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Unwrap data và xử lý lỗi HTTP tập trung
axiosAdmin.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const response = error.response;
    if (response && response.status === 401) {
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      if (!isLoginRequest) {
        clearAdminSession();
        if (window.location.pathname !== '/admin/login') {
          window.location.href = '/admin/login';
        }
      }
    }
    if (response && response.status === 403) {
      const code = response.data?.code;
      if (code === 'PASSWORD_CHANGE_REQUIRED' || code === 'PERMISSION_DENIED') {
        window.dispatchEvent(new Event('tourgo:refresh-auth'));
      }
    }
    const isCanceled = axios.isCancel(error) || error.code === 'ERR_CANCELED';
    const isTimeout = error.code === 'ECONNABORTED';
    const isNetworkError = !response && !isCanceled && !isTimeout;

    const basePayload =
      response?.data && typeof response.data === 'object'
        ? response.data
        : {
            success: false,
            message: isCanceled
              ? 'Yêu cầu đã được hủy.'
              : isTimeout
                ? 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.'
                : 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.',
          };

    const errorData = {
      ...basePayload,
      status: response?.status ?? null,
      axiosCode: error.code ?? null,
      isCanceled,
      isTimeout,
      isNetworkError,
    };
    return Promise.reject(errorData);
  }
);

export default axiosAdmin;
