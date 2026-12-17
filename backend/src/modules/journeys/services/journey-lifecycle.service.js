const TourJourney = require('../models/tourJourney.model');
const JourneyStop = require('../models/journeyStop.model');
const JourneyLog = require('../models/journeyLog.model');
const bookingAdminService = require('../../bookings/services/booking-admin.service');
const journeyNotificationService = require('./journey-notification.service');
const { emitJourneyEvent } = require('../../../infrastructure/realtime/journey.gateway');
const {
  STOP_STATUS_LABELS,
  assertCanOperate,
  recalculateJourneyProgress,
  toLocalDateStr,
  createHttpError,
} = require('./journey.helper');

class JourneyLifecycleService {
  /**
   * Nhân viên hướng dẫn bấm "Bắt đầu hành trình"
   * - Chỉ cho phép từ ngày khởi hành địa phương (Asia/Ho_Chi_Minh)
   * - Điểm đầu tiên (chưa bị bỏ qua) tự động chuyển sang TRAVELLING
   */
  async startJourney(journeyId, actor, { version, note = '', io = null } = {}) {
    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null }).populate('departure_id');
    if (!journey) {
      throw createHttpError(404, 'Hành trình không tồn tại');
    }

    const { isAdmin, isGuide } = await assertCanOperate(actor, journey);

    if (journey.status === 'CANCELLED') {
      throw createHttpError(400, 'Hành trình đã bị hủy, không thể bắt đầu');
    }
    if (journey.status !== 'NOT_STARTED') {
      throw createHttpError(400, 'Hành trình đã được bắt đầu hoặc đã kết thúc');
    }

    const todayLocal = toLocalDateStr(new Date());
    const depLocal = journey.departure_id?.start_datetime
      ? toLocalDateStr(journey.departure_id.start_datetime)
      : '';

    if (depLocal && todayLocal < depLocal) {
      throw createHttpError(
        400,
        `Chưa đến ngày khởi hành (${depLocal}). Chỉ có thể bắt đầu hành trình vào đúng ngày khởi hành.`
      );
    }

    const filter = { _id: journeyId, status: 'NOT_STARTED', deleted_at: null };
    if (version !== undefined && version !== null) {
      filter.version = Number(version);
    }

    const now = new Date();
    const updatedJourney = await TourJourney.findOneAndUpdate(
      filter,
      {
        $set: { status: 'IN_PROGRESS', started_at: now },
        $inc: { version: 1 },
      },
      { new: true }
    );

    if (!updatedJourney) {
      throw createHttpError(409, 'Hành trình đã được cập nhật bởi thao tác khác. Vui lòng tải lại dữ liệu.');
    }

    // Chuyển điểm đầu tiên hợp lệ (PENDING) sang Đang di chuyển (TRAVELLING)
    const firstStop = await JourneyStop.findOne({
      journey_id: journeyId,
      status: 'PENDING',
    }).sort({ order: 1 });

    let updatedFirstStop = null;
    if (firstStop) {
      updatedFirstStop = await JourneyStop.findOneAndUpdate(
        { _id: firstStop._id, status: 'PENDING' },
        { $set: { status: 'TRAVELLING', departed_at: now }, $inc: { version: 1 } },
        { new: true }
      ).lean();

      await JourneyLog.create({
        journey_id: journeyId,
        stop_id: firstStop._id,
        performed_by: actor._id,
        action: 'STOP_STATUS_CHANGED',
        old_value: { status: 'PENDING' },
        new_value: { status: 'TRAVELLING', departed_at: now },
        reason: 'Tự động chuyển khi bắt đầu hành trình',
        note,
      });
    }

    await JourneyLog.create({
      journey_id: journeyId,
      stop_id: null,
      performed_by: actor._id,
      action: !isGuide && isAdmin ? 'ADMIN_INTERVENTION' : 'JOURNEY_STARTED',
      old_value: { status: 'NOT_STARTED' },
      new_value: { status: 'IN_PROGRESS', started_at: now },
      reason: 'Nhân viên bắt đầu hành trình',
      note,
    });

    const { progress, stats } = await recalculateJourneyProgress(journeyId);

    emitJourneyEvent(io, journeyId, 'journey:started', {
      status: 'IN_PROGRESS',
      started_at: now,
      progress,
      stats,
      firstStop: updatedFirstStop,
    });
    emitJourneyEvent(io, journeyId, 'journey:status_updated', {
      status: 'IN_PROGRESS',
      progress,
      stats,
    });
    if (updatedFirstStop) {
      emitJourneyEvent(io, journeyId, 'journey:stop_updated', {
        stop: updatedFirstStop,
        progress,
        stats,
      });
    }

    await journeyNotificationService.createAndBroadcast({
      io,
      journeyId,
      departureId: journey.departure_id._id || journey.departure_id,
      type: 'JOURNEY_STARTED',
      title: 'Hành trình đã bắt đầu',
      message: updatedFirstStop
        ? `Đoàn đã bắt đầu hành trình và đang di chuyển đến: ${updatedFirstStop.name}.`
        : 'Đoàn đã chính thức bắt đầu hành trình.',
      metadata: { started_at: now, stop_id: updatedFirstStop?._id || null },
    });

    return {
      journey: updatedJourney,
      first_stop: updatedFirstStop,
      progress,
      stats,
    };
  }

  /**
   * Kết thúc toàn bộ hành trình
   * - Không cho phép nếu còn điểm đang VISITING, TRAVELLING hoặc PENDING
   */
  async completeJourney(journeyId, actor, { reason = '', note = '', version, io = null } = {}) {
    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null });
    if (!journey) {
      throw createHttpError(404, 'Hành trình không tồn tại');
    }

    const { isAdmin, isGuide } = await assertCanOperate(actor, journey);

    if (journey.status !== 'IN_PROGRESS') {
      throw createHttpError(400, 'Chỉ có thể kết thúc hành trình đang diễn ra');
    }

    const stops = await JourneyStop.find({ journey_id: journeyId }).lean();
    const visitingOrTravelling = stops.filter((s) => ['VISITING', 'TRAVELLING'].includes(s.status));
    if (visitingOrTravelling.length > 0) {
      throw createHttpError(
        400,
        `Không thể kết thúc hành trình vì địa điểm "${visitingOrTravelling[0].name}" vẫn đang "${STOP_STATUS_LABELS[visitingOrTravelling[0].status]}".`
      );
    }

    const pendingStops = stops.filter((s) => s.status === 'PENDING');
    if (pendingStops.length > 0) {
      throw createHttpError(
        400,
        `Còn ${pendingStops.length} điểm dừng chưa thực hiện (${pendingStops[0].name}...). Vui lòng hoàn thành hoặc bỏ qua kèm lý do trước khi kết thúc hành trình.`
      );
    }

    const filter = { _id: journeyId, status: 'IN_PROGRESS', deleted_at: null };
    if (version !== undefined && version !== null) {
      filter.version = Number(version);
    }

    const now = new Date();
    const updatedJourney = await TourJourney.findOneAndUpdate(
      filter,
      { $set: { status: 'COMPLETED', completed_at: now }, $inc: { version: 1 } },
      { new: true }
    );

    if (!updatedJourney) {
      throw createHttpError(409, 'Hành trình đã được cập nhật bởi thao tác khác. Vui lòng tải lại dữ liệu.');
    }

    await JourneyLog.create({
      journey_id: journeyId,
      stop_id: null,
      performed_by: actor._id,
      action: !isGuide && isAdmin ? 'ADMIN_INTERVENTION' : 'JOURNEY_COMPLETED',
      old_value: { status: 'IN_PROGRESS' },
      new_value: { status: 'COMPLETED', completed_at: now },
      reason: reason.trim() || 'Nhân viên xác nhận hoàn thành toàn bộ hành trình',
      note: note.trim(),
    });

    // Tự động chuyển các đơn CONFIRMED (không có yêu cầu hủy chờ xử lý / không phải AWAITING_STAFF) sang COMPLETED
    try {
      await bookingAdminService.completeEligibleOrdersForDeparture({
        departureId: journey.departure_id?._id || journey.departure_id,
        journeyId: updatedJourney._id,
        actorId: actor?._id || null,
        completedAt: now,
      });
    } catch (orderSyncErr) {
      console.error('[Journey] Lỗi tự động chuyển đơn sang COMPLETED:', orderSyncErr.message);
    }

    const { progress, stats } = await recalculateJourneyProgress(journeyId);

    emitJourneyEvent(io, journeyId, 'journey:completed', {
      status: 'COMPLETED',
      completed_at: now,
      progress,
      stats,
    });
    emitJourneyEvent(io, journeyId, 'journey:status_updated', {
      status: 'COMPLETED',
      progress,
      stats,
    });

    await journeyNotificationService.createAndBroadcast({
      io,
      journeyId,
      departureId: journey.departure_id,
      type: 'JOURNEY_COMPLETED',
      title: 'Hành trình đã hoàn thành',
      message: 'Toàn bộ hành trình tham quan đã hoàn thành. Cảm ơn quý khách đã đồng hành cùng TourGo!',
      metadata: { completed_at: now },
    });

    return { journey: updatedJourney, progress, stats };
  }
}

module.exports = new JourneyLifecycleService();
