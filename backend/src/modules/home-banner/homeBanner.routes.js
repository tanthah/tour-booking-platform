const express = require('express');
const router = express.Router();
const homeBannerController = require('./homeBanner.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const requirePermission = require('../../middlewares/requirePermission');
const { PERMISSIONS } = require('../../utils/permissionCodes');

// Public route: Trang chủ lấy danh sách banner đang hoạt động
router.get('/public', homeBannerController.getPublicBanners);

// Protected routes: Admin quản lý banner trang chủ
router.get('/', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), homeBannerController.getAllBanners);
router.post('/', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), homeBannerController.createBanner);
router.put('/:id', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), homeBannerController.updateBanner);
router.delete('/:id', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), homeBannerController.deleteBanner);

module.exports = router;
