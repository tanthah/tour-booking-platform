const express = require('express');
const router = express.Router();
const adminEmailsController = require('../controllers/admin-emails.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { createRateLimiter } = require('../../../common/middlewares/rateLimit.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  previewRecipientsValidation,
  previewRenderValidation,
  sendTestValidation,
  createCampaignValidation,
  campaignIdParamValidation,
  paginationQueryValidation,
} = require('../validations/emails.validation');

const sendTestLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 5,
  message: 'Bạn đã gửi quá 5 email thử trong 5 phút. Vui lòng chờ một lát.',
  keyGenerator: (req) =>
    req.user?._id ? `email-test:${String(req.user._id)}` : `email-test-ip:${req.ip || 'unknown'}`,
});

// Toàn bộ route quản lý email yêu cầu đăng nhập tài khoản quản trị/nhân viên
router.use(authenticate, requireStaffOrAdmin);

// 1. Xem hạn mức gửi email trong ngày
router.get('/quota', requirePermission(PERMISSIONS.EMAIL_VIEW), adminEmailsController.getQuota);

// 2. Xem trước danh sách người nhận (manual | departure_filter)
router.post(
  '/preview-recipients',
  requirePermission(PERMISSIONS.EMAIL_SEND_MANUAL),
  previewRecipientsValidation,
  validate,
  adminEmailsController.previewRecipients
);

// 3. Xem trước HTML đã render với brand TourGo
router.post(
  '/preview-render',
  requirePermission(PERMISSIONS.EMAIL_SEND_MANUAL),
  previewRenderValidation,
  validate,
  adminEmailsController.previewRender
);

// 4. Gửi 1 email thử nghiệm có tiền tố [TEST]
router.post(
  '/send-test',
  requirePermission(PERMISSIONS.EMAIL_SEND_MANUAL),
  sendTestLimiter,
  sendTestValidation,
  validate,
  adminEmailsController.sendTest
);

// 5. Tạo chiến dịch email đưa vào hàng đợi MongoDB (kiểm tra thêm email.send_bulk nếu vượt ngưỡng)
router.post(
  '/campaigns',
  requirePermission(PERMISSIONS.EMAIL_SEND_MANUAL),
  createCampaignValidation,
  validate,
  adminEmailsController.createCampaign
);

// 6. Danh sách chiến dịch email
router.get(
  '/campaigns',
  requirePermission(PERMISSIONS.EMAIL_VIEW),
  paginationQueryValidation,
  validate,
  adminEmailsController.listCampaigns
);

// 7. Chi tiết 1 chiến dịch kèm log từng người nhận
router.get(
  '/campaigns/:id',
  requirePermission(PERMISSIONS.EMAIL_VIEW),
  campaignIdParamValidation,
  paginationQueryValidation,
  validate,
  adminEmailsController.getCampaignDetail
);

// 8. Hủy chiến dịch đang chờ gửi / đang xử lý / tạm dừng
router.post(
  '/campaigns/:id/cancel',
  requirePermission(PERMISSIONS.EMAIL_SEND_MANUAL),
  campaignIdParamValidation,
  validate,
  adminEmailsController.cancelCampaign
);

// 9. Sổ cái nhật ký gửi email toàn hệ thống (auto | manual_bulk | test)
router.get(
  '/logs',
  requirePermission(PERMISSIONS.EMAIL_VIEW),
  paginationQueryValidation,
  validate,
  adminEmailsController.listDeliveryLogs
);

// 10. Danh sách khách hàng đăng ký nhận bản tin từ Footer
router.get(
  '/subscribers',
  requirePermission(PERMISSIONS.EMAIL_VIEW),
  paginationQueryValidation,
  validate,
  adminEmailsController.listSubscribers
);

module.exports = router;
