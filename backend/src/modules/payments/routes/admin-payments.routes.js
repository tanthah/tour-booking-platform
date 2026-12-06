const express = require('express');
const router = express.Router();
const adminPaymentsController = require('../controllers/admin-payments.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  listAdminPaymentsValidation,
  paymentIdParamValidation,
  processRefundValidation,
} = require('../validations/payments.validation');

router.use(authenticate, requireStaffOrAdmin);

// 1. Danh sách giao dịch thanh toán (Admin / Staff có payment.view)
router.get(
  '/',
  requirePermission(PERMISSIONS.PAYMENT_VIEW),
  listAdminPaymentsValidation,
  validate,
  adminPaymentsController.listPayments
);

// 2. Thực hiện hoàn tiền ZaloPay khi đơn hủy (HEAD_ONLY opt-in refund.process hoặc Admin)
router.post(
  '/refunds/:cancellationId',
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  processRefundValidation,
  validate,
  adminPaymentsController.processRefund
);

// 3. Chi tiết giao dịch thanh toán
router.get(
  '/:id',
  requirePermission(PERMISSIONS.PAYMENT_VIEW),
  paymentIdParamValidation,
  validate,
  adminPaymentsController.getPaymentDetail
);

// 4. Đồng bộ trạng thái giao dịch trực tiếp từ ZaloPay Query API
router.post(
  '/:id/sync',
  requirePermission(PERMISSIONS.PAYMENT_VIEW),
  paymentIdParamValidation,
  validate,
  adminPaymentsController.syncPaymentStatus
);

module.exports = router;
