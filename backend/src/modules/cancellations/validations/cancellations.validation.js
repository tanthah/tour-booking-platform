const { body, param, query } = require('express-validator');

const orderIdParamValidation = [
  param('id')
    .notEmpty().withMessage('Mã đơn hàng là bắt buộc')
    .isMongoId().withMessage('Mã đơn hàng không hợp lệ'),
];

const cancellationIdParamValidation = [
  param('id')
    .notEmpty().withMessage('Mã yêu cầu hủy là bắt buộc')
    .isMongoId().withMessage('Mã yêu cầu hủy không hợp lệ'),
];

const refundIdParamValidation = [
  param('refundId')
    .notEmpty().withMessage('Mã hoàn tiền là bắt buộc')
    .isMongoId().withMessage('Mã hoàn tiền không hợp lệ'),
];

const createCancelRequestValidation = [
  ...orderIdParamValidation,
  body('cancel_reason')
    .optional()
    .isString().withMessage('Lý do hủy phải là chuỗi')
    .isLength({ max: 1000 }).withMessage('Lý do hủy không quá 1000 ký tự'),
  body('reason')
    .optional()
    .isString().withMessage('Lý do hủy phải là chuỗi')
    .isLength({ max: 1000 }).withMessage('Lý do hủy không quá 1000 ký tự'),
];

const listCancellationsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Trang phải là số nguyên >= 1'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit phải là số nguyên từ 1 đến 100'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(['PENDING_REVIEW', 'REVIEWED', 'APPROVED', 'REJECTED'])
    .withMessage('Trạng thái yêu cầu hủy không hợp lệ'),
];

const listRefundsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Trang phải là số nguyên >= 1'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit phải là số nguyên từ 1 đến 100'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'])
    .withMessage('Trạng thái hoàn tiền không hợp lệ'),
];

const reviewCancellationValidation = [
  ...cancellationIdParamValidation,
  body('review_note')
    .optional()
    .isString().withMessage('Ghi chú kiểm tra phải là chuỗi')
    .isLength({ max: 1000 }).withMessage('Ghi chú kiểm tra không quá 1000 ký tự'),
  body('recommended_fee_percent')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 100 }).withMessage('Phần trăm phí hủy đề xuất phải từ 0 đến 100'),
];

const approveCancellationValidation = [
  ...cancellationIdParamValidation,
  body('approval_note')
    .optional()
    .isString().withMessage('Ghi chú phê duyệt phải là chuỗi')
    .isLength({ max: 1000 }).withMessage('Ghi chú phê duyệt không quá 1000 ký tự'),
  body('cancel_fee_percent')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 100 }).withMessage('Phần trăm phí hủy phải từ 0 đến 100'),
];

const rejectCancellationValidation = [
  ...cancellationIdParamValidation,
  body('reason')
    .trim()
    .notEmpty().withMessage('Vui lòng nhập lý do từ chối yêu cầu hủy')
    .isLength({ max: 1000 }).withMessage('Lý do từ chối không quá 1000 ký tự'),
];

const completeRefundValidation = [
  ...refundIdParamValidation,
  body('transaction_id')
    .optional({ values: 'falsy' })
    .isString().withMessage('Mã giao dịch phải là chuỗi')
    .isLength({ max: 200 }).withMessage('Mã giao dịch không quá 200 ký tự'),
];

const failRefundValidation = [
  ...refundIdParamValidation,
  body('note')
    .optional()
    .isString().withMessage('Ghi chú phải là chuỗi')
    .isLength({ max: 500 }).withMessage('Ghi chú không quá 500 ký tự'),
];

module.exports = {
  orderIdParamValidation,
  cancellationIdParamValidation,
  refundIdParamValidation,
  createCancelRequestValidation,
  listCancellationsValidation,
  listRefundsValidation,
  reviewCancellationValidation,
  approveCancellationValidation,
  rejectCancellationValidation,
  completeRefundValidation,
  failRefundValidation,
};
