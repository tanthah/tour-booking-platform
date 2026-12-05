const express = require('express');
const router = express.Router();
const userController = require('./user.controller');
const { authenticate } = require('../../common/middlewares/auth.middleware');
const validate = require('../../common/middlewares/validate.middleware');
const { authRateLimiter, otpRateLimiter } = require('../../common/middlewares/rateLimit.middleware');
const { upload } = require('../../middlewares/upload.middleware');
const {
  registerValidation,
  loginValidation,
  verifyOtpValidation,
  resendOtpValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  changeFirstPasswordValidation,
} = require('./user.validation');

// ============ PUBLIC ROUTES (Không yêu cầu xác thực JWT) ============

// Endpoint Đăng ký tài khoản Customer mới
router.post('/register', authRateLimiter, registerValidation, validate, userController.register);

// Endpoint Xác thực mã OTP 6 chữ số
router.post('/verify-otp', otpRateLimiter, verifyOtpValidation, validate, userController.verifyOtp);

// Endpoint Yêu cầu gửi lại mã OTP mới
router.post('/resend-otp', otpRateLimiter, resendOtpValidation, validate, userController.resendOtp);

// Endpoint Đăng nhập tài khoản
router.post('/login', authRateLimiter, loginValidation, validate, userController.login);

// Endpoint Yêu cầu khôi phục mật khẩu (Quên mật khẩu)
router.post('/forgot-password', otpRateLimiter, forgotPasswordValidation, validate, userController.forgotPassword);

// Endpoint Đặt lại mật khẩu mới với mã OTP
router.post('/reset-password', otpRateLimiter, resetPasswordValidation, validate, userController.resetPassword);

// ============ PROTECTED ROUTES (Yêu cầu JWT Authentication Middleware) ============

// Endpoint Đăng xuất tài khoản
router.post('/logout', authenticate, userController.logout);

// Endpoint Đổi mật khẩu tạm lần đầu cho tài khoản nhân viên mới
router.post('/change-first-password', authenticate, changeFirstPasswordValidation, validate, userController.changeFirstPassword);

// Endpoint Lấy thông tin hồ sơ người dùng hiện tại (Profile)
router.get('/me', authenticate, userController.getProfile);

// Endpoint Cập nhật thông tin hồ sơ cá nhân (Profile)
router.patch('/me', authenticate, upload.single('avatar'), userController.updateProfile);

// Endpoint Cập nhật riêng ảnh đại diện (Avatar)
router.patch('/me/avatar', authenticate, upload.single('avatar'), userController.updateAvatar);

module.exports = router;
