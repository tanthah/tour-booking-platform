const express = require('express');
const router = express.Router();
const journeyAdminController = require('./journeyAdmin.controller');
const { authenticate } = require('../authorization/middlewares/authenticate');
const requirePermission = require('../authorization/middlewares/requirePermission');
const { PERMISSIONS } = require('../authorization/constants/permissionCodes');
const validate = require('../../middlewares/validate.middleware');
const {
  journeyIdValidation,
  createJourneyValidation,
  assignGuideValidation,
  cancelJourneyValidation,
  listJourneysQueryValidation,
} = require('./journey.validation');

// Tất cả routes quản trị hành trình yêu cầu đăng nhập
router.use(authenticate);

const requireJourneyAdmin = requirePermission(PERMISSIONS.JOURNEY_ADMIN);
const requireAssignGuide = requirePermission([PERMISSIONS.JOURNEY_ASSIGN_GUIDE, PERMISSIONS.JOURNEY_ADMIN]);

router.get('/', requireJourneyAdmin, listJourneysQueryValidation, validate, journeyAdminController.listAllJourneys);
router.get('/available-departures', requireJourneyAdmin, journeyAdminController.getAvailableDepartures);
router.get('/guides', requireAssignGuide, journeyAdminController.getAvailableGuides);
router.post('/create', requireJourneyAdmin, createJourneyValidation, validate, journeyAdminController.createJourney);

router.get('/:journeyId', requireJourneyAdmin, journeyIdValidation, validate, journeyAdminController.getJourneyDetailAdmin);
router.get('/:journeyId/logs', requireJourneyAdmin, journeyIdValidation, validate, journeyAdminController.getJourneyLogs);
router.patch('/:journeyId/assign-guide', requireAssignGuide, assignGuideValidation, validate, journeyAdminController.assignGuide);
router.patch('/:journeyId/cancel', requireJourneyAdmin, cancelJourneyValidation, validate, journeyAdminController.cancelJourney);

module.exports = router;
