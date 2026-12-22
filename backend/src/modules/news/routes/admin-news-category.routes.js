const express = require('express');
const router = express.Router();
const adminNewsCategoryController = require('../controllers/admin-news-category.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  createCategoryValidation,
  updateCategoryValidation,
  idParamValidation,
} = require('../validations/news.validation');

// Bảo vệ toàn bộ endpoints quản lý danh mục tin tức (Default-Deny 2 lớp)
router.use(authenticate, requireStaffOrAdmin);

router.get('/', requirePermission(PERMISSIONS.ARTICLE_CATEGORY_MANAGE), adminNewsCategoryController.getAllCategories);
// Endpoint đọc danh mục tin tức hoạt động phục vụ bộ lọc/form bài viết và hàng đợi duyệt bài
router.get(
  '/active',
  requirePermission([
    PERMISSIONS.ARTICLE_CATEGORY_MANAGE,
    PERMISSIONS.ARTICLE_VIEW,
    PERMISSIONS.ARTICLE_CREATE,
    PERMISSIONS.ARTICLE_UPDATE,
    PERMISSIONS.ARTICLE_REVIEW,
    PERMISSIONS.ARTICLE_PUBLISH,
    PERMISSIONS.ARTICLE_MANAGE,
  ]),
  adminNewsCategoryController.getActiveCategories
);
router.get('/:id', requirePermission(PERMISSIONS.ARTICLE_CATEGORY_MANAGE), idParamValidation, validate, adminNewsCategoryController.getCategoryById);
router.post('/', requirePermission(PERMISSIONS.ARTICLE_CATEGORY_MANAGE), createCategoryValidation, validate, adminNewsCategoryController.createCategory);
router.put('/:id', requirePermission(PERMISSIONS.ARTICLE_CATEGORY_MANAGE), updateCategoryValidation, validate, adminNewsCategoryController.updateCategory);
router.patch('/:id/status', requirePermission(PERMISSIONS.ARTICLE_CATEGORY_MANAGE), idParamValidation, validate, adminNewsCategoryController.toggleCategoryStatus);
router.delete('/:id', requirePermission(PERMISSIONS.ARTICLE_CATEGORY_MANAGE), idParamValidation, validate, adminNewsCategoryController.deleteCategory);

module.exports = router;
