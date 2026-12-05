const express = require('express');
const router = express.Router();
const customerJourneysController = require('../controllers/customer-journeys.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const requireTourLead = require('../middlewares/requireTourLead.middleware');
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
} = require('../validations/journeys.validation');

// Tất cả endpoints hành trình đều yêu cầu đăng nhập
router.use(authenticate);

// ============ ROUTES KHÁCH HÀNG & NHÂN VIÊN (Đặt trước /:journeyId) ============

// Danh sách hành trình của khách hàng hiện tại
router.get('/my', customerJourneysController.getMyJourneys);

// Danh sách hành trình được phân công cho nhân viên hướng dẫn
router.get(
  '/assigned',
  requirePermission([PERMISSIONS.JOURNEY_VIEW, PERMISSIONS.JOURNEY_ADMIN]),
  listJourneysQueryValidation,
  validate,
  customerJourneysController.getAssignedJourneys
);

// ============ ROUTES CHI TIẾT & THAO TÁC HÀNH TRÌNH ============

// Chi tiết hành trình + stops + tiến độ (backend kiểm tra quyền xem)
router.get('/:journeyId', journeyIdValidation, validate, customerJourneysController.getJourneyDetail);

// Thông báo của hành trình
router.get(
  '/:journeyId/notifications',
  journeyIdValidation,
  validate,
  customerJourneysController.getJourneyNotifications
);
router.patch(
  '/:journeyId/notifications/read-all',
  journeyIdValidation,
  validate,
  customerJourneysController.markAllNotificationsRead
);
router.patch(
  '/:journeyId/notifications/:notifId/read',
  notificationParamsValidation,
  validate,
  customerJourneysController.markNotificationRead
);

// Thao tác cập nhật hành trình (yêu cầu journey.manage hoặc journey.admin; kiểm tra HDV phân công ở service)
const requireJourneyManage = requirePermission([PERMISSIONS.JOURNEY_MANAGE, PERMISSIONS.JOURNEY_ADMIN]);

router.post(
  '/:journeyId/start',
  requireJourneyManage,
  startJourneyValidation,
  validate,
  customerJourneysController.startJourney
);

router.post(
  '/:journeyId/complete',
  requireJourneyManage,
  completeJourneyValidation,
  validate,
  customerJourneysController.completeJourney
);

// Thao tác cấp Trưởng đoàn tạm thời theo từng chuyến (GĐ10: journey.manage + requireTourLead)
router.post(
  '/:journeyId/lead-actions/start',
  requireJourneyManage,
  requireTourLead,
  startJourneyValidation,
  validate,
  customerJourneysController.startJourney
);
router.post(
  '/:journeyId/lead-actions/complete',
  requireJourneyManage,
  requireTourLead,
  completeJourneyValidation,
  validate,
  customerJourneysController.completeJourney
);

// Điều chỉnh lịch trình & cập nhật trạng thái điểm dừng
router.post(
  '/:journeyId/stops',
  requireJourneyManage,
  addStopValidation,
  validate,
  customerJourneysController.addStop
);

router.patch(
  '/:journeyId/stops/reorder',
  requireJourneyManage,
  reorderStopsValidation,
  validate,
  customerJourneysController.reorderStops
);

router.patch(
  '/:journeyId/stops/:stopId/status',
  requireJourneyManage,
  updateStopStatusValidation,
  validate,
  customerJourneysController.updateStopStatus
);

router.patch(
  '/:journeyId/stops/:stopId/skip',
  requireJourneyManage,
  skipStopValidation,
  validate,
  customerJourneysController.skipStop
);

router.patch(
  '/:journeyId/stops/:stopId/time',
  requireJourneyManage,
  adjustStopTimeValidation,
  validate,
  customerJourneysController.adjustStopTime
);

router.patch(
  '/:journeyId/stops/:stopId/note',
  requireJourneyManage,
  updateStopNoteValidation,
  validate,
  customerJourneysController.updateStopNote
);

module.exports = router;
