const express = require('express');
const router = express.Router();
const paymentController = require('./payment.controller');
const { authenticate } = require('../authorization/middlewares/authenticate');
const requirePermission = require('../authorization/middlewares/requirePermission');
const { PERMISSIONS } = require('../authorization/constants/permissionCodes');
const {
  createPaymentValidation,
  getPaymentStatusValidation,
  processRefundValidation,
} = require('./payment.validation');

// 1. Tạo giao dịch thanh toán ZaloPay (Customer)
router.post(
  '/zalopay/create',
  authenticate,
  createPaymentValidation,
  paymentController.createPayment
);

// 2. IPN Callback nhận từ ZaloPay Server (Công khai, không dùng JWT auth)
router.post('/zalopay/callback', paymentController.handleZaloPayCallback);

// 3. Kiểm tra trạng thái giao dịch & countdown QR (Customer / Staff có payment.view)
router.get(
  '/:paymentId/status',
  authenticate,
  getPaymentStatusValidation,
  paymentController.getPaymentStatus
);

// 4. Lịch sử các lần thanh toán theo đơn hàng (Customer / Staff có payment.view)
router.get('/order/:orderId', authenticate, paymentController.getPaymentsByOrder);

// 5. Thực hiện hoàn tiền ZaloPay khi đơn hủy (HEAD_ONLY opt-in refund.process hoặc Admin)
router.post(
  '/admin/refunds/:cancellationId',
  authenticate,
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  processRefundValidation,
  paymentController.processRefund
);

module.exports = router;
