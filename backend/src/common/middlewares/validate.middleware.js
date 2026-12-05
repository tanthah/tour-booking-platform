const { validationResult } = require('express-validator');
const ApiResponse = require('../utils/api-response');

/**
 * Middleware tự động kiểm tra kết quả validation của express-validator.
 * Chuẩn hóa định dạng mảng lỗi `{ field, message }` khớp với Mongoose ValidationError và Frontend.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path || err.param || '',
      message: err.msg,
    }));
    return ApiResponse.error(res, 400, 'Dữ liệu không hợp lệ', formattedErrors);
  }
  return next();
};

module.exports = validate;
