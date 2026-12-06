import axiosAdmin from '../../../shared/lib/api-client';

/**
 * Lấy thống kê tổng quan Dashboard (yêu cầu quyền dashboard.view;
 * số liệu doanh thu chỉ được backend trả khi tài khoản có thêm dashboard.revenue).
 */
export function getDashboardSummary(params = {}) {
  return axiosAdmin.get('/admin/dashboard/summary', { params });
}

/**
 * Lấy chuỗi dữ liệu biểu đồ doanh thu theo ngày/tháng (yêu cầu quyền dashboard.revenue).
 */
export function getDashboardRevenue(params = {}) {
  return axiosAdmin.get('/admin/dashboard/revenue', { params });
}

const dashboardApi = {
  getDashboardSummary,
  getDashboardRevenue,
};

export default dashboardApi;
