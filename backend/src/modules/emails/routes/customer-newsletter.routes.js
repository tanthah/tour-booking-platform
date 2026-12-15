const express = require('express');
const { body, query } = require('express-validator');
const router = express.Router();
const customerNewsletterController = require('../controllers/customer-newsletter.controller');
const validate = require('../../../common/middlewares/validate.middleware');
const { createRateLimiter } = require('../../../common/middlewares/rateLimit.middleware');

const newsletterSubscribeLimiter = createRateLimiter({
  windowMs: Number(process.env.NEWSLETTER_RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000,
  max: Number(process.env.NEWSLETTER_RATE_LIMIT_MAX) || 8,
  message: 'Bạn đã gửi yêu cầu đăng ký nhận tin quá nhiều lần. Vui lòng thử lại sau ít phút.',
  keyGenerator: (req) => `newsletter:${req.ip || 'unknown'}`,
});

const subscribeValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập địa chỉ email.')
    .isLength({ max: 254 })
    .withMessage('Email không được vượt quá 254 ký tự.')
    .matches(/^(?!.*\.\.)[^\s@]+@[^\s@]+\.[^\s@]{2,}$/)
    .withMessage('Địa chỉ email không đúng định dạng.'),
  body('fullName')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Họ tên tối đa 120 ký tự.'),
];

const unsubscribeValidation = [
  query('token').optional().isString().trim().isLength({ min: 10, max: 200 }),
  body('token').optional().isString().trim().isLength({ min: 10, max: 200 }),
];

router.post(
  '/subscribe',
  newsletterSubscribeLimiter,
  subscribeValidation,
  validate,
  customerNewsletterController.subscribe
);

router.get('/unsubscribe', unsubscribeValidation, validate, customerNewsletterController.unsubscribe);
router.post('/unsubscribe', unsubscribeValidation, validate, customerNewsletterController.unsubscribe);

module.exports = router;
