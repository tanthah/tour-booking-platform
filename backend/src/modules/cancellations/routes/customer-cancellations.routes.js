const express = require('express');
const router = express.Router();
const customerCancellationsController = require('../controllers/customer-cancellations.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const {
  orderIdParamValidation,
  createCancelRequestValidation,
  listCancellationsValidation,
} = require('../validations/cancellations.validation');

// 1. Danh sách yêu cầu hủy tour của khách hàng hiện tại
router.get(
  '/',
  authenticate,
  listCancellationsValidation,
  validate,
  customerCancellationsController.getMyCancellations
);

// 2. Lấy lịch sử hoàn tiền của 1 đơn hàng
router.get(
  '/orders/:id/refunds',
  authenticate,
  orderIdParamValidation,
  validate,
  customerCancellationsController.getOrderRefunds
);

// 3. Lấy yêu cầu hủy + ước tính phí hủy + hoàn tiền của 1 đơn hàng
router.get(
  '/orders/:id',
  authenticate,
  orderIdParamValidation,
  validate,
  customerCancellationsController.getOrderCancellations
);

// 4. Khách gửi yêu cầu hủy tour (quy trình 2 bước — Q3)
router.post(
  '/orders/:id',
  authenticate,
  createCancelRequestValidation,
  validate,
  customerCancellationsController.requestCancelOrder
);

module.exports = router;
