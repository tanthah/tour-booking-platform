const { body } = require('express-validator');

const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=\[\]{};':"|,.<>\/?]).{8,}$/;

/**
 * Chuẩn hóa payload camelCase -> snake_case cho endpoint đổi mật khẩu (hỗ trợ cả 2 chuẩn key)
 */
const normalizePasswordPayload = (req, _res, next) => {
  if (req.body) {
    if (req.body.current_password === undefined && req.body.currentPassword !== undefined) {
      req.body.current_password = req.body.currentPassword;
    }
    if (req.body.new_password === undefined && req.body.newPassword !== undefined) {
      req.body.new_password = req.body.newPassword;
    }
    if (req.body.confirm_password === undefined && req.body.confirmPassword !== undefined) {
      req.body.confirm_password = req.body.confirmPassword;
    }
  }
  next();
};

const registerValidation = [
  body('full_name')
    .trim()
    .notEmpty()
    .withMessage('Họ và tên là bắt buộc')
    .isLength({ min: 2, max: 100 })
    .withMessage('Họ và tên phải từ 2 đến 100 ký tự'),

  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Số điện thoại là bắt buộc')
    .matches(/^(0[35789])[0-9]{8}$/)
    .withMessage('Số điện thoại không hợp lệ (phải đúng 10 số, VD: 0912345678)'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email là bắt buộc')
    .isEmail()
    .withMessage('Email không hợp lệ')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Mật khẩu là bắt buộc')
    .isLength({ min: 8 })
    .withMessage('Mật khẩu phải có ít nhất 8 ký tự')
    .matches(PASSWORD_COMPLEXITY_REGEX)
    .withMessage('Mật khẩu phải chứa chữ thường, chữ hoa, số và ký tự đặc biệt'),

  body('confirm_password')
    .notEmpty()
    .withMessage('Vui lòng nhập lại mật khẩu')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Mật khẩu nhập lại không khớp');
      }
      return true;
    }),
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email là bắt buộc')
    .isEmail()
    .withMessage('Email không hợp lệ')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Mật khẩu là bắt buộc'),
];

const verifyOtpValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email là bắt buộc')
    .isEmail()
    .withMessage('Email không hợp lệ')
    .normalizeEmail(),

  body('otp')
    .trim()
    .notEmpty()
    .withMessage('Mã OTP là bắt buộc')
    .isLength({ min: 6, max: 6 })
    .withMessage('Mã OTP phải gồm 6 chữ số')
    .isNumeric()
    .withMessage('Mã OTP chỉ chứa chữ số'),
];

const resendOtpValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email là bắt buộc')
    .isEmail()
    .withMessage('Email không hợp lệ')
    .normalizeEmail(),

  body('type')
    .trim()
    .notEmpty()
    .withMessage('Loại OTP là bắt buộc')
    .isIn(['REGISTER', 'FORGOT_PASSWORD'])
    .withMessage('Loại OTP không hợp lệ'),
];

const forgotPasswordValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email là bắt buộc')
    .isEmail()
    .withMessage('Email không hợp lệ')
    .normalizeEmail(),
];

const resetPasswordValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email là bắt buộc')
    .isEmail()
    .withMessage('Email không hợp lệ')
    .normalizeEmail(),

  body('otp')
    .trim()
    .notEmpty()
    .withMessage('Mã OTP là bắt buộc')
    .isLength({ min: 6, max: 6 })
    .withMessage('Mã OTP phải gồm 6 chữ số'),

  body('new_password')
    .notEmpty()
    .withMessage('Mật khẩu mới là bắt buộc')
    .isLength({ min: 8 })
    .withMessage('Mật khẩu mới phải có ít nhất 8 ký tự')
    .matches(PASSWORD_COMPLEXITY_REGEX)
    .withMessage('Mật khẩu mới phải chứa chữ thường, chữ hoa, số và ký tự đặc biệt'),

  body('confirm_password')
    .notEmpty()
    .withMessage('Vui lòng nhập lại mật khẩu mới')
    .custom((value, { req }) => {
      if (value !== req.body.new_password) {
        throw new Error('Mật khẩu nhập lại không khớp');
      }
      return true;
    }),
];

const changeFirstPasswordValidation = [
  normalizePasswordPayload,
  body('current_password')
    .notEmpty()
    .withMessage('Mật khẩu hiện tại (mật khẩu tạm) là bắt buộc'),

  body('new_password')
    .notEmpty()
    .withMessage('Mật khẩu mới là bắt buộc')
    .isLength({ min: 8 })
    .withMessage('Mật khẩu mới phải có ít nhất 8 ký tự')
    .matches(PASSWORD_COMPLEXITY_REGEX)
    .withMessage('Mật khẩu mới phải chứa chữ thường, chữ hoa, số và ký tự đặc biệt'),

  body('confirm_password')
    .notEmpty()
    .withMessage('Vui lòng nhập lại mật khẩu mới')
    .custom((value, { req }) => {
      if (value !== req.body.new_password) {
        throw new Error('Mật khẩu nhập lại không khớp');
      }
      return true;
    }),
];

const changePasswordValidation = [
  normalizePasswordPayload,
  body('current_password')
    .notEmpty()
    .withMessage('Mật khẩu hiện tại là bắt buộc'),

  body('new_password')
    .notEmpty()
    .withMessage('Mật khẩu mới là bắt buộc')
    .isLength({ min: 8 })
    .withMessage('Mật khẩu mới phải có ít nhất 8 ký tự')
    .matches(PASSWORD_COMPLEXITY_REGEX)
    .withMessage('Mật khẩu mới phải chứa chữ thường, chữ hoa, số và ký tự đặc biệt'),

  body('confirm_password')
    .notEmpty()
    .withMessage('Vui lòng nhập lại mật khẩu mới')
    .custom((value, { req }) => {
      if (value !== req.body.new_password) {
        throw new Error('Mật khẩu nhập lại không khớp');
      }
      return true;
    }),
];

const completeStaffInviteValidation = [
  normalizePasswordPayload,
  body('token').trim().notEmpty().withMessage('Thiếu mã xác thực liên kết'),
  body('new_password')
    .notEmpty()
    .withMessage('Mật khẩu mới là bắt buộc')
    .isLength({ min: 8 })
    .withMessage('Mật khẩu mới phải có ít nhất 8 ký tự')
    .matches(PASSWORD_COMPLEXITY_REGEX)
    .withMessage('Mật khẩu mới phải chứa chữ thường, chữ hoa, số và ký tự đặc biệt'),
  body('confirm_password')
    .notEmpty()
    .withMessage('Vui lòng nhập lại mật khẩu mới')
    .custom((value, { req }) => {
      if (value !== req.body.new_password) {
        throw new Error('Mật khẩu nhập lại không khớp');
      }
      return true;
    }),
];

module.exports = {
  registerValidation,
  loginValidation,
  verifyOtpValidation,
  resendOtpValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  changeFirstPasswordValidation,
  changePasswordValidation,
  completeStaffInviteValidation,
};
