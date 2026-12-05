const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settings.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

// Public route: Lấy thông tin cài đặt (Header/Footer sử dụng)
router.get('/public', settingsController.getSettings);

// Protected route: Cập nhật thông tin cài đặt (JWT -> vai trò nhân viên/quản trị -> quyền settings.manage)
router.put(
  '/',
  authenticate,
  requireStaffOrAdmin,
  requirePermission(PERMISSIONS.SETTINGS_MANAGE),
  settingsController.updateSettings
);

module.exports = router;
