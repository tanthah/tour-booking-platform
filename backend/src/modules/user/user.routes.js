const express = require('express');
const router = express.Router();
const userController = require('./user.controller');
const { authenticate } = require('../../common/middlewares/auth.middleware');
const { upload } = require('../../infrastructure/storage/upload.middleware');

// Chỉ giữ lại các endpoint Hồ sơ cá nhân (/me, /me/avatar) — sẽ tách tiếp sang modules/customers ở Phase 19
router.get('/me', authenticate, userController.getProfile);
router.patch('/me', authenticate, upload.single('avatar'), userController.updateProfile);
router.patch('/me/avatar', authenticate, upload.single('avatar'), userController.updateAvatar);

module.exports = router;
