import axios from 'axios';
import env from '../../config/env';

/**
 * Axios Client cho Admin Panel
 * Tự động đính kèm JWT Token và xử lý lỗi 401 / 403 chuẩn hóa
 */
const axiosAdmin = axios.create({
  baseURL: env.API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request Interceptor: Tự động đính kèm JWT Token từ localStorage
axiosAdmin.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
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
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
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
