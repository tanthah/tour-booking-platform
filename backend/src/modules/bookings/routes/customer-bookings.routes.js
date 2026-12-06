const express = require('express');
const router = express.Router();
const customerBookingsController = require('../controllers/customer-bookings.controller');
const refundController = require('../../order/refund.controller');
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

// Lịch sử hoàn tiền của một đơn (sẽ tách sang Phase 24)
router.get('/:id/refunds', authenticate, getOrderByIdValidation, validate, refundController.getOrderRefunds);

// Xem nhật ký xử lý của đơn (kiểm soát IDOR & ẩn STAFF_NOTE với khách)
router.get('/:id/logs', authenticate, getOrderByIdValidation, validate, customerBookingsController.getOrderLogs);

// Chi tiết đơn hàng
router.get('/:id', authenticate, getOrderByIdValidation, validate, customerBookingsController.getOrderDetail);

// Khách tự hủy đơn
router.patch('/:id/cancel', authenticate, cancelOrderValidation, validate, customerBookingsController.cancelOrder);

module.exports = router;
