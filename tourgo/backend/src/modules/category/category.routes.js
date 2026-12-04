const express = require('express');
const router = express.Router();
const categoryController = require('./category.controller');
const { authenticate } = require('../../common/middlewares/auth.middleware');
const requirePermission = require('../../common/middlewares/permission.middleware');
const validate = require('../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../common/constants/permission-keys');
const {
  createCategoryValidation,
  updateCategoryValidation,
  categoryIdValidation,
  listCategoriesValidation,
} = require('./category.validation');

// ============ PROTECTED ROUTES — ADMIN/STAFF quản lý Danh mục ============

// Endpoint lấy danh sách danh mục đang hoạt động (dùng cho dropdown chọn danh mục)
router.get('/active', authenticate, requirePermission(PERMISSIONS.CATEGORY_MANAGE), categoryController.getActiveCategories);

// Endpoint lấy danh sách tất cả danh mục (có phân trang, lọc, tìm kiếm)
router.get('/', authenticate, requirePermission(PERMISSIONS.CATEGORY_MANAGE), listCategoriesValidation, validate, categoryController.getAllCategories);

// Endpoint tạo danh mục mới
router.post('/', authenticate, requirePermission(PERMISSIONS.CATEGORY_MANAGE), createCategoryValidation, validate, categoryController.createCategory);

// Endpoint lấy chi tiết danh mục theo ID
router.get('/:id', authenticate, requirePermission(PERMISSIONS.CATEGORY_MANAGE), categoryIdValidation, validate, categoryController.getCategoryById);

// Endpoint cập nhật thông tin danh mục
router.put('/:id', authenticate, requirePermission(PERMISSIONS.CATEGORY_MANAGE), updateCategoryValidation, validate, categoryController.updateCategory);

// Endpoint xóa mềm danh mục
router.delete('/:id', authenticate, requirePermission(PERMISSIONS.CATEGORY_MANAGE), categoryIdValidation, validate, categoryController.deleteCategory);

module.exports = router;

