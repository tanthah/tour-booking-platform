const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  createCategoryValidation,
  updateCategoryValidation,
  categoryIdValidation,
  listCategoriesValidation,
} = require('../validations/category.validation');

// Bảo vệ phân quyền 2 lớp (Default-Deny) cho toàn bộ quản lý Danh mục
router.use(authenticate, requireStaffOrAdmin);

// Endpoint đọc danh mục đang hoạt động phục vụ bộ lọc/form quản trị Tour và Danh mục
router.get(
  '/active',
  requirePermission([
    PERMISSIONS.CATEGORY_MANAGE,
    PERMISSIONS.TOUR_VIEW,
    PERMISSIONS.TOUR_CREATE,
    PERMISSIONS.TOUR_UPDATE,
  ]),
  categoryController.getActiveCategories
);
router.get('/', requirePermission(PERMISSIONS.CATEGORY_MANAGE), listCategoriesValidation, validate, categoryController.getAllCategories);
router.post('/', requirePermission(PERMISSIONS.CATEGORY_MANAGE), createCategoryValidation, validate, categoryController.createCategory);
router.get('/:id', requirePermission(PERMISSIONS.CATEGORY_MANAGE), categoryIdValidation, validate, categoryController.getCategoryById);
router.put('/:id', requirePermission(PERMISSIONS.CATEGORY_MANAGE), updateCategoryValidation, validate, categoryController.updateCategory);
router.delete('/:id', requirePermission(PERMISSIONS.CATEGORY_MANAGE), categoryIdValidation, validate, categoryController.deleteCategory);

module.exports = router;
