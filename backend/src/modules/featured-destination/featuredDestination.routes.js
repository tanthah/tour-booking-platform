const express = require('express');
const router = express.Router();
const featuredDestinationController = require('./featuredDestination.controller');
const { authenticate } = require('../authorization/middlewares/authenticate');
const requirePermission = require('../authorization/middlewares/requirePermission');
const { PERMISSIONS } = require('../authorization/constants/permissionCodes');

// Public route: Trang chủ lấy danh sách điểm đến nổi bật đang bật
router.get('/public', featuredDestinationController.getPublicDestinations);

// Protected routes: Admin quản lý mục điểm đến trang chủ
router.get('/options', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), featuredDestinationController.getSourceOptions);
router.get('/', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), featuredDestinationController.getAllDestinations);
router.post('/', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), featuredDestinationController.createDestination);
router.put('/:id', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), featuredDestinationController.updateDestination);
router.delete('/:id', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), featuredDestinationController.deleteDestination);

module.exports = router;
