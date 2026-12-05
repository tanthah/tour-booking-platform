const express = require('express');
const router = express.Router();
const featuredDestinationController = require('../controllers/featured-destination.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

// Public route: Trang chủ lấy danh sách điểm đến nổi bật đang bật
router.get('/public', featuredDestinationController.getPublicDestinations);

// Protected routes: Admin quản lý mục điểm đến trang chủ (Default-Deny)
router.use(authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.SETTINGS_MANAGE));

router.get('/options', featuredDestinationController.getSourceOptions);
router.get('/', featuredDestinationController.getAllDestinations);
router.post('/', featuredDestinationController.createDestination);
router.put('/:id', featuredDestinationController.updateDestination);
router.delete('/:id', featuredDestinationController.deleteDestination);

module.exports = router;
