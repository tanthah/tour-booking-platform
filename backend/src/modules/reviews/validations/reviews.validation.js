const { body, param, query } = require('express-validator');

const getPublicReviewsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Số trang phải >= 1'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Số lượng mỗi trang từ 1 đến 50'),

  query('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Số sao lọc từ 1 đến 5'),

  query('tourId')
    .optional()
    .isMongoId()
    .withMessage('ID Tour không hợp lệ'),

  query('sort')
    .optional()
    .isIn(['newest', 'highest', 'lowest'])
    .withMessage('Tiêu chí sắp xếp phải là newest, highest hoặc lowest'),

  query('includeStats')
    .optional()
    .isIn(['true', 'false', '1', '0'])
    .withMessage('includeStats phải là giá trị boolean'),
];

const getReviewsValidation = [
  param('tourId')
    .isMongoId()
    .withMessage('ID Tour không hợp lệ'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Số trang phải >= 1'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Số lượng mỗi trang từ 1 đến 50'),

  query('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Số sao lọc từ 1 đến 5'),
];

const checkEligibilityValidation = [
  param('tourId')
    .isMongoId()
    .withMessage('ID Tour không hợp lệ'),

  query('orderId')
    .optional()
    .isMongoId()
    .withMessage('Order ID không hợp lệ'),
];

const createReviewValidation = [
  body('tour_id')
    .notEmpty()
    .withMessage('Tour ID là bắt buộc')
    .isMongoId()
    .withMessage('Tour ID không hợp lệ'),

  body('rating')
    .notEmpty()
    .withMessage('Số sao đánh giá là bắt buộc')
    .isInt({ min: 1, max: 5 })
    .withMessage('Số sao phải từ 1 đến 5'),

  body('comment')
    .exists({ values: 'null' })
    .withMessage('Nội dung đánh giá là bắt buộc')
    .bail()
    .isString()
    .withMessage('Nội dung đánh giá không hợp lệ')
    .trim()
    .notEmpty()
    .withMessage('Nội dung đánh giá không được để trống')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Nội dung đánh giá từ 1 đến 1000 ký tự'),

  body('order_id')
    .optional()
    .isMongoId()
    .withMessage('Order ID không hợp lệ'),

  body('images')
    .optional()
    .isArray({ max: 5 })
    .withMessage('Danh sách ảnh tối đa 5 ảnh'),

  body('images.*')
    .optional()
    .isString()
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('URL ảnh đánh giá không hợp lệ'),
];

const uploadReviewImagesValidation = [
  body('tour_id')
    .notEmpty()
    .withMessage('Tour ID là bắt buộc')
    .isMongoId()
    .withMessage('Tour ID không hợp lệ'),

  body('order_id')
    .optional()
    .isMongoId()
    .withMessage('Order ID không hợp lệ'),
];

const updateReviewStatusValidation = [
  param('id').isMongoId().withMessage('Review ID không hợp lệ'),
  body('status')
    .notEmpty()
    .withMessage('Trạng thái là bắt buộc')
    .isIn(['pending', 'approved', 'rejected'])
    .withMessage('Trạng thái phải là pending, approved hoặc rejected'),
];

const replyReviewValidation = [
  param('id').isMongoId().withMessage('Review ID không hợp lệ'),
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Nội dung phản hồi không được để trống')
    .isLength({ max: 2000 })
    .withMessage('Nội dung phản hồi không quá 2000 ký tự'),
];

module.exports = {
  getPublicReviewsValidation,
  getReviewsValidation,
  checkEligibilityValidation,
  createReviewValidation,
  uploadReviewImagesValidation,
  updateReviewStatusValidation,
  replyReviewValidation,
};
