const reviewService = require('../services/review.service');
const reviewPublicService = require('../services/reviewPublic.service');
const reviewAdminService = require('../services/reviewAdmin.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

const getLatestPublicReviews = asyncHandler(async (req, res) => {
  const result = await reviewPublicService.getPublicReviews(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách đánh giá thành công', result);
});

/**
 * Controller: Lấy danh sách đánh giá của 1 Tour
 * GET /api/reviews/tour/:tourId
 */
const getTourReviews = asyncHandler(async (req, res) => {
  const result = await reviewService.getReviewsByTour(req.params.tourId, req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách đánh giá thành công', result);
});

/**
 * Controller: Kiểm tra điều kiện đánh giá của User cho 1 Tour
 * GET /api/reviews/eligibility/:tourId
 */
const checkEligibility = asyncHandler(async (req, res) => {
  const result = await reviewService.checkReviewEligibility(
    req.user._id,
    req.params.tourId,
    req.query.orderId || null
  );
  ApiResponse.success(res, 200, 'Kiểm tra điều kiện đánh giá thành công', result);
});

/**
 * Controller: Lấy danh sách khóa (orderId_tourId) mà User đã đánh giá
 * GET /api/reviews/my-reviewed-keys
 */
const getMyReviewedKeys = asyncHandler(async (req, res) => {
  const keys = await reviewService.getMyReviewedKeys(req.user._id);
  ApiResponse.success(res, 200, 'Lấy danh sách đơn đã đánh giá thành công', keys);
});

/**
 * Controller: Upload ảnh đính kèm đánh giá vào tour-booking/reviews
 * POST /api/reviews/upload-images
 */
const uploadReviewImages = asyncHandler(async (req, res) => {
  const uploaded = await reviewService.uploadReviewImages(req.user._id, req.body, req.files || []);
  ApiResponse.success(res, 200, 'Tải ảnh đánh giá thành công', uploaded);
});

/**
 * Controller: Tạo đánh giá mới (kèm ảnh nếu gửi multipart/form-data)
 * POST /api/reviews
 */
const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.user._id, req.body, req.files || []);
  ApiResponse.success(res, 201, 'Gửi đánh giá thành công', review);
});

/**
 * [Admin] Lấy danh sách tất cả đánh giá
 * GET /api/reviews/admin
 */
const getAdminReviews = asyncHandler(async (req, res) => {
  const result = await reviewAdminService.getAdminReviews(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách đánh giá quản trị thành công', result);
});

/**
 * [Admin] Duyệt hoặc ẩn đánh giá
 * PATCH /api/reviews/admin/:id/status
 */
const updateReviewStatus = asyncHandler(async (req, res) => {
  const review = await reviewAdminService.updateReviewStatus(req.params.id, req.body.status);
  ApiResponse.success(res, 200, 'Cập nhật trạng thái đánh giá thành công', review);
});

/**
 * [Admin] Phản hồi đánh giá
 * PATCH /api/reviews/admin/:id/reply
 */
const replyToReview = asyncHandler(async (req, res) => {
  const review = await reviewAdminService.replyToReview(
    req.params.id,
    req.user._id,
    req.body.content
  );
  ApiResponse.success(res, 200, 'Gửi phản hồi đánh giá thành công', review);
});

module.exports = {
  getLatestPublicReviews,
  getTourReviews,
  checkEligibility,
  getMyReviewedKeys,
  uploadReviewImages,
  createReview,
  getAdminReviews,
  updateReviewStatus,
  replyToReview,
};
