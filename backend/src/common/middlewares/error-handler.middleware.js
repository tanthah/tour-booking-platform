const ApiResponse = require('../utils/api-response');
const { NODE_ENV } = require('../../config/app.config');

/**
 * Global Error Handling Middleware: Xử lý ngoại lệ và bắt lỗi tập trung cho ứng dụng Express
 * Chuẩn hóa format phản hồi lỗi (Response Format) và mã trạng thái HTTP Status Code
 */
const errorHandlerMiddleware = (err, req, res, next) => {
  console.error('Error:', err);

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Lỗi hệ thống';
  let errors = [];
  let extra = null;

  if (err.errorCode) {
    extra = { code: err.errorCode, ...(err.details || {}) };
  }

  // Xử lý lỗi validation dữ liệu từ Mongoose Schema (Mongoose ValidationError)
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Dữ liệu không hợp lệ';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Xử lý lỗi trùng lặp dữ liệu Unique Index trong MongoDB (Mongoose Duplicate Key Error E11000)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `${field === 'email' ? 'Email' : field === 'phone' ? 'Số điện thoại' : field} đã tồn tại trong hệ thống`;
    if (field === 'email') {
      extra = { code: 'EMAIL_ALREADY_EXISTS' };
    }
  }

  // Xử lý lỗi upload file từ Multer (vượt dung lượng, quá số lượng file, sai field)
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Kích thước mỗi ảnh không được vượt quá 5MB';
    } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Số lượng ảnh tải lên vượt quá giới hạn cho phép';
    } else {
      message = 'File ảnh tải lên không hợp lệ';
    }
  }

  // Xử lý lỗi ép kiểu dữ liệu sai định dạng (ví dụ: ObjectId không hợp lệ)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Dữ liệu không hợp lệ';
  }

  // Khái quát hóa và ẩn thông tin chi tiết lỗi Server (Internal Server Error) trong môi trường Production
  if ((process.env.NODE_ENV || NODE_ENV) === 'production' && statusCode === 500) {
    message = 'Lỗi hệ thống. Vui lòng thử lại sau.';
  }

  return ApiResponse.error(res, statusCode, message, errors, extra);
};

module.exports = errorHandlerMiddleware;
