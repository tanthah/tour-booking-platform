const express = require('express');
const router = express.Router();
const supportController = require('../controllers/support.controller');
const { createRateLimiter } = require('../../../common/middlewares/rateLimit.middleware');
const { createContactValidation } = require('../validations/support.validation');

const contactLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Bạn đã gửi quá nhiều yêu cầu liên hệ. Vui lòng thử lại sau ít phút.',
});

// ========== PUBLIC & CUSTOMER ROUTES ==========
router.get('/pages/:slug', supportController.getPublicPage);
router.get('/faqs', supportController.getPublicFaqs);
router.post('/contacts', contactLimiter, createContactValidation, supportController.createContact);

module.exports = router;
