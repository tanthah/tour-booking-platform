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

// Bảo vệ toàn bộ endpoints quản lý danh mục tin tức
router.use(authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.ARTICLE_CATEGORY_MANAGE));

router.get('/', adminNewsCategoryController.getAllCategories);
router.get('/active', adminNewsCategoryController.getActiveCategories);
router.get('/:id', idParamValidation, validate, adminNewsCategoryController.getCategoryById);
router.post('/', createCategoryValidation, validate, adminNewsCategoryController.createCategory);
router.put('/:id', updateCategoryValidation, validate, adminNewsCategoryController.updateCategory);
router.patch('/:id/status', idParamValidation, validate, adminNewsCategoryController.toggleCategoryStatus);
router.delete('/:id', idParamValidation, validate, adminNewsCategoryController.deleteCategory);

module.exports = router;
