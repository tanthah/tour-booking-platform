const customerProfileService = require('../services/customer-profile.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');
const { uploadToCloudinary } = require('../../../infrastructure/storage/upload.middleware');
const { CLOUDINARY_FOLDERS } = require('../../../config/cloudinary.config');
const { safeDeleteFromCloudinary } = require('../../../infrastructure/storage/cloudinary.service');

const getProfile = asyncHandler(async (req, res) => {
  const user = await customerProfileService.getProfile(req.user._id);
  ApiResponse.success(res, 200, 'Lấy thông tin thành công', user);
});

const updateProfile = asyncHandler(async (req, res) => {
  const updateData = { ...req.body };
  let uploadedResult = null;

  if (req.file) {
    uploadedResult = await uploadToCloudinary(req.file.buffer, CLOUDINARY_FOLDERS.AVATARS);
    updateData.avatar_url = uploadedResult.secure_url;
    updateData.avatar_public_id = uploadedResult.public_id;
  }

  try {
    const user = await customerProfileService.updateProfile(req.user._id, updateData);
    ApiResponse.success(res, 200, 'Cập nhật thông tin thành công', user);
  } catch (error) {
    if (uploadedResult?.public_id) {
      await safeDeleteFromCloudinary(uploadedResult.public_id);
    }
    throw error;
  }
});

const updateAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    return ApiResponse.error(res, 400, 'Vui lòng chọn file ảnh đại diện để cập nhật');
  }

  const uploadedResult = await uploadToCloudinary(req.file.buffer, CLOUDINARY_FOLDERS.AVATARS);

  try {
    const user = await customerProfileService.updateProfile(req.user._id, {
      avatar_url: uploadedResult.secure_url,
      avatar_public_id: uploadedResult.public_id,
    });
    ApiResponse.success(res, 200, 'Cập nhật ảnh đại diện thành công', user);
  } catch (error) {
    if (uploadedResult?.public_id) {
      await safeDeleteFromCloudinary(uploadedResult.public_id);
    }
    throw error;
  }
});

module.exports = {
  getProfile,
  updateProfile,
  updateAvatar,
};
