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
    const errorData = response?.data || {
      success: false,
      message: 'Không thể kết nối đến server. Vui lòng thử lại.',
    };
    return Promise.reject(errorData);
  }
);

export default axiosAdmin;
