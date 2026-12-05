const User = require('../auth/models/user.model');
const authService = require('../auth/services/auth.service');
const userQueryService = require('../auth/services/user-query.service');
const permissionService = require('../authorization/services/permission.service');
const { extractPublicIdFromUrl, cleanupRemovedImages } = require('../../infrastructure/storage/cloudinary.service');

/**
 * Service quản lý Hồ sơ người dùng (phần Auth đã tách sang modules/auth/services/auth.service.js ở Phase 18).
 * Giữ delegate tạm cho các lời gọi auth từ test/module cũ đến Phase 19/25.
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

  async getProfile(userId) {
    const user = await userQueryService.findById(userId, { populateAuth: true });
    if (!user) {
      const error = new Error('Tài khoản không tồn tại');
      error.statusCode = 404;
      throw error;
    }
    return await permissionService.buildAuthUserPayload(user);
  }

  async updateProfile(userId, updateData) {
    const allowedFields = [
      'full_name',
      'phone',
      'avatar_url',
      'avatar_public_id',
      'date_of_birth',
      'address',
      'gender',
      'id_number',
    ];
    const filteredData = {};
    Object.keys(updateData).forEach((key) => {
      if (allowedFields.includes(key)) {
        filteredData[key] = updateData[key];
      }
    });

    const existingUser = await User.findOne({ _id: userId, deleted_at: null }).select(
      'avatar_url avatar_public_id'
    );
    if (!existingUser) {
      const error = new Error('Tài khoản không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    if (
      filteredData.avatar_url !== undefined &&
      filteredData.avatar_url !== existingUser.avatar_url &&
      filteredData.avatar_public_id === undefined
    ) {
      filteredData.avatar_public_id = extractPublicIdFromUrl(filteredData.avatar_url) || null;
    }

    const user = await User.findOneAndUpdate(
      { _id: userId, deleted_at: null },
      filteredData,
      { new: true, runValidators: true }
    ).select('-password_hash');

    if (filteredData.avatar_url !== undefined) {
      await cleanupRemovedImages(
        [{ url: existingUser.avatar_url, public_id: existingUser.avatar_public_id }],
        [{ url: user.avatar_url, public_id: user.avatar_public_id }]
      );
    }

    return user;
  }
}

module.exports = new UserService();
