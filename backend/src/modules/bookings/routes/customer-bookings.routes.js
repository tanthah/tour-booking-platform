const express = require('express');
const router = express.Router();
const customerBookingsController = require('../controllers/customer-bookings.controller');
const customerCancellationsController = require('../../cancellations/controllers/customer-cancellations.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const {
  checkoutValidation,
  getOrderByIdValidation,
  cancelOrderValidation,
  listOrdersQueryValidation,
} = require('../validations/bookings.validation');

// Checkout (1 tour / đơn theo Q2 / HIGH-02)
router.post('/', authenticate, checkoutValidation, validate, customerBookingsController.checkout);

// Lịch sử đơn hàng của tôi
router.get('/', authenticate, listOrdersQueryValidation, validate, customerBookingsController.getMyOrders);

// Lịch sử hoàn tiền & yêu cầu hủy của một đơn (ủy quyền sang module cancellations — Phase 24)
router.get('/:id/refunds', authenticate, getOrderByIdValidation, validate, customerCancellationsController.getOrderRefunds);
router.get('/:id/cancellations', authenticate, getOrderByIdValidation, validate, customerCancellationsController.getOrderCancellations);

// Xem nhật ký xử lý của đơn (kiểm soát IDOR & ẩn STAFF_NOTE với khách)
router.get('/:id/logs', authenticate, getOrderByIdValidation, validate, customerBookingsController.getOrderLogs);

// Chi tiết đơn hàng
router.get('/:id', authenticate, getOrderByIdValidation, validate, customerBookingsController.getOrderDetail);

// Khách gửi yêu cầu hủy đơn (quy trình 2 bước — Phase 24, Q3)
router.patch('/:id/cancel', authenticate, cancelOrderValidation, validate, customerCancellationsController.requestCancelOrder);

module.exports = router;
