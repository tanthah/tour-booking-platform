const express = require('express');
const router = express.Router();

const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const { validateDashboardQuery } = require('../validations/dashboard.validation');
const adminDashboardController = require('../controllers/admin-dashboard.controller');

// Mọi API Dashboard bắt buộc xác thực JWT + vai trò quản trị/nhân viên (Default-Deny)
router.use(authenticate, requireStaffOrAdmin);

// Thống kê tổng quan: yêu cầu quyền dashboard.view (doanh thu bên trong chỉ trả nếu có thêm dashboard.revenue)
router.get(
  '/summary',
  requirePermission(PERMISSIONS.DASHBOARD_VIEW),
  validateDashboardQuery,
  validate,
  adminDashboardController.getSummary
);

// Biểu đồ & số liệu doanh thu: yêu cầu quyền dashboard.revenue (mặc định trả 403 nếu thiếu)
router.get(
  '/revenue',
  requirePermission(PERMISSIONS.DASHBOARD_REVENUE),
  validateDashboardQuery,
  validate,
  adminDashboardController.getRevenueChart
);

// Alias tương thích bảng ánh xạ Phase 4
router.get(
  '/revenue-chart',
  requirePermission(PERMISSIONS.DASHBOARD_REVENUE),
  validateDashboardQuery,
  validate,
  adminDashboardController.getRevenueChart
);

module.exports = router;
