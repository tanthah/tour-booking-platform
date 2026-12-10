import axiosAdmin from '../../../shared/lib/api-client';

/**
 * API Client xác thực dành riêng cho hệ thống Quản trị (Admin / Staff).
 * Sử dụng axiosAdmin gắn `tourgo_admin_token` tách biệt hoàn toàn với phiên Khách hàng.
 */
const adminAuthApi = {
  login: (data) => axiosAdmin.post('/auth/login', data),
  getMe: () => axiosAdmin.get('/auth/me'),
  logout: () => axiosAdmin.post('/auth/logout'),
  changeFirstPassword: (data) => axiosAdmin.post('/auth/change-first-password', data),
  changePassword: (data) => axiosAdmin.post('/auth/change-password', data),
  verifyStaffInvite: (token) => axiosAdmin.get('/auth/staff-invite/verify', { params: { token } }),
  completeStaffInvite: (data) => axiosAdmin.post('/auth/staff-invite/complete', data),
};

export default adminAuthApi;
