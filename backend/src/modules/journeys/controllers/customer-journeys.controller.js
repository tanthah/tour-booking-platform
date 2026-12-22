const asyncHandler = require('../../../common/utils/async-handler');
const ApiResponse = require('../../../common/utils/api-response');
const journeyQueryService = require('../services/journey-query.service');
const journeyLifecycleService = require('../services/journey-lifecycle.service');
const journeyStopService = require('../services/journey-stop.service');
const journeyScheduleService = require('../services/journey-schedule.service');
const journeyNotificationService = require('../services/journey-notification.service');
const { createHttpError } = require('../services/journey.helper');

/**
 * GET /api/journeys/my — Danh sách hành trình của khách hàng hiện tại
 */
const getMyJourneys = asyncHandler(async (req, res) => {
  const journeys = await journeyQueryService.getCustomerJourneys(req.user._id);
  return ApiResponse.success(res, 200, 'Lấy danh sách hành trình thành công', journeys);
});

/**
 * GET /api/journeys/assigned — Danh sách hành trình được phân công cho nhân viên
 */
const getAssignedJourneys = asyncHandler(async (req, res) => {
  const result = await journeyQueryService.getAssignedJourneys(req.user, req.query);
  return ApiResponse.success(res, 200, 'Lấy danh sách hành trình được phân công thành công', result);
});

/**
 * GET /api/journeys/:journeyId — Chi tiết hành trình + danh sách điểm + tiến độ
 */
const getJourneyDetail = asyncHandler(async (req, res) => {
  const result = await journeyQueryService.getJourneyDetail(req.params.journeyId, req.user);
  return ApiResponse.success(res, 200, 'Lấy chi tiết hành trình thành công', result);
});

/**
 * GET /api/journeys/:journeyId/notifications — Thông báo của hành trình cho user (MED-01: ủy quyền kiểm tra vào service)
 */
const getJourneyNotifications = asyncHandler(async (req, res) => {
  const notifications = await journeyQueryService.getJourneyNotificationsForUser(
    req.params.journeyId,
    req.user,
    req.query.limit
  );
  return ApiResponse.success(res, 200, 'Lấy thông báo hành trình thành công', notifications);
});

/**
 * PATCH /api/journeys/:journeyId/notifications/:notifId/read — Đánh dấu đã đọc 1 thông báo
 */
const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await journeyNotificationService.markAsRead(
    req.params.journeyId,
    req.params.notifId,
    req.user._id
  );
  if (!notif) throw createHttpError(404, 'Thông báo không tồn tại');
  return ApiResponse.success(res, 200, 'Đã đánh dấu đã đọc', notif);
});

/**
 * PATCH /api/journeys/:journeyId/notifications/read-all — Đánh dấu đọc tất cả thông báo
 */
const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await journeyNotificationService.markAllAsRead(req.params.journeyId, req.user._id);
  return ApiResponse.success(res, 200, 'Đã đánh dấu đọc toàn bộ thông báo', result);
});

/**
 * POST /api/journeys/:journeyId/start — Bắt đầu hành trình (Guide/Admin)
 */
const startJourney = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const result = await journeyLifecycleService.startJourney(req.params.journeyId, req.user, {
    version: req.body.version,
    note: req.body.note,
    io,
  });
  return ApiResponse.success(res, 200, 'Đã bắt đầu hành trình thành công', result);
});

/**
 * POST /api/journeys/:journeyId/complete — Kết thúc hành trình (Guide/Admin)
 */
const completeJourney = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const result = await journeyLifecycleService.completeJourney(req.params.journeyId, req.user, {
    version: req.body.version,
    reason: req.body.reason,
    note: req.body.note,
    io,
  });
  return ApiResponse.success(res, 200, 'Đã hoàn thành hành trình thành công', result);
});

/**
 * PATCH /api/journeys/:journeyId/stops/:stopId/status — Cập nhật trạng thái điểm dừng
 */
const updateStopStatus = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const result = await journeyStopService.updateStopStatus(req.params.journeyId, req.params.stopId, req.user, {
    status: req.body.status,
    reason: req.body.reason,
    note: req.body.note,
    version: req.body.version,
    is_exception: req.body.is_exception,
    io,
  });
  return ApiResponse.success(res, 200, 'Cập nhật trạng thái điểm dừng thành công', result);
});

/**
 * PATCH /api/journeys/:journeyId/stops/:stopId/skip — Bỏ qua điểm dừng (bắt buộc lý do)
 */
const skipStop = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const result = await journeyStopService.skipStop(req.params.journeyId, req.params.stopId, req.user, {
    reason: req.body.reason,
    note: req.body.note,
    version: req.body.version,
    io,
  });
  return ApiResponse.success(res, 200, 'Đã bỏ qua điểm dừng', result);
});

/**
 * POST /api/journeys/:journeyId/stops — Thêm điểm phát sinh (bắt buộc lý do)
 */
const addStop = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const result = await journeyScheduleService.addStop(req.params.journeyId, req.user, {
    ...req.body,
    io,
  });
  return ApiResponse.success(res, 201, 'Đã thêm điểm dừng phát sinh thành công', result);
});

/**
 * PATCH /api/journeys/:journeyId/stops/reorder — Thay đổi thứ tự các điểm (bắt buộc lý do)
 */
const reorderStops = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const result = await journeyScheduleService.reorderStops(req.params.journeyId, req.user, {
    ordered_stop_ids: req.body.ordered_stop_ids,
    reason: req.body.reason,
    note: req.body.note,
    version: req.body.version,
    io,
  });
  return ApiResponse.success(res, 200, 'Đã cập nhật thứ tự lịch trình thành công', result);
});

/**
 * PATCH /api/journeys/:journeyId/stops/:stopId/time — Điều chỉnh thời gian dự kiến (bắt buộc lý do)
 */
const adjustStopTime = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const result = await journeyScheduleService.adjustStopTime(req.params.journeyId, req.params.stopId, req.user, {
    planned_start: req.body.planned_start,
    planned_end: req.body.planned_end,
    reason: req.body.reason,
    note: req.body.note,
    version: req.body.version,
    io,
  });
  return ApiResponse.success(res, 200, 'Đã điều chỉnh thời gian dự kiến thành công', result);
});

/**
 * PATCH /api/journeys/:journeyId/stops/:stopId/note — Cập nhật ghi chú điểm dừng
 */
const updateStopNote = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const result = await journeyStopService.updateStopNote(req.params.journeyId, req.params.stopId, req.user, {
    note: req.body.note,
    reason: req.body.reason,
    version: req.body.version,
    io,
  });
  return ApiResponse.success(res, 200, 'Đã cập nhật ghi chú', result);
});

module.exports = {
  getMyJourneys,
  getAssignedJourneys,
  getJourneyDetail,
  getJourneyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  startJourney,
  completeJourney,
  updateStopStatus,
  skipStop,
  addStop,
  reorderStops,
  adjustStopTime,
  updateStopNote,
};
