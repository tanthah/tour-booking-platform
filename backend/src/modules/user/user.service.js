const authService = require('../auth/services/auth.service');
const customerProfileService = require('../customers/services/customer-profile.service');

/**
 * Legacy delegate shim — Auth đã tách sang modules/auth (Phase 18) và Hồ sơ cá nhân đã tách sang modules/customers (Phase 19).
 * Giữ lại tạm thời cho các bộ test/module cũ đến Phase 25 cleanup.
 */
class UserService {
  register(payload) { return authService.register(payload); }
  verifyOtp(payload) { return authService.verifyOtp(payload); }
  resendOtp(payload) { return authService.resendOtp(payload); }
  login(payload) { return authService.login(payload); }
  forgotPassword(payload) { return authService.forgotPassword(payload); }
  resetPassword(payload) { return authService.resetPassword(payload); }
  changeFirstPassword(userId, payload) { return authService.changeFirstPassword(userId, payload); }
  changePassword(userId, payload) { return authService.changePassword(userId, payload); }

  getProfile(userId) { return customerProfileService.getProfile(userId); }
  updateProfile(userId, updateData) { return customerProfileService.updateProfile(userId, updateData); }
}

module.exports = new UserService();
