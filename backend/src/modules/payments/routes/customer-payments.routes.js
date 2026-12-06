const express = require('express');
const router = express.Router();
const customerPaymentsController = require('../controllers/customer-payments.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const {
  createPaymentValidation,
  getPaymentStatusValidation,
  orderIdParamValidation,
} = require('../validations/payments.validation');

// 1. Tạo giao dịch thanh toán ZaloPay (Customer)
router.post(
  '/zalopay/create',
  authenticate,
  createPaymentValidation,
  validate,
  customerPaymentsController.createPayment
);

// 2. Lịch sử các lần thanh toán theo đơn hàng (Customer / Staff có payment.view)
router.get(
  '/order/:orderId',
  authenticate,
  orderIdParamValidation,
  validate,
  customerPaymentsController.getPaymentsByOrder
);

// 3. Kiểm tra trạng thái giao dịch & countdown QR (Customer / Staff có payment.view)
router.get(
  '/:paymentId/status',
  authenticate,
  getPaymentStatusValidation,
  validate,
  customerPaymentsController.getPaymentStatus
);

module.exports = router;
