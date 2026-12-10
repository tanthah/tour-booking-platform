const authService = require('../services/auth.service');
const staffInviteService = require('../services/staff-invite.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

const register = asyncHandler(async (req, res) => {
  const { full_name, phone, email, password } = req.body;
  const result = await authService.register({ full_name, phone, email, password });
  ApiResponse.success(res, 201, 'Đăng ký thành công. Mã OTP đã được gửi tới email của bạn.', result);
});

const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const result = await authService.verifyOtp({ email, otp });
  ApiResponse.success(res, 200, result.message, null);
});

const resendOtp = asyncHandler(async (req, res) => {
  const { email, type } = req.body;
  const result = await authService.resendOtp({ email, type });
  ApiResponse.success(res, 200, result.message, null);
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });
  ApiResponse.success(res, 200, 'Đăng nhập thành công', result);
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const result = await authService.forgotPassword({ email });
  ApiResponse.success(res, 200, result.message, null);
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, new_password } = req.body;
  const result = await authService.resetPassword({ email, otp, new_password });
  ApiResponse.success(res, 200, result.message, null);
});

const logout = asyncHandler(async (_req, res) => {
  ApiResponse.success(res, 200, 'Đăng xuất thành công', null);
});

const changeFirstPassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;
  const result = await authService.changeFirstPassword(req.user._id, {
    current_password,
    new_password,
  });
  ApiResponse.success(res, 200, result.message, { user: result.user });
});

/**
 * POST /api/auth/change-password — Đổi mật khẩu chủ động khi đang đăng nhập (HIGH-08 / Q4c)
 */
const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;
  const result = await authService.changePassword(req.user._id, {
    current_password,
    new_password,
  });
  ApiResponse.success(res, 200, result.message, { user: result.user });
});

const verifyStaffInvite = asyncHandler(async (req, res) => {
  const result = await staffInviteService.verifyStaffInviteToken(req.query.token);
  ApiResponse.success(res, 200, 'Liên kết đặt mật khẩu hợp lệ', result);
});

const completeStaffInvite = asyncHandler(async (req, res) => {
  const { token, new_password } = req.body;
  const result = await staffInviteService.completeStaffInvitePassword({ token, new_password });
  ApiResponse.success(res, 200, result.message, { email: result.email });
});

module.exports = {
  register,
  verifyOtp,
  resendOtp,
  login,
  forgotPassword,
  resetPassword,
  logout,
  changeFirstPassword,
  changePassword,
  verifyStaffInvite,
  completeStaffInvite,
};
