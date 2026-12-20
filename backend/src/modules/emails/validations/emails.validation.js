const { body, param, query } = require('express-validator');
const { EMAIL_SOURCE_TYPES } = require('../models/emailCampaign.model');

const previewRecipientsValidation = [
  body('sourceType')
    .isIn(EMAIL_SOURCE_TYPES)
    .withMessage('Nguồn người nhận không hợp lệ (manual, departure_filter hoặc newsletter_subscribers).'),
  body('selectionMode')
    .optional()
    .isIn(['all', 'selected'])
    .withMessage('Chế độ chọn người nhận không hợp lệ (all hoặc selected).'),
  body('selectedRefs')
    .optional()
    .isArray({ max: 2000 })
    .withMessage('Danh sách người nhận được chọn không hợp lệ.'),
  body('excludedRefs')
    .optional()
    .isArray({ max: 2000 })
    .withMessage('Danh sách người nhận loại trừ không hợp lệ.'),
  body('onlySelected')
    .optional()
    .isBoolean()
    .withMessage('Giá trị lọc chỉ xem người đã chọn không hợp lệ.'),
  body('page').optional().isInt({ min: 1 }).withMessage('Trang không hợp lệ.'),
  body('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn trang từ 1 đến 100.'),
];

const previewRenderValidation = [
  body('sourceType')
    .optional()
    .isIn(EMAIL_SOURCE_TYPES)
    .withMessage('Nguồn người nhận không hợp lệ.'),
  body('subject')
    .optional()
    .isString()
    .isLength({ max: 280 })
    .withMessage('Tiêu đề tối đa 280 ký tự.'),
  body('bodySource')
    .optional()
    .isString()
    .isLength({ max: 20000 })
    .withMessage('Nội dung email quá dài.'),
];

const sendTestValidation = [
  body('testEmail')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Địa chỉ email nhận bản thử không hợp lệ.'),
  body('sourceType')
    .optional()
    .isIn(EMAIL_SOURCE_TYPES)
    .withMessage('Nguồn người nhận không hợp lệ.'),
  body('subject')
    .trim()
    .notEmpty()
    .withMessage('Tiêu đề email là bắt buộc.')
    .isLength({ max: 280 })
    .withMessage('Tiêu đề tối đa 280 ký tự.'),
  body('bodySource')
    .trim()
    .notEmpty()
    .withMessage('Nội dung email là bắt buộc.')
    .isLength({ max: 20000 })
    .withMessage('Nội dung email tối đa 20.000 ký tự.'),
];

const createCampaignValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Tên chiến dịch là bắt buộc.')
    .isLength({ max: 160 })
    .withMessage('Tên chiến dịch tối đa 160 ký tự.'),
  body('sourceType')
    .isIn(EMAIL_SOURCE_TYPES)
    .withMessage('Nguồn người nhận không hợp lệ (manual, departure_filter hoặc newsletter_subscribers).'),
  body('selectionMode')
    .optional()
    .isIn(['all', 'selected'])
    .withMessage('Chế độ chọn người nhận không hợp lệ (all hoặc selected).'),
  body('selectedRefs')
    .optional()
    .isArray({ max: 2000 })
    .withMessage('Danh sách người nhận được chọn không hợp lệ.'),
  body('excludedRefs')
    .optional()
    .isArray({ max: 2000 })
    .withMessage('Danh sách người nhận loại trừ không hợp lệ.'),
  body('subject')
    .trim()
    .notEmpty()
    .withMessage('Tiêu đề email là bắt buộc.')
    .isLength({ max: 280 })
    .withMessage('Tiêu đề tối đa 280 ký tự.'),
  body('bodySource')
    .trim()
    .notEmpty()
    .withMessage('Nội dung email là bắt buộc.')
    .isLength({ max: 20000 })
    .withMessage('Nội dung email tối đa 20.000 ký tự.'),
  body('ctaLabel')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 80 })
    .withMessage('Nhãn nút CTA tối đa 80 ký tự.'),
  body('ctaUrl')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 500 })
    .withMessage('Đường dẫn CTA tối đa 500 ký tự.'),
  body('idempotencyKey')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 120 })
    .withMessage('idempotencyKey tối đa 120 ký tự.'),
];

const campaignIdParamValidation = [
  param('id').isMongoId().withMessage('ID chiến dịch không hợp lệ.'),
];

const paginationQueryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Số trang không hợp lệ.'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Số dòng mỗi trang từ 1 đến 100.'),
];

module.exports = {
  previewRecipientsValidation,
  previewRenderValidation,
  sendTestValidation,
  createCampaignValidation,
  campaignIdParamValidation,
  paginationQueryValidation,
};
