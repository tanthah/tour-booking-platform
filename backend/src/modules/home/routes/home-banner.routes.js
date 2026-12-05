const express = require('express');
const router = express.Router();
const homeBannerController = require('../controllers/home-banner.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

// Public route: Trang chủ lấy danh sách banner đang hoạt động
router.get('/public', homeBannerController.getPublicBanners);

// Protected routes: Admin quản lý banner trang chủ (Default-Deny)
router.use(authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.SETTINGS_MANAGE));

router.get('/', homeBannerController.getAllBanners);
router.post('/', homeBannerController.createBanner);
router.put('/:id', homeBannerController.updateBanner);
router.delete('/:id', homeBannerController.deleteBanner);

module.exports = router;
