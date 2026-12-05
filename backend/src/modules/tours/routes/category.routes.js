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
router.use(authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.CATEGORY_MANAGE));

router.get('/active', categoryController.getActiveCategories);
router.get('/', listCategoriesValidation, validate, categoryController.getAllCategories);
router.post('/', createCategoryValidation, validate, categoryController.createCategory);
router.get('/:id', categoryIdValidation, validate, categoryController.getCategoryById);
router.put('/:id', updateCategoryValidation, validate, categoryController.updateCategory);
router.delete('/:id', categoryIdValidation, validate, categoryController.deleteCategory);

module.exports = router;
