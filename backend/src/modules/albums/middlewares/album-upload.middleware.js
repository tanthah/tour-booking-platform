const multer = require('multer');

/**
 * Middleware upload nhiều ảnh cho Album kỷ niệm (tối đa 20 ảnh/lần, 10MB/ảnh).
 * Tách khỏi file routes để tuân thủ kiến trúc phân lớp (MED-01).
 */
const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const albumPhotoUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const error = new Error('Chỉ chấp nhận file ảnh định dạng JPEG, PNG hoặc WebP');
      error.statusCode = 400;
      cb(error, false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 20,
  },
});

const uploadAlbumPhotos = albumPhotoUpload.array('photos', 20);

module.exports = {
  uploadAlbumPhotos,
};
