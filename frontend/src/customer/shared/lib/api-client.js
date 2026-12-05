import axios from 'axios';
import env from '../../../config/env';
import { getCustomerToken, clearCustomerSession } from '../constants/storageKeys';

const apiClient = axios.create({
  baseURL: env.API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request Interceptor: Tự động đính kèm JWT Access Token của phân hệ Khách hàng (`tourgo_customer_token`)
apiClient.interceptors.request.use(
  (config) => {
    const token = getCustomerToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Xử lý dữ liệu trả về và bắt lỗi HTTP tập trung cho Khách hàng
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const response = error.response;

    // 401 Unauthorized: chỉ xóa phiên của Khách hàng, tuyệt đối không ảnh hưởng phiên Admin
    if (response && response.status === 401) {
      clearCustomerSession();
    }

    const errorData = response?.data || {
      success: false,
      message: 'Không thể kết nối đến server. Vui lòng thử lại.',
    };

    return Promise.reject(errorData);
  }
);

export default apiClient;
