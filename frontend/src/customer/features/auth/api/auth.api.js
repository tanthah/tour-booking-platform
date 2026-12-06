import axiosClient from '../../../shared/lib/api-client';

/**
 * API Client phân hệ Xác thực & Tài khoản Khách hàng (Customer Auth)
 */
const authApi = {
  register: (data) => axiosClient.post('/auth/register', data),
  verifyOtp: (data) => axiosClient.post('/auth/verify-otp', data),
  resendOtp: (data) => axiosClient.post('/auth/resend-otp', data),
  login: (data) => axiosClient.post('/auth/login', data),
  forgotPassword: (data) => axiosClient.post('/auth/forgot-password', data),
  resetPassword: (data) => axiosClient.post('/auth/reset-password', data),
  changePassword: (data) => axiosClient.post('/auth/change-password', data),
  getProfile: () => axiosClient.get('/auth/me'),
  updateProfile: (data) => axiosClient.patch('/auth/me', data),
  updateAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return axiosClient.patch('/auth/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  logout: () => axiosClient.post('/auth/logout'),
};

export default authApi;
