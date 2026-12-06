const express = require('express');
const router = express.Router();
const adminBookingsController = require('../controllers/admin-bookings.controller');
const adminCancellationsController = require('../../cancellations/controllers/admin-cancellations.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  getOrderByIdValidation,
  updateOrderStatusValidation,
  resolveOverdueValidation,
  listOrdersQueryValidation,
} = require('../validations/bookings.validation');

router.use(authenticate, requireStaffOrAdmin);

// Danh sách tất cả đơn hàng
router.get(
  '/list',
  requirePermission(PERMISSIONS.BOOKING_VIEW),
  listOrdersQueryValidation,
  validate,
  adminBookingsController.getAllOrdersAdmin
);

// Alias tương thích ngược danh sách & xử lý hoàn tiền (ủy quyền sang module cancellations — Phase 24)
router.get(
  '/refunds',
  requirePermission(PERMISSIONS.REFUND_VIEW),
  adminCancellationsController.getAllRefundsAdmin
);
router.patch(
  '/refunds/:refundId/process',
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  adminCancellationsController.processRefund
);
router.patch(
  '/refunds/:refundId/complete',
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  adminCancellationsController.completeRefund
);
router.patch(
  '/refunds/:refundId/fail',
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  adminCancellationsController.failRefund
);

// Chi tiết 1 đơn hàng cho Admin
router.get(
  '/:id',
  requirePermission(PERMISSIONS.BOOKING_VIEW),
  getOrderByIdValidation,
  validate,
  adminBookingsController.getOrderDetailAdmin
);

// Nhật ký nội bộ đơn hàng cho Admin
router.get(
  '/:id/logs',
  requirePermission(PERMISSIONS.BOOKING_VIEW),
  getOrderByIdValidation,
  validate,
  adminBookingsController.getOrderLogsAdmin
);

// Xác nhận đặt cọc 30%
router.patch(
  '/:id/confirm-deposit',
  requirePermission(PERMISSIONS.BOOKING_MANAGE),
  getOrderByIdValidation,
  validate,
  adminBookingsController.confirmDeposit
);

// Công ty hủy tour & phê duyệt hoàn 100%
router.patch(
  '/:id/company-cancel',
  requirePermission(PERMISSIONS.REFUND_APPROVE),
  getOrderByIdValidation,
  validate,
  adminBookingsController.companyCancel
);

// Nhân viên xử lý đơn quá hạn (Gia hạn / Hủy / Xác nhận đủ tiền)
router.patch(
  '/:id/resolve',
  requirePermission([PERMISSIONS.BOOKING_MANAGE, PERMISSIONS.BOOKING_CANCEL_REVIEW]),
  resolveOverdueValidation,
  validate,
  adminBookingsController.resolveOverdue
);

// Nhân viên thêm ghi chú nội bộ
router.post(
  '/:id/notes',
  requirePermission(PERMISSIONS.BOOKING_MANAGE),
  getOrderByIdValidation,
  validate,
  adminBookingsController.addOrderNote
);

// Cập nhật trạng thái đơn thông thường
router.patch(
  '/:id',
  requirePermission(PERMISSIONS.BOOKING_MANAGE),
  updateOrderStatusValidation,
  validate,
  adminBookingsController.updateOrderStatus
);

module.exports = router;
