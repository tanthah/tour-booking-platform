const { uploadToCloudinary } = require('../../infrastructure/storage/cloudinary.service');
const { uploadAudioToCloudinary } = require('../../infrastructure/storage/upload.middleware');
const { resolveCloudinaryFolder } = require('../../config/cloudinary.config');
const ApiResponse = require('../../common/utils/api-response');
const asyncHandler = require('../../common/utils/async-handler');

/**
 * Controller: Upload một ảnh lên Cloudinary và trả về URL
 * HTTP Method: POST /api/upload/image?folder=<tours|articles|categories|banners|destinations|settings|reviews|souvenirs|avatars>
 */
const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return ApiResponse.error(res, 400, 'Vui lòng chọn file ảnh để upload');
  }

  const targetFolder = resolveCloudinaryFolder(req.query.folder || req.body?.folder);
  const result = await uploadToCloudinary(req.file.buffer, targetFolder);

  ApiResponse.success(res, 200, 'Upload ảnh thành công', {
    url: result.secure_url,
    public_id: result.public_id,
  });
});

/**
 * Controller: Upload nhiều ảnh lên Cloudinary và trả về danh sách URL
 * HTTP Method: POST /api/upload/images?folder=<tours|articles|categories|banners|destinations|settings|reviews|souvenirs|avatars>
 */
const uploadMultipleImages = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return ApiResponse.error(res, 400, 'Vui lòng chọn ít nhất 1 file ảnh để upload');
  }

  const targetFolder = resolveCloudinaryFolder(req.query.folder || req.body?.folder);
  const uploadPromises = req.files.map((file) =>
    uploadToCloudinary(file.buffer, targetFolder)
  );
  const results = await Promise.all(uploadPromises);

  const images = results.map((result) => ({
    url: result.secure_url,
    public_id: result.public_id,
  }));

  ApiResponse.success(res, 200, 'Upload ảnh thành công', images);
});

/**
 * Controller: Upload file âm thanh thông báo (MP3/WAV/OGG, tối đa 2MB) lên Cloudinary
 * HTTP Method: POST /api/upload/audio?folder=settings
 */
const uploadAudio = asyncHandler(async (req, res) => {
  if (!req.file) {
    return ApiResponse.error(res, 400, 'Vui lòng chọn file âm thanh để upload');
  }

  const targetFolder = resolveCloudinaryFolder(req.query.folder || req.body?.folder || 'settings');
  const result = await uploadAudioToCloudinary(req.file.buffer, targetFolder);

  ApiResponse.success(res, 200, 'Upload âm thanh thành công', {
    url: result.secure_url,
    public_id: result.public_id,
  });
});

module.exports = { uploadImage, uploadMultipleImages, uploadAudio };
