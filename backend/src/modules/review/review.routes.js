const express = require('express');
const router = express.Router();
const reviewController = require('./review.controller');
const { authenticate, authorize } = require('../../middlewares/auth.middleware');
const { createRateLimiter } = require('../../middlewares/rateLimit.middleware');
const {
  getPublicReviewsValidation,
  getReviewsValidation,
  checkEligibilityValidation,
  createReviewValidation,
  updateReviewStatusValidation,
  replyReviewValidation,
} = require('./review.validation');

const createReviewLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Bạn đã gửi quá nhiều đánh giá trong thời gian ngắn. Vui lòng thử lại sau ít phút.',
});

// ========== ADMIN ROUTES ==========
router.get('/admin', authenticate, authorize('ADMIN', 'STAFF'), reviewController.getAdminReviews);
router.patch(
  '/admin/:id/status',
  authenticate,
  authorize('ADMIN', 'STAFF'),
  updateReviewStatusValidation,
  reviewController.updateReviewStatus
);
router.patch(
  '/admin/:id/reply',
  authenticate,
  authorize('ADMIN', 'STAFF'),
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

// Gửi đánh giá cho Tour (Yêu cầu đăng nhập, rate limit & đã hoàn thành tour)
router.post(
  '/',
  authenticate,
  createReviewLimiter,
  createReviewValidation,
  reviewController.createReview
);

module.exports = router;

