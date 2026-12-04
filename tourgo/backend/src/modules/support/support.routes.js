const express = require('express');
const router = express.Router();
const supportController = require('./support.controller');
const { authenticate } = require('../authorization/middlewares/authenticate');
const requirePermission = require('../authorization/middlewares/requirePermission');
const { PERMISSIONS } = require('../authorization/constants/permissionCodes');
const { createRateLimiter } = require('../../middlewares/rateLimit.middleware');
const {
  updatePageValidation,
  faqBodyValidation,
  createContactValidation,
  updateContactValidation,
} = require('./support.validation');

const contactLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Bạn đã gửi quá nhiều yêu cầu liên hệ. Vui lòng thử lại sau ít phút.',
});

// ========== PUBLIC ROUTES ==========
router.get('/pages/:slug', supportController.getPublicPage);
router.get('/faqs', supportController.getPublicFaqs);
router.post('/contacts', contactLimiter, createContactValidation, supportController.createContact);

// ========== ADMIN & STAFF ROUTES ==========
router.get('/admin/pages', authenticate, requirePermission(PERMISSIONS.SUPPORT_MANAGE), supportController.getAdminPages);
router.put(
  '/admin/pages/:slug',
  authenticate,
  requirePermission(PERMISSIONS.SUPPORT_MANAGE),
  updatePageValidation,
  supportController.updateAdminPage
);

router.get('/admin/faqs', authenticate, requirePermission(PERMISSIONS.SUPPORT_MANAGE), supportController.getAdminFaqs);
router.post('/admin/faqs', authenticate, requirePermission(PERMISSIONS.SUPPORT_MANAGE), faqBodyValidation, supportController.createAdminFaq);
router.put('/admin/faqs/:id', authenticate, requirePermission(PERMISSIONS.SUPPORT_MANAGE), faqBodyValidation, supportController.updateAdminFaq);
router.delete('/admin/faqs/:id', authenticate, requirePermission(PERMISSIONS.SUPPORT_MANAGE), supportController.deleteAdminFaq);

router.get('/admin/contacts', authenticate, requirePermission(PERMISSIONS.SUPPORT_MANAGE), supportController.getAdminContacts);
router.patch(
  '/admin/contacts/:id',
  authenticate,
  requirePermission(PERMISSIONS.SUPPORT_MANAGE),
  updateContactValidation,
  supportController.updateAdminContact
);

module.exports = router;
