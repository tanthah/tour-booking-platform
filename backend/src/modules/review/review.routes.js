const express = require('express');
const router = express.Router();
const reviewController = require('./review.controller');
const { authenticate } = require('../authorization/middlewares/authenticate');
const requirePermission = require('../authorization/middlewares/requirePermission');
const { PERMISSIONS } = require('../authorization/constants/permissionCodes');
const { upload } = require('../../middlewares/upload.middleware');
const { createRateLimiter } = require('../../middlewares/rateLimit.middleware');
const {
  getPublicReviewsValidation,
  getReviewsValidation,
  checkEligibilityValidation,
  createReviewValidation,
  uploadReviewImagesValidation,
  updateReviewStatusValidation,
  replyReviewValidation,
} = require('./review.validation');

const MAX_REVIEW_IMAGES = 5;

const createReviewLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Bạn đã gửi quá nhiều đánh giá trong thời gian ngắn. Vui lòng thử lại sau ít phút.',
});

// Cho phép POST /api/reviews nhận cả JSON truyền thống lẫn multipart/form-data đính kèm ảnh
const optionalReviewUpload = (req, res, next) => {
  if (req.is('multipart/form-data')) {
    return upload.array('images', MAX_REVIEW_IMAGES)(req, res, next);
  }
  return next();
};

// ========== ADMIN ROUTES ==========
router.get('/admin', authenticate, requirePermission(PERMISSIONS.REVIEW_MANAGE), reviewController.getAdminReviews);
router.patch(
  '/admin/:id/status',
  authenticate,
  requirePermission(PERMISSIONS.REVIEW_MANAGE),
  updateReviewStatusValidation,
  reviewController.updateReviewStatus
);
router.patch(
  '/admin/:id/reply',
  authenticate,
  requirePermission(PERMISSIONS.REVIEW_MANAGE),
  replyReviewValidation,
  reviewController.replyToReview
);

// ========== PUBLIC & CUSTOMER ROUTES ==========

// Lấy danh sách đánh giá công khai (Trang chủ & Trang /reviews)
router.get('/public', getPublicReviewsValidation, reviewController.getLatestPublicReviews);

// Lấy danh sách đánh giá của Tour (Public)
router.get('/tour/:tourId', getReviewsValidation, reviewController.getTourReviews);

// Kiểm tra điều kiện đánh giá của User cho 1 Tour (Yêu cầu đăng nhập)
router.get(
  '/eligibility/:tourId',
  authenticate,
  checkEligibilityValidation,
  reviewController.checkEligibility
);

// Lấy danh sách các đơn hàng/tour mà User đã đánh giá (Yêu cầu đăng nhập)
router.get('/my-reviewed-keys', authenticate, reviewController.getMyReviewedKeys);

// Upload ảnh đánh giá riêng vào tour-booking/reviews (kiểm tra đủ điều kiện đơn COMPLETED trước khi tải)
router.post(
  '/upload-images',
  authenticate,
  createReviewLimiter,
  upload.array('images', MAX_REVIEW_IMAGES),
  uploadReviewImagesValidation,
  reviewController.uploadReviewImages
);

// Gửi đánh giá cho Tour (hỗ trợ cả JSON và multipart/form-data kèm tối đa 5 ảnh)
router.post(
  '/',
  authenticate,
  createReviewLimiter,
  optionalReviewUpload,
  createReviewValidation,
  reviewController.createReview
);

module.exports = router;
