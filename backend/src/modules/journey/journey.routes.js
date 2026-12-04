const express = require('express');
const router = express.Router();
const journeyController = require('./journey.controller');
const { authenticate } = require('../authorization/middlewares/authenticate');
const requirePermission = require('../authorization/middlewares/requirePermission');
const requireTourLead = require('../authorization/middlewares/requireTourLead');
const { PERMISSIONS } = require('../authorization/constants/permissionCodes');
const validate = require('../../middlewares/validate.middleware');
const {
  journeyIdValidation,
  notificationParamsValidation,
  startJourneyValidation,
  completeJourneyValidation,
  updateStopStatusValidation,
  skipStopValidation,
  addStopValidation,
  reorderStopsValidation,
  adjustStopTimeValidation,
  updateStopNoteValidation,
  listJourneysQueryValidation,
} = require('./journey.validation');

// Tất cả endpoints hành trình đều yêu cầu đăng nhập
router.use(authenticate);

// ============ ROUTES KHÁCH HÀNG & NHÂN VIÊN (Đặt trước /:journeyId) ============

// Danh sách hành trình của khách hàng hiện tại
router.get('/my', journeyController.getMyJourneys);

// Danh sách hành trình được phân công cho nhân viên hướng dẫn
router.get(
  '/assigned',
  requirePermission([PERMISSIONS.JOURNEY_VIEW, PERMISSIONS.JOURNEY_ADMIN]),
  listJourneysQueryValidation,
  validate,
  journeyController.getAssignedJourneys
);

// ============ ROUTES CHI TIẾT & THAO TÁC HÀNH TRÌNH ============

// Chi tiết hành trình + stops + tiến độ (backend kiểm tra quyền xem)
router.get('/:journeyId', journeyIdValidation, validate, journeyController.getJourneyDetail);

// Thông báo của hành trình
router.get(
  '/:journeyId/notifications',
  journeyIdValidation,
  validate,
  journeyController.getJourneyNotifications
);
router.patch(
  '/:journeyId/notifications/read-all',
  journeyIdValidation,
  validate,
  journeyController.markAllNotificationsRead
);
router.patch(
  '/:journeyId/notifications/:notifId/read',
  notificationParamsValidation,
  validate,
  journeyController.markNotificationRead
);

// Thao tác cập nhật hành trình (yêu cầu journey.manage hoặc journey.admin; kiểm tra HDV phân công ở service)
const requireJourneyManage = requirePermission([PERMISSIONS.JOURNEY_MANAGE, PERMISSIONS.JOURNEY_ADMIN]);

router.post(
  '/:journeyId/start',
  requireJourneyManage,
  startJourneyValidation,
  validate,
  journeyController.startJourney
);

router.post(
  '/:journeyId/complete',
  requireJourneyManage,
  completeJourneyValidation,
  validate,
  journeyController.completeJourney
);

// Thao tác cấp Trưởng đoàn tạm thời theo từng chuyến (GĐ10: journey.manage + requireTourLead)
router.post(
  '/:journeyId/lead-actions/start',
  requireJourneyManage,
  requireTourLead,
  startJourneyValidation,
  validate,
  journeyController.startJourney
);
router.post(
  '/:journeyId/lead-actions/complete',
  requireJourneyManage,
  requireTourLead,
  completeJourneyValidation,
  validate,
  journeyController.completeJourney
);

// Điều chỉnh lịch trình & cập nhật trạng thái điểm dừng
router.post(
  '/:journeyId/stops',
  requireJourneyManage,
  addStopValidation,
  validate,
  journeyController.addStop
);

router.patch(
  '/:journeyId/stops/reorder',
  requireJourneyManage,
  reorderStopsValidation,
  validate,
  journeyController.reorderStops
);

router.patch(
  '/:journeyId/stops/:stopId/status',
  requireJourneyManage,
  updateStopStatusValidation,
  validate,
  journeyController.updateStopStatus
);

router.patch(
  '/:journeyId/stops/:stopId/skip',
  requireJourneyManage,
  skipStopValidation,
  validate,
  journeyController.skipStop
);

router.patch(
  '/:journeyId/stops/:stopId/time',
  requireJourneyManage,
  adjustStopTimeValidation,
  validate,
  journeyController.adjustStopTime
);

router.patch(
  '/:journeyId/stops/:stopId/note',
  requireJourneyManage,
  updateStopNoteValidation,
  validate,
  journeyController.updateStopNote
);

module.exports = router;
