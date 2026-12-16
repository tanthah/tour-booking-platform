const express = require('express');
const router = express.Router();
const pageBannerController = require('../controllers/page-banner.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

// Public route: Trang khách hàng lấy ảnh banner đơn theo mã trang (promotions, news)
router.get('/public/:pageKey', pageBannerController.getPublicPageBanner);

// Protected routes: Admin quản lý banner từng trang (Default-Deny)
router.use(authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.SETTINGS_MANAGE));

router.get('/', pageBannerController.getAllPageBanners);
router.put('/:pageKey', pageBannerController.upsertPageBanner);
router.delete('/:pageKey', pageBannerController.deletePageBanner);

module.exports = router;
