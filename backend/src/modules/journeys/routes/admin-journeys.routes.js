const express = require('express');
const router = express.Router();
const adminJourneysController = require('../controllers/admin-journeys.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  journeyIdValidation,
  createJourneyValidation,
  assignGuideValidation,
  cancelJourneyValidation,
  listJourneysQueryValidation,
} = require('../validations/journeys.validation');

// Bảo vệ Default-Deny 2 lớp: đăng nhập + nhân sự/quản trị viên
router.use(authenticate, requireStaffOrAdmin);

const requireJourneyAdmin = requirePermission(PERMISSIONS.JOURNEY_ADMIN);
const requireAssignGuide = requirePermission([PERMISSIONS.JOURNEY_ASSIGN_GUIDE, PERMISSIONS.JOURNEY_ADMIN]);

router.get('/', requireJourneyAdmin, listJourneysQueryValidation, validate, adminJourneysController.listAllJourneys);
router.get('/available-departures', requireJourneyAdmin, adminJourneysController.getAvailableDepartures);
router.get('/guides', requireAssignGuide, adminJourneysController.getAvailableGuides);
router.post('/create', requireJourneyAdmin, createJourneyValidation, validate, adminJourneysController.createJourney);

router.get('/:journeyId', requireJourneyAdmin, journeyIdValidation, validate, adminJourneysController.getJourneyDetailAdmin);
router.get('/:journeyId/logs', requireJourneyAdmin, journeyIdValidation, validate, adminJourneysController.getJourneyLogs);
router.patch('/:journeyId/assign-guide', requireAssignGuide, assignGuideValidation, validate, adminJourneysController.assignGuide);
router.patch('/:journeyId/cancel', requireJourneyAdmin, cancelJourneyValidation, validate, adminJourneysController.cancelJourney);

module.exports = router;
