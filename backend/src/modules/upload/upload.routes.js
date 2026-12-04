const express = require('express');
const router = express.Router();
const { upload } = require('../../middlewares/upload.middleware');
const { authenticate } = require('../authorization/middlewares/authenticate');
const requirePermission = require('../authorization/middlewares/requirePermission');
const { PERMISSIONS } = require('../authorization/constants/permissionCodes');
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

module.exports = router;
