const express = require('express');
const router = express.Router();
const reviewsController = require('../controllers/reviews.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  updateReviewStatusValidation,
  replyReviewValidation,
} = require('../validations/reviews.validation');

// Bảo vệ phân quyền 2 lớp (Default-Deny) cho quản trị đánh giá
router.use(authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.REVIEW_MANAGE));

router.get('/', reviewsController.getAdminReviews);
router.patch('/:id/status', updateReviewStatusValidation, validate, reviewsController.updateReviewStatus);
router.patch('/:id/reply', replyReviewValidation, validate, reviewsController.replyToReview);

module.exports = router;
