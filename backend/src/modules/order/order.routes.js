const express = require('express');
const router = express.Router();
const orderController = require('./order.controller');
const refundController = require('./refund.controller');
const { authenticate } = require('../../common/middlewares/auth.middleware');
const requirePermission = require('../../common/middlewares/permission.middleware');
const validate = require('../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../common/constants/permission-keys');
const {
  checkoutValidation,
  getOrderByIdValidation,
  updateOrderStatusValidation,
  cancelOrderValidation,
  resolveOverdueValidation,
  listOrdersQueryValidation,
} = require('./order.validation');

// ============ ADMIN REFUND & ORDER ROUTES (/api/orders/admin/...) ============
// Lưu ý: Đặt trước các route có param /:id để tránh trùng khớp route param

// Danh sách tất cả đơn hàng
router.get(
  '/admin/list',
  authenticate,
  requirePermission(PERMISSIONS.BOOKING_VIEW),
  listOrdersQueryValidation,
  orderController.getAllOrdersAdmin
);

// Danh sách tất cả yêu cầu hoàn tiền
router.get(
  '/admin/refunds',
  authenticate,
  requirePermission(PERMISSIONS.REFUND_VIEW),
  refundController.getAllRefundsAdmin
);

// Thao tác xử lý chi hoàn tiền (HEAD_ONLY opt-in hoặc Admin)
router.patch(
  '/admin/refunds/:refundId/process',
  authenticate,
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  refundController.processRefund
);
router.patch(
  '/admin/refunds/:refundId/complete',
  authenticate,
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  refundController.completeRefund
);
router.patch(
  '/admin/refunds/:refundId/fail',
  authenticate,
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  refundController.failRefund
);

// Xác nhận đặt cọc 30%
router.patch(
  '/admin/:id/confirm-deposit',
  authenticate,
  requirePermission(PERMISSIONS.BOOKING_MANAGE),
  getOrderByIdValidation,
  orderController.confirmDeposit
);

// Công ty hủy tour & phê duyệt hoàn 100%
router.patch(
  '/admin/:id/company-cancel',
  authenticate,
  requirePermission(PERMISSIONS.REFUND_APPROVE),
  getOrderByIdValidation,
  orderController.companyCancel
);

// Nhân viên xử lý đơn quá hạn (Gia hạn / Hủy / Xác nhận đủ tiền)
router.patch(
  '/admin/:id/resolve',
  authenticate,
  requirePermission([PERMISSIONS.BOOKING_MANAGE, PERMISSIONS.BOOKING_CANCEL_REVIEW]),
  resolveOverdueValidation,
  validate,
  orderController.resolveOverdue
);

// Nhân viên thêm ghi chú nội bộ
router.post(
  '/admin/:id/notes',
  authenticate,
  requirePermission(PERMISSIONS.BOOKING_MANAGE),
  getOrderByIdValidation,
  orderController.addOrderNote
);

// Cập nhật trạng thái đơn thông thường
router.patch(
  '/admin/:id',
  authenticate,
  requirePermission(PERMISSIONS.BOOKING_MANAGE),
  updateOrderStatusValidation,
  validate,
  orderController.updateOrderStatus
);

// ============ CUSTOMER / DETAIL ROUTES (/api/orders/...) ============

// Checkout
router.post('/', authenticate, checkoutValidation, validate, orderController.checkout);

// Lịch sử đơn hàng của tôi
router.get('/', authenticate, listOrdersQueryValidation, orderController.getMyOrders);

// Lịch sử hoàn tiền của một đơn
router.get('/:id/refunds', authenticate, getOrderByIdValidation, refundController.getOrderRefunds);

// Xem nhật ký xử lý của đơn (chủ đơn hoặc nhân viên có quyền booking.view — kiểm soát IDOR & ẩn STAFF_NOTE với khách)
router.get('/:id/logs', authenticate, getOrderByIdValidation, validate, orderController.getOrderLogs);

// Chi tiết đơn hàng
router.get('/:id', authenticate, getOrderByIdValidation, validate, orderController.getOrderDetail);

// Khách tự hủy đơn
router.patch('/:id/cancel', authenticate, cancelOrderValidation, validate, orderController.cancelOrder);

module.exports = router;
