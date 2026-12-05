const express = require('express');
const router = express.Router();
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const { uploadAlbumPhotos } = require('../middlewares/album-upload.middleware');
const albumController = require('../controllers/album.controller');
const {
  createAlbumValidation,
  updateAlbumValidation,
  assignPhotoValidation,
  removeAssignmentValidation,
} = require('../validations/albums.validation');

const staffGuard = [authenticate, requireStaffOrAdmin];

// Danh sách đợt khởi hành hoàn thành đủ điều kiện tạo album
router.get(
  '/departures',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_ALBUM_VIEW),
  albumController.getCompletedDepartures
);

// Tạo Album mới cho đợt khởi hành
router.post(
  '/',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_ALBUM_CREATE),
  createAlbumValidation,
  validate,
  albumController.createAlbum
);

// Chi tiết Album
router.get(
  '/:albumId',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_ALBUM_VIEW),
  albumController.getAlbumDetail
);

// Cập nhật Album
router.put(
  '/:albumId',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_ALBUM_UPDATE),
  updateAlbumValidation,
  validate,
  albumController.updateAlbum
);

// Tải ảnh lên Album (dùng middleware upload tách biệt — MED-01)
router.post(
  '/:albumId/photos',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_PHOTO_UPLOAD),
  uploadAlbumPhotos,
  albumController.uploadPhotos
);

// Lấy danh sách ảnh trong Album
router.get(
  '/:albumId/photos',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_ALBUM_VIEW),
  albumController.getAlbumPhotos
);

// Cập nhật thông tin ảnh
router.put(
  '/photos/:photoId',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_PHOTO_UPLOAD),
  albumController.updatePhoto
);

// Xóa ảnh khỏi Album
router.delete(
  '/photos/:photoId',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_PHOTO_DELETE),
  albumController.deletePhoto
);

// Gắn ảnh riêng cho khách hàng
router.post(
  '/photos/:photoId/assign',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_PHOTO_ASSIGN),
  assignPhotoValidation,
  validate,
  albumController.assignPhoto
);

// Gỡ ảnh riêng khỏi khách hàng
router.delete(
  '/photos/:photoId/assign',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_PHOTO_ASSIGN),
  removeAssignmentValidation,
  validate,
  albumController.removePhotoAssignment
);

// Danh sách khách hàng của đợt khởi hành + số ảnh gắn
router.get(
  '/:albumId/customers',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_ALBUM_VIEW),
  albumController.getDepartureCustomers
);

module.exports = router;
