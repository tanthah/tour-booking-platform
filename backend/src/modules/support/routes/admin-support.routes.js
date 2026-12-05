const express = require('express');
const router = express.Router();
const supportController = require('../controllers/support.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  updatePageValidation,
  faqBodyValidation,
  updateContactValidation,
} = require('../validations/support.validation');

// Bảo vệ phân quyền 2 lớp (Default-Deny): JWT -> vai trò Admin/Nhân viên -> quyền support.manage
router.use(authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.SUPPORT_MANAGE));

// Quản lý trang nội dung (Giới thiệu, Điều khoản, Bảo mật, Hướng dẫn)
router.get('/pages', supportController.getAdminPages);
router.put('/pages/:slug', updatePageValidation, supportController.updateAdminPage);

// Quản lý Câu hỏi thường gặp (FAQ)
router.get('/faqs', supportController.getAdminFaqs);
router.post('/faqs', faqBodyValidation, supportController.createAdminFaq);
router.put('/faqs/:id', faqBodyValidation, supportController.updateAdminFaq);
router.delete('/faqs/:id', supportController.deleteAdminFaq);

// Quản lý Liên hệ hỗ trợ
router.get('/contacts', supportController.getAdminContacts);
router.patch('/contacts/:id', updateContactValidation, supportController.updateAdminContact);

module.exports = router;
