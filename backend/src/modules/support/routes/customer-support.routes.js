const express = require('express');
const router = express.Router();
const supportController = require('../controllers/support.controller');
const { createRateLimiter } = require('../../../common/middlewares/rateLimit.middleware');
const { createContactValidation } = require('../validations/support.validation');

const contactIpLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Bạn đã gửi quá nhiều yêu cầu liên hệ. Vui lòng thử lại sau ít phút.',
});

const contactEmailLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Địa chỉ email này đã gửi quá nhiều yêu cầu liên hệ. Vui lòng thử lại sau 15 phút.',
  keyGenerator: (req) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    return email ? `contact-email:${email}` : `contact-ip:${req.ip || 'unknown'}`;
  },
});

// ========== PUBLIC & CUSTOMER ROUTES ==========
router.get('/pages/:slug', supportController.getPublicPage);
router.get('/faqs', supportController.getPublicFaqs);
router.post(
  '/contacts',
  contactIpLimiter,
  contactEmailLimiter,
  createContactValidation,
  supportController.createContact
);

module.exports = router;
