const express = require('express');
const router = express.Router();
const articleCategoryController = require('./articleCategory.controller');
const { authenticate } = require('../../common/middlewares/auth.middleware');
const requirePermission = require('../../common/middlewares/permission.middleware');
const validate = require('../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../common/constants/permission-keys');
const {
  createCategoryValidation,
  updateCategoryValidation,
  idParamValidation,
} = require('./article.validation');

// Bảo vệ toàn bộ endpoints quản lý danh mục bài viết bằng quyền ARTICLE_CATEGORY_MANAGE
router.use(authenticate, requirePermission(PERMISSIONS.ARTICLE_CATEGORY_MANAGE));

// Lấy danh sách tất cả danh mục (có lọc, phân trang)
router.get('/', articleCategoryController.getAllCategories);

// Lấy danh sách danh mục đang hoạt động (dùng cho dropdown)
router.get('/active', articleCategoryController.getActiveCategories);

// Lấy chi tiết danh mục theo ID
router.get('/:id', idParamValidation, validate, articleCategoryController.getCategoryById);

// Tạo danh mục mới
router.post('/', createCategoryValidation, validate, articleCategoryController.createCategory);

// Cập nhật danh mục
router.put('/:id', updateCategoryValidation, validate, articleCategoryController.updateCategory);

// Bật / tắt trạng thái hoạt động của danh mục
router.patch('/:id/status', idParamValidation, validate, articleCategoryController.toggleCategoryStatus);

// Xóa danh mục
router.delete('/:id', idParamValidation, validate, articleCategoryController.deleteCategory);

module.exports = router;
