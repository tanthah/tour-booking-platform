const { body, param } = require('express-validator');
const validate = require('../../../common/middlewares/validate.middleware');

const VALID_SLUGS = ['about', 'terms', 'privacy', 'guide-booking', 'guide-payment', 'guide-refund'];
const VALID_FAQ_CATEGORIES = ['booking', 'payment', 'refund', 'account', 'other'];
const VALID_CONTACT_STATUSES = ['new', 'processing', 'resolved'];

const updatePageValidation = [
  param('slug').isIn(VALID_SLUGS).withMessage('Slug trang không hợp lệ'),
  body('title').trim().notEmpty().withMessage('Tiêu đề không được để trống').isLength({ max: 200 }),
  body('subtitle').optional().trim().isLength({ max: 500 }),
  body('content').optional().isString(),
  body('sections').optional().isArray(),
  body('is_active').optional().isBoolean(),
  validate,
];

const faqBodyValidation = [
  body('question').trim().notEmpty().withMessage('Câu hỏi không được để trống').isLength({ max: 300 }),
  body('answer').trim().notEmpty().withMessage('Câu trả lời không được để trống'),
  body('category').optional().isIn(VALID_FAQ_CATEGORIES).withMessage('Danh mục FAQ không hợp lệ'),
  body('order').optional().isInt({ min: 0 }).withMessage('Thứ tự phải là số nguyên >= 0'),
  body('is_active').optional().isBoolean(),
  validate,
];

const createContactValidation = [
  body('full_name').trim().notEmpty().withMessage('Vui lòng nhập họ tên').isLength({ max: 120 }),
  body('email').trim().isEmail().withMessage('Email không hợp lệ').normalizeEmail(),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập số điện thoại')
    .isLength({ max: 25 })
    .withMessage('Số điện thoại không hợp lệ'),
  body('subject').trim().notEmpty().withMessage('Vui lòng nhập chủ đề').isLength({ max: 200 }),
  body('message').trim().notEmpty().withMessage('Vui lòng nhập nội dung').isLength({ max: 2000 }),
  validate,
];

const updateContactValidation = [
  param('id').isMongoId().withMessage('ID liên hệ không hợp lệ'),
  body('status').optional().isIn(VALID_CONTACT_STATUSES).withMessage('Trạng thái không hợp lệ'),
  body('admin_note').optional().trim().isLength({ max: 1000 }),
  validate,
];

module.exports = {
  VALID_SLUGS,
  updatePageValidation,
  faqBodyValidation,
  createContactValidation,
  updateContactValidation,
};
