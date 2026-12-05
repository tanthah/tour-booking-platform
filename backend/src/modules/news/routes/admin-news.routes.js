const express = require('express');
const router = express.Router();
const adminNewsController = require('../controllers/admin-news.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  createArticleValidation,
  updateArticleValidation,
  requestChangesValidation,
  assignValidation,
  idParamValidation,
  listArticlesValidation,
} = require('../validations/news.validation');

// Mọi thao tác quản trị bài viết đều yêu cầu JWT + vai trò nhân viên/quản trị (Default-Deny)
router.use(authenticate, requireStaffOrAdmin);

// 1. Lấy danh sách hàng đợi duyệt bài
router.get(
  '/review-queue',
  requirePermission(PERMISSIONS.ARTICLE_REVIEW),
  adminNewsController.getReviewQueue
);

// 2. Lấy danh sách bài viết quản trị
router.get(
  '/',
  requirePermission(PERMISSIONS.ARTICLE_VIEW),
  listArticlesValidation,
  validate,
  adminNewsController.getAdminArticles
);

// 3. Lấy chi tiết bài viết (kèm draft_version nếu có)
router.get(
  '/:id',
  requirePermission(PERMISSIONS.ARTICLE_VIEW),
  idParamValidation,
  validate,
  adminNewsController.getAdminArticleById
);

// 4. Lấy lịch sử duyệt bài
router.get(
  '/:id/history',
  requirePermission(PERMISSIONS.ARTICLE_VIEW),
  idParamValidation,
  validate,
  adminNewsController.getReviewHistory
);

// 5. Tạo bài viết mới
router.post(
  '/',
  requirePermission(PERMISSIONS.ARTICLE_CREATE),
  createArticleValidation,
  validate,
  adminNewsController.createArticle
);

// 6. Cập nhật bài viết (bài đã PUBLISHED tự động lưu vào draft_version — Q4b)
router.put(
  '/:id',
  requirePermission(PERMISSIONS.ARTICLE_UPDATE),
  updateArticleValidation,
  validate,
  adminNewsController.updateArticle
);

// 7. Hủy bản chỉnh sửa nháp của bài đã xuất bản
router.delete(
  '/:id/draft',
  requirePermission(PERMISSIONS.ARTICLE_UPDATE),
  idParamValidation,
  validate,
  adminNewsController.discardDraftVersion
);

// 8. Gửi duyệt bài viết / bản chỉnh sửa
router.post(
  '/:id/submit',
  requirePermission(PERMISSIONS.ARTICLE_UPDATE),
  idParamValidation,
  validate,
  adminNewsController.submitForReview
);

// 9. Phê duyệt bài viết / bản chỉnh sửa (BR-11)
router.post(
  '/:id/approve',
  requirePermission(PERMISSIONS.ARTICLE_REVIEW),
  idParamValidation,
  validate,
  adminNewsController.approveArticle
);

// 10. Yêu cầu chỉnh sửa bài viết / bản chỉnh sửa
router.post(
  '/:id/request-changes',
  requirePermission(PERMISSIONS.ARTICLE_REVIEW),
  requestChangesValidation,
  validate,
  adminNewsController.requestChanges
);

// 11. Xuất bản bài viết / bản chỉnh sửa đã duyệt (BR-11 + thông báo tin mới)
router.post(
  '/:id/publish',
  requirePermission(PERMISSIONS.ARTICLE_PUBLISH),
  idParamValidation,
  validate,
  adminNewsController.publishArticle
);

// 12. Bật/tắt trạng thái xuất bản (tương thích PATCH /publish)
router.patch(
  '/:id/publish',
  requirePermission(PERMISSIONS.ARTICLE_PUBLISH),
  idParamValidation,
  validate,
  adminNewsController.togglePublishStatus
);

// 13. Lưu trữ bài viết
router.post(
  '/:id/archive',
  requirePermission(PERMISSIONS.ARTICLE_MANAGE),
  idParamValidation,
  validate,
  adminNewsController.archiveArticle
);

// 14. Phân công người viết
router.post(
  '/:id/assign',
  requirePermission(PERMISSIONS.ARTICLE_MANAGE),
  assignValidation,
  validate,
  adminNewsController.assignArticle
);

// 15. Hủy phân công
router.delete(
  '/:id/assign',
  requirePermission(PERMISSIONS.ARTICLE_MANAGE),
  idParamValidation,
  validate,
  adminNewsController.unassignArticle
);

// 16. Xóa bài viết
router.delete(
  '/:id',
  requirePermission(PERMISSIONS.ARTICLE_MANAGE),
  idParamValidation,
  validate,
  adminNewsController.deleteArticle
);

module.exports = router;
