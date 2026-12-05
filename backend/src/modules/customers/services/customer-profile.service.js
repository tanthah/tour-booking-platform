const User = require('../../auth/models/user.model');
const userQueryService = require('../../auth/services/user-query.service');
const permissionService = require('../../authorization/services/permission.service');
const { extractPublicIdFromUrl, cleanupRemovedImages } = require('../../../infrastructure/storage/cloudinary.service');

const PROFILE_ALLOWED_FIELDS = [
  'full_name',
  'phone',
  'avatar_url',
  'avatar_public_id',
  'date_of_birth',
  'address',
  'gender',
  'id_number',
];

/**
 * Service quản lý Hồ sơ cá nhân của người dùng/khách hàng (tách từ modules/user/user.service.js - Phase 19)
 */
class CustomerProfileService {
  async getProfile(userId) {
    const user = await userQueryService.findById(userId, { populateAuth: true });
    if (!user) {
      const error = new Error('Tài khoản không tồn tại');
      error.statusCode = 404;
      throw error;
    }
    return await permissionService.buildAuthUserPayload(user);
  }

  async updateProfile(userId, updateData = {}) {
    const setPayload = {};
    const unsetPayload = {};

    PROFILE_ALLOWED_FIELDS.forEach((key) => {
      if (updateData[key] === undefined) return;
      const value = updateData[key];

      // Chuẩn hóa giá trị rỗng cho trường nullable/enum để tránh lỗi Mongoose validator
      if (key === 'gender' && (value === '' || value === null)) {
        unsetPayload.gender = '';
        return;
      }
      if (key === 'date_of_birth' && (value === '' || value === null)) {
        setPayload.date_of_birth = null;
        return;
      }
      if (key === 'id_number' && value === '') {
        setPayload.id_number = null;
        return;
      }

      setPayload[key] = value;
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
      setPayload.avatar_url !== undefined &&
      setPayload.avatar_url !== existingUser.avatar_url &&
      setPayload.avatar_public_id === undefined
    ) {
      setPayload.avatar_public_id = extractPublicIdFromUrl(setPayload.avatar_url) || null;
    }

    const updateDoc = {};
    if (Object.keys(setPayload).length > 0) updateDoc.$set = setPayload;
    if (Object.keys(unsetPayload).length > 0) updateDoc.$unset = unsetPayload;

    const user = await User.findOneAndUpdate(
      { _id: userId, deleted_at: null },
      Object.keys(updateDoc).length > 0 ? updateDoc : {},
      { new: true, runValidators: true }
    ).select('-password_hash');

    if (setPayload.avatar_url !== undefined) {
      await cleanupRemovedImages(
        [{ url: existingUser.avatar_url, public_id: existingUser.avatar_public_id }],
        [{ url: user.avatar_url, public_id: user.avatar_public_id }]
      );
    }

    return user;
  }
}

module.exports = new CustomerProfileService();
