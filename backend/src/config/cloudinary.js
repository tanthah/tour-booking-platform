/**
 * Re-export tạm (Phase 1 -> xóa ở Phase 25).
 * Module mới hãy import { cloudinary } từ ./cloudinary.config.
 */
const { cloudinary } = require('./cloudinary.config');

module.exports = cloudinary;
