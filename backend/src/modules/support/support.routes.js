const express = require('express');
const router = express.Router();
const supportController = require('./support.controller');
const { authenticate, authorize } = require('../../middlewares/auth.middleware');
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
router.get('/admin/pages', authenticate, authorize('ADMIN', 'STAFF'), supportController.getAdminPages);
router.put(
  '/admin/pages/:slug',
  authenticate,
  authorize('ADMIN', 'STAFF'),
  updatePageValidation,
  supportController.updateAdminPage
);

router.get('/admin/faqs', authenticate, authorize('ADMIN', 'STAFF'), supportController.getAdminFaqs);
router.post('/admin/faqs', authenticate, authorize('ADMIN', 'STAFF'), faqBodyValidation, supportController.createAdminFaq);
router.put('/admin/faqs/:id', authenticate, authorize('ADMIN', 'STAFF'), faqBodyValidation, supportController.updateAdminFaq);
router.delete('/admin/faqs/:id', authenticate, authorize('ADMIN', 'STAFF'), supportController.deleteAdminFaq);

router.get('/admin/contacts', authenticate, authorize('ADMIN', 'STAFF'), supportController.getAdminContacts);
router.patch(
  '/admin/contacts/:id',
  authenticate,
  authorize('ADMIN', 'STAFF'),
  updateContactValidation,
  supportController.updateAdminContact
);

module.exports = router;
