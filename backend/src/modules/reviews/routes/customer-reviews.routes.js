const express = require('express');
const router = express.Router();
const reviewsController = require('../controllers/reviews.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { upload, uploadOptionalArray } = require('../../../infrastructure/storage/upload.middleware');
const { createRateLimiter } = require('../../../common/middlewares/rateLimit.middleware');
const {
  getPublicReviewsValidation,
  getReviewsValidation,
  checkEligibilityValidation,
  createReviewValidation,
  uploadReviewImagesValidation,
} = require('../validations/reviews.validation');

const MAX_REVIEW_IMAGES = 5;

const createReviewLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Bạn đã gửi quá nhiều đánh giá trong thời gian ngắn. Vui lòng thử lại sau ít phút.',
});

// Lấy danh sách đánh giá công khai (Trang chủ & Trang /reviews)
router.get('/public', getPublicReviewsValidation, validate, reviewsController.getLatestPublicReviews);

// Lấy danh sách đánh giá của Tour (Public)
router.get('/tour/:tourId', getReviewsValidation, validate, reviewsController.getTourReviews);

// Kiểm tra điều kiện đánh giá của User cho 1 Tour (Yêu cầu đăng nhập)
router.get(
  '/eligibility/:tourId',
  authenticate,
  checkEligibilityValidation,
  validate,
  reviewsController.checkEligibility
);

// Lấy danh sách các đơn hàng/tour mà User đã đánh giá (Yêu cầu đăng nhập)
router.get('/my-reviewed-keys', authenticate, reviewsController.getMyReviewedKeys);

// Upload ảnh đánh giá riêng vào tour-booking/reviews (kiểm tra đủ điều kiện đơn COMPLETED trước khi tải)
router.post(
  '/upload-images',
  authenticate,
  createReviewLimiter,
  upload.array('images', MAX_REVIEW_IMAGES),
  uploadReviewImagesValidation,
  validate,
  reviewsController.uploadReviewImages
);

// Gửi đánh giá cho Tour (hỗ trợ cả JSON và multipart/form-data kèm tối đa 5 ảnh)
router.post(
  '/',
  authenticate,
  createReviewLimiter,
  uploadOptionalArray('images', MAX_REVIEW_IMAGES),
  createReviewValidation,
  validate,
  reviewsController.createReview
);

module.exports = router;
