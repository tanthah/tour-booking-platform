const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { authRateLimiter, otpRateLimiter } = require('../../../common/middlewares/rateLimit.middleware');
const {
  registerValidation,
  loginValidation,
  verifyOtpValidation,
  resendOtpValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  changeFirstPasswordValidation,
  changePasswordValidation,
  completeStaffInviteValidation,
} = require('../validations/auth.validation');

// ============ PUBLIC AUTH ROUTES ============
router.post('/register', authRateLimiter, registerValidation, validate, authController.register);
router.post('/verify-otp', otpRateLimiter, verifyOtpValidation, validate, authController.verifyOtp);
router.post('/resend-otp', otpRateLimiter, resendOtpValidation, validate, authController.resendOtp);
router.post('/login', authRateLimiter, loginValidation, validate, authController.login);
router.post('/forgot-password', otpRateLimiter, forgotPasswordValidation, validate, authController.forgotPassword);
router.post('/reset-password', otpRateLimiter, resetPasswordValidation, validate, authController.resetPassword);
router.get('/staff-invite/verify', authRateLimiter, authController.verifyStaffInvite);
router.post(
  '/staff-invite/complete',
  authRateLimiter,
  completeStaffInviteValidation,
  validate,
  authController.completeStaffInvite
);

// ============ PROTECTED AUTH ROUTES ============
router.post('/logout', authenticate, authController.logout);
router.post(
  '/change-first-password',
  authenticate,
  changeFirstPasswordValidation,
  validate,
  authController.changeFirstPassword
);
router.post(
  '/change-password',
  authenticate,
  changePasswordValidation,
  validate,
  authController.changePassword
);

module.exports = router;
