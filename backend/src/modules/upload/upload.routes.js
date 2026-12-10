const express = require('express');
const router = express.Router();
const { upload, audioUpload } = require('../../infrastructure/storage/upload.middleware');
const { authenticate } = require('../../common/middlewares/auth.middleware');
const requirePermission = require('../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../common/constants/permission-keys');
const uploadController = require('./upload.controller');

// Endpoint upload một ảnh (yêu cầu đăng nhập + quyền upload.image)
router.post(
  '/image',
  authenticate,
  requirePermission(PERMISSIONS.UPLOAD_IMAGE),
  upload.single('image'),
  uploadController.uploadImage
);

// Endpoint upload nhiều ảnh (tối đa 10 ảnh, yêu cầu đăng nhập + quyền upload.image)
router.post(
  '/images',
  authenticate,
  requirePermission(PERMISSIONS.UPLOAD_IMAGE),
  upload.array('images', 10),
  uploadController.uploadMultipleImages
);

// Endpoint upload âm thanh thông báo (yêu cầu đăng nhập + quyền settings.manage hoặc upload.image)
router.post(
  '/audio',
  authenticate,
  requirePermission([PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.UPLOAD_IMAGE]),
  audioUpload.single('audio'),
  uploadController.uploadAudio
);

module.exports = router;
