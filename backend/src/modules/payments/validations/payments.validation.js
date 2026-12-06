const { body, param, query } = require('express-validator');

const createPaymentValidation = [
  body('orderId')
    .notEmpty().withMessage('Mã đơn hàng (orderId) là bắt buộc')
    .isMongoId().withMessage('orderId không đúng định dạng ObjectId'),
  body('paymentType')
    .optional()
    .isIn(['deposit', 'remaining', 'full'])
    .withMessage('paymentType phải là một trong: deposit, remaining, full'),
];

const getPaymentStatusValidation = [
  param('paymentId')
    .notEmpty().withMessage('paymentId là bắt buộc')
    .isMongoId().withMessage('paymentId không đúng định dạng ObjectId'),
];

const orderIdParamValidation = [
  param('orderId')
    .notEmpty().withMessage('orderId là bắt buộc')
    .isMongoId().withMessage('orderId không đúng định dạng ObjectId'),
];

const paymentIdParamValidation = [
  param('id')
    .notEmpty().withMessage('Payment ID là bắt buộc')
    .isMongoId().withMessage('Payment ID không đúng định dạng ObjectId'),
];

const listAdminPaymentsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Trang phải là số nguyên >= 1'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit phải là số nguyên từ 1 đến 100'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(['pending', 'success', 'failed', 'expired', 'cancelled', 'refunded'])
    .withMessage('Trạng thái giao dịch không hợp lệ'),
  query('payment_type')
    .optional({ values: 'falsy' })
    .isIn(['deposit', 'remaining', 'full'])
    .withMessage('Loại thanh toán không hợp lệ'),
];

const processRefundValidation = [
  param('cancellationId')
    .notEmpty().withMessage('cancellationId là bắt buộc')
    .isMongoId().withMessage('cancellationId không đúng định dạng ObjectId'),
  body('notes')
    .optional()
    .isString().withMessage('notes phải là chuỗi')
    .isLength({ max: 500 }).withMessage('notes không quá 500 ký tự'),
];

module.exports = {
  createPaymentValidation,
  getPaymentStatusValidation,
  orderIdParamValidation,
  paymentIdParamValidation,
  listAdminPaymentsValidation,
  processRefundValidation,
};
