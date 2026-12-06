const express = require('express');
const router = express.Router();
const adminCancellationsController = require('../controllers/admin-cancellations.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  cancellationIdParamValidation,
  refundIdParamValidation,
  listCancellationsValidation,
  listRefundsValidation,
  reviewCancellationValidation,
  approveCancellationValidation,
  rejectCancellationValidation,
  completeRefundValidation,
  failRefundValidation,
} = require('../validations/cancellations.validation');

router.use(authenticate, requireStaffOrAdmin);

// ============================================================
// QUẢN LÝ HOÀN TIỀN (Đặt trước /:id để tránh xung đột param)
// ============================================================
router.get(
  '/refunds',
  requirePermission(PERMISSIONS.REFUND_VIEW),
  listRefundsValidation,
  validate,
  adminCancellationsController.getAllRefundsAdmin
);

router.patch(
  '/refunds/:refundId/process',
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  refundIdParamValidation,
  validate,
  adminCancellationsController.processRefund
);

router.patch(
  '/refunds/:refundId/complete',
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  completeRefundValidation,
  validate,
  adminCancellationsController.completeRefund
);

router.patch(
  '/refunds/:refundId/fail',
  requirePermission(PERMISSIONS.REFUND_PROCESS),
  failRefundValidation,
  validate,
  adminCancellationsController.failRefund
);

// ============================================================
// QUY TRÌNH HỦY TOUR 2 BƯỚC (Q3 — HIGH-03, II.5 #3–7)
// ============================================================
router.get(
  '/',
  requirePermission([
    PERMISSIONS.BOOKING_CANCEL_REVIEW,
    PERMISSIONS.REFUND_VIEW,
    PERMISSIONS.REFUND_APPROVE,
  ]),
  listCancellationsValidation,
  validate,
  adminCancellationsController.listCancellations
);

router.get(
  '/:id',
  requirePermission([
    PERMISSIONS.BOOKING_CANCEL_REVIEW,
    PERMISSIONS.REFUND_VIEW,
    PERMISSIONS.REFUND_APPROVE,
  ]),
  cancellationIdParamValidation,
  validate,
  adminCancellationsController.getCancellationDetail
);

// Bước 1: Nhân viên tiếp nhận & kiểm tra yêu cầu hủy
router.patch(
  '/:id/review',
  requirePermission(PERMISSIONS.BOOKING_CANCEL_REVIEW),
  reviewCancellationValidation,
  validate,
  adminCancellationsController.reviewCancellation
);

// Bước 2: Admin / Trưởng phòng phê duyệt hoặc từ chối
router.patch(
  '/:id/approve',
  requirePermission(PERMISSIONS.REFUND_APPROVE),
  approveCancellationValidation,
  validate,
  adminCancellationsController.approveCancellation
);

router.patch(
  '/:id/reject',
  requirePermission(PERMISSIONS.REFUND_APPROVE),
  rejectCancellationValidation,
  validate,
  adminCancellationsController.rejectCancellation
);

module.exports = router;
