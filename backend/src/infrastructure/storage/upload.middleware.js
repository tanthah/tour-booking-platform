const multer = require('multer');
const { cloudinary } = require('../../config/cloudinary.config');

// Cấu hình Multer sử dụng Memory Storage (lưu file tạm trong bộ nhớ RAM)
const storage = multer.memoryStorage();

/**
 * Bộ lọc file: chỉ cho phép upload các định dạng ảnh hợp lệ
 */
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error('Chỉ chấp nhận file ảnh định dạng JPEG, PNG hoặc WebP');
    error.statusCode = 400;
    cb(error, false);
  }
};

// Middleware Multer xử lý upload file đơn/nhiều ảnh
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // Giới hạn dung lượng tối đa 5MB
  },
});

/**
 * Middleware cho phép endpoint nhận cả JSON truyền thống lẫn multipart/form-data đính kèm nhiều ảnh.
 * @param {string} fieldName - Tên trường file trong multipart form
 * @param {number} maxCount - Số lượng ảnh tối đa cho phép
 */
const uploadOptionalArray = (fieldName = 'images', maxCount = 5) => (req, res, next) => {
  if (req.is('multipart/form-data')) {
    return upload.array(fieldName, maxCount)(req, res, next);
  }
  return next();
};

/**
 * Hàm upload buffer ảnh lên Cloudinary và trả về kết quả
 * @param {Buffer} fileBuffer - Buffer dữ liệu file ảnh
 * @param {string} folder - Thư mục lưu trên Cloudinary
 * @returns {Promise<object>} Kết quả upload từ Cloudinary (secure_url, public_id, ...)
 */
const uploadToCloudinary = (fileBuffer, folder = 'tour-booking') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );
    uploadStream.end(fileBuffer);
  });
};

// Middleware Multer xử lý upload file âm thanh thông báo (tối đa 2MB)
const audioFileFilter = (req, file, cb) => {
  const allowedTypes = [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/ogg',
    'audio/webm',
  ];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error('Chỉ chấp nhận file âm thanh định dạng MP3, WAV hoặc OGG');
    error.statusCode = 400;
    cb(error, false);
  }
};

const audioUpload = multer({
  storage,
  fileFilter: audioFileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // Giới hạn tối đa 2MB cho âm thanh thông báo
  },
});

/**
 * Hàm upload buffer âm thanh lên Cloudinary (Cloudinary lưu audio dưới resource_type = 'video')
 */
const uploadAudioToCloudinary = (fileBuffer, folder = 'tour-booking/settings') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'video',
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );
    uploadStream.end(fileBuffer);
  });
};

/**
 * Hàm xóa tài nguyên trên Cloudinary theo public_id
 * @param {string} publicId - Public ID trên Cloudinary
 * @param {{ resourceType?: 'image' | 'video' | 'raw' }} [options]
 */
const deleteFromCloudinary = async (publicId, options = {}) => {
  try {
    const destroyOptions = options.resourceType ? { resource_type: options.resourceType } : undefined;
    const result = await cloudinary.uploader.destroy(publicId, destroyOptions);
    return result;
  } catch (error) {
    console.error('Lỗi khi xóa tài nguyên trên Cloudinary:', error.message);
    throw error;
  }
};

module.exports = {
  upload,
  audioUpload,
  uploadOptionalArray,
  uploadToCloudinary,
  uploadAudioToCloudinary,
  deleteFromCloudinary,
};
