const express = require('express');
const router = express.Router();
const guideController = require('./guide.controller');
const { authenticate } = require('../authorization/middlewares/authenticate');
const requirePermission = require('../authorization/middlewares/requirePermission');
const { PERMISSIONS } = require('../authorization/constants/permissionCodes');

router.use(authenticate);

// Danh sách hồ sơ HDV
router.get('/guides', requirePermission(PERMISSIONS.GUIDE_VIEW), guideController.listGuides);

// Bật/tắt cờ HDV và cập nhật hồ sơ chuyên môn
router.put('/guides/:userId', requirePermission(PERMISSIONS.GUIDE_MANAGE), guideController.updateGuideProfile);
router.post('/guides/:userId', requirePermission(PERMISSIONS.GUIDE_MANAGE), guideController.updateGuideProfile);

// Phân công nhiều HDV & 1 Trưởng đoàn tạm thời (LEAD) theo departureId hoặc journeyId
router.put(
  '/departures/:id/guides',
  requirePermission([PERMISSIONS.JOURNEY_ASSIGN_GUIDE, PERMISSIONS.JOURNEY_ADMIN]),
  guideController.assignGuidesByDeparture
);
router.put(
  '/journeys/:journeyId/guides',
  requirePermission([PERMISSIONS.JOURNEY_ASSIGN_GUIDE, PERMISSIONS.JOURNEY_ADMIN]),
  guideController.assignGuidesByJourney
);

module.exports = router;
