/**
 * Re-export tạm (Phase 1 -> xóa ở Phase 25).
 * Module mới hãy import từ ./cloudinary.config.
 */
const {
  CLOUDINARY_ROOT,
  CLOUDINARY_FOLDERS,
  FOLDER_WHITELIST,
  resolveCloudinaryFolder,
} = require('./cloudinary.config');

module.exports = {
  CLOUDINARY_ROOT,
  CLOUDINARY_FOLDERS,
  FOLDER_WHITELIST,
  resolveCloudinaryFolder,
};
