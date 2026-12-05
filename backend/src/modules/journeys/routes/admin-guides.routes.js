const express = require('express');
const router = express.Router();
const adminGuidesController = require('../controllers/admin-guides.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

const guardGuideView = [authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.GUIDE_VIEW)];
const guardGuideManage = [authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.GUIDE_MANAGE)];
const guardAssignGuide = [
  authenticate,
  requireStaffOrAdmin,
  requirePermission([PERMISSIONS.JOURNEY_ASSIGN_GUIDE, PERMISSIONS.JOURNEY_ADMIN]),
];

// Danh sách hồ sơ HDV
router.get('/guides', ...guardGuideView, adminGuidesController.listGuides);

// Bật/tắt cờ HDV và cập nhật hồ sơ chuyên môn
router.put('/guides/:userId', ...guardGuideManage, adminGuidesController.updateGuideProfile);
router.post('/guides/:userId', ...guardGuideManage, adminGuidesController.updateGuideProfile);

// Phân công nhiều HDV & 1 Trưởng đoàn tạm thời (LEAD) theo departureId hoặc journeyId
router.put('/departures/:id/guides', ...guardAssignGuide, adminGuidesController.assignGuidesByDeparture);
router.put('/journeys/:journeyId/guides', ...guardAssignGuide, adminGuidesController.assignGuidesByJourney);

module.exports = router;
