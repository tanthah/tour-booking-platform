const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const permissionService = require('../../authorization/services/permission.service');
const dashboardService = require('../services/dashboard.service');

/**
 * GET /api/admin/dashboard/summary (alias /api/v1/admin/dashboard/summary)
 * Trả về các chỉ số tổng quan (đơn hàng, khách hàng, tour; doanh thu chỉ trả khi có quyền `dashboard.revenue`).
 */
const getSummary = asyncHandler(async (req, res) => {
  const { from, to, preset } = req.query;
  const includeRevenue = await permissionService.hasPermission(
    req.user,
    PERMISSIONS.DASHBOARD_REVENUE
  );

  const summary = await dashboardService.getDashboardSummary({
    from,
    to,
    preset,
    includeRevenue,
  });

  return ApiResponse.success(res, 200, 'Lấy thống kê tổng quan thành công', summary);
});

/**
 * GET /api/admin/dashboard/revenue & /revenue-chart (alias /api/v1/admin/dashboard/...)
 * Yêu cầu bắt buộc quyền `dashboard.revenue` ở lớp route.
 */
const getRevenueChart = asyncHandler(async (req, res) => {
  const { from, to, preset, granularity } = req.query;
  const chartData = await dashboardService.getRevenueChart({
    from,
    to,
    preset,
    granularity,
  });

  return ApiResponse.success(res, 200, 'Lấy dữ liệu biểu đồ doanh thu thành công', chartData);
});

module.exports = {
  getSummary,
  getRevenueChart,
};
