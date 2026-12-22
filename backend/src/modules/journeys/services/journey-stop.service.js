const TourJourney = require('../models/tourJourney.model');
const JourneyStop = require('../models/journeyStop.model');
const JourneyLog = require('../models/journeyLog.model');
const journeyNotificationService = require('./journey-notification.service');
const { emitJourneyEvent } = require('../../../infrastructure/realtime/journey.gateway');
const {
  STOP_STATUS_LABELS,
  assertCanOperate,
  recalculateJourneyProgress,
  createHttpError,
} = require('./journey.helper');

class JourneyStopService {
  /**
   * Cập nhật trạng thái một điểm dừng theo quy tắc State Machine + Concurrency Control
   * Hỗ trợ luồng ngoại lệ/chỉnh sửa nhầm với cờ `is_exception: true` và bắt buộc `reason`.
   */
  async updateStopStatus(
    journeyId,
    stopId,
    actor,
    { status: nextStatus, reason = '', note = '', version, is_exception = false, io = null }
  ) {
    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null });
    if (!journey) {
      throw createHttpError(404, 'Hành trình không tồn tại');
    }

    const { isAdmin, isGuide } = await assertCanOperate(actor, journey);

    if (journey.status !== 'IN_PROGRESS') {
      throw createHttpError(400, 'Hành trình chưa bắt đầu hoặc đã kết thúc/hủy');
    }

    const stop = await JourneyStop.findOne({ _id: stopId, journey_id: journeyId });
    if (!stop) {
      throw createHttpError(404, 'Điểm dừng không tồn tại trong hành trình này');
    }

    if (version !== undefined && version !== null && stop.version !== Number(version)) {
      throw createHttpError(
        409,
        'Trạng thái điểm dừng đã thay đổi bởi một thao tác khác. Vui lòng tải lại dữ liệu mới nhất.'
      );
    }

    const currentStatus = stop.status;
    if (currentStatus === nextStatus) {
      throw createHttpError(400, `Điểm dừng đang ở trạng thái ${STOP_STATUS_LABELS[nextStatus] || nextStatus}`);
    }

    const normalAllowed = {
      PENDING: ['TRAVELLING'],
      TRAVELLING: ['VISITING'],
      VISITING: ['COMPLETED'],
      COMPLETED: [],
      SKIPPED: [],
    };

    const isNormalTransition = (normalAllowed[currentStatus] || []).includes(nextStatus);

    if (!isNormalTransition) {
      if (!is_exception) {
        throw createHttpError(
          400,
          `Không thể chuyển trực tiếp từ "${STOP_STATUS_LABELS[currentStatus]}" sang "${STOP_STATUS_LABELS[nextStatus]}". Vui lòng thực hiện đúng trình tự hoặc dùng chế độ điều chỉnh ngoại lệ kèm lý do.`
        );
      }
      if (!reason || !reason.trim()) {
        throw createHttpError(400, 'Bắt buộc phải nhập lý do khi thực hiện chuyển trạng thái ngoại lệ / sửa nhầm');
      }
    }

    if (nextStatus === 'TRAVELLING' && !is_exception) {
      const activeOther = await JourneyStop.findOne({
        journey_id: journeyId,
        _id: { $ne: stopId },
        status: { $in: ['TRAVELLING', 'VISITING'] },
      }).lean();

      if (activeOther) {
        throw createHttpError(
          400,
          `Địa điểm "${activeOther.name}" hiện đang "${STOP_STATUS_LABELS[activeOther.status]}". Vui lòng hoàn thành hoặc bỏ qua điểm đó trước khi di chuyển tiếp.`
        );
      }
    }

    const now = new Date();
    const updateSet = { status: nextStatus };
    if (note !== undefined && note !== '') updateSet.note = note.trim();

    if (nextStatus === 'TRAVELLING') {
      updateSet.departed_at = stop.departed_at || now;
    } else if (nextStatus === 'VISITING') {
      updateSet.departed_at = stop.departed_at || now;
      updateSet.arrived_at = now;
    } else if (nextStatus === 'COMPLETED') {
      updateSet.departed_at = stop.departed_at || now;
      updateSet.arrived_at = stop.arrived_at || now;
      updateSet.completed_at = now;
    } else if (nextStatus === 'PENDING') {
      updateSet.skipped_reason = '';
    }

    const updatedStop = await JourneyStop.findOneAndUpdate(
      { _id: stopId, journey_id: journeyId, version: stop.version, status: currentStatus },
      { $set: updateSet, $inc: { version: 1 } },
      { new: true }
    ).lean();

    if (!updatedStop) {
      throw createHttpError(409, 'Thao tác bị xung đột với cập nhật khác. Vui lòng tải lại dữ liệu.');
    }

    await JourneyLog.create({
      journey_id: journeyId,
      stop_id: stopId,
      performed_by: actor._id,
      action: !isGuide && isAdmin ? 'ADMIN_INTERVENTION' : 'STOP_STATUS_CHANGED',
      old_value: {
        status: currentStatus,
        arrived_at: stop.arrived_at,
        completed_at: stop.completed_at,
      },
      new_value: {
        status: nextStatus,
        arrived_at: updatedStop.arrived_at,
        completed_at: updatedStop.completed_at,
        is_exception: !!is_exception,
      },
      reason: reason.trim() || `Chuyển trạng thái sang ${STOP_STATUS_LABELS[nextStatus]}`,
      note: note.trim(),
    });

    const { progress, stats } = await recalculateJourneyProgress(journeyId);

    emitJourneyEvent(io, journeyId, 'journey:stop_updated', {
      stop: updatedStop,
      progress,
      stats,
    });
    emitJourneyEvent(io, journeyId, 'journey:status_updated', {
      status: journey.status,
      progress,
      stats,
    });

    await journeyNotificationService.createAndBroadcast({
      io,
      journeyId,
      departureId: journey.departure_id,
      type: 'STATUS_UPDATE',
      title: `Cập nhật địa điểm: ${updatedStop.name}`,
      message: `Địa điểm "${updatedStop.name}" đã chuyển sang trạng thái "${STOP_STATUS_LABELS[nextStatus]}".`,
      metadata: {
        stop_id: updatedStop._id,
        stop_name: updatedStop.name,
        old_status: currentStatus,
        new_status: nextStatus,
      },
    });

    return { stop: updatedStop, progress, stats };
  }

  /**
   * Bỏ qua một điểm dừng (bắt buộc nhập lý do)
   */
  async skipStop(journeyId, stopId, actor, { reason, note = '', version, io = null }) {
    if (!reason || !reason.trim()) {
      throw createHttpError(400, 'Bắt buộc phải nhập lý do khi bỏ qua địa điểm');
    }

    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null });
    if (!journey) throw createHttpError(404, 'Hành trình không tồn tại');

    const { isAdmin, isGuide } = await assertCanOperate(actor, journey);

    if (['COMPLETED', 'CANCELLED'].includes(journey.status)) {
      throw createHttpError(400, 'Không thể điều chỉnh hành trình đã hoàn thành hoặc đã hủy');
    }

    const stop = await JourneyStop.findOne({ _id: stopId, journey_id: journeyId });
    if (!stop) throw createHttpError(404, 'Điểm dừng không tồn tại');

    if (version !== undefined && version !== null && stop.version !== Number(version)) {
      throw createHttpError(409, 'Dữ liệu điểm dừng đã thay đổi. Vui lòng tải lại.');
    }

    if (stop.status === 'COMPLETED') {
      throw createHttpError(400, 'Không thể bỏ qua địa điểm đã hoàn thành');
    }
    if (stop.status === 'SKIPPED') {
      throw createHttpError(400, 'Địa điểm này đã được bỏ qua trước đó');
    }

    const oldStatus = stop.status;
    const updatedStop = await JourneyStop.findOneAndUpdate(
      { _id: stopId, journey_id: journeyId, version: stop.version },
      {
        $set: {
          status: 'SKIPPED',
          skipped_reason: reason.trim(),
          ...(note ? { note: note.trim() } : {}),
        },
        $inc: { version: 1 },
      },
      { new: true }
    ).lean();

    if (!updatedStop) {
      throw createHttpError(409, 'Xung đột cập nhật. Vui lòng tải lại dữ liệu.');
    }

    await JourneyLog.create({
      journey_id: journeyId,
      stop_id: stopId,
      performed_by: actor._id,
      action: !isGuide && isAdmin ? 'ADMIN_INTERVENTION' : 'STOP_SKIPPED',
      old_value: { status: oldStatus },
      new_value: { status: 'SKIPPED', skipped_reason: reason.trim() },
      reason: reason.trim(),
      note: note.trim(),
    });

    const { progress, stats } = await recalculateJourneyProgress(journeyId);

    emitJourneyEvent(io, journeyId, 'journey:stop_updated', {
      stop: updatedStop,
      progress,
      stats,
    });
    emitJourneyEvent(io, journeyId, 'journey:schedule_changed', {
      changeType: 'STOP_SKIPPED',
      stop: updatedStop,
      reason: reason.trim(),
      progress,
      stats,
    });

    await journeyNotificationService.createAndBroadcast({
      io,
      journeyId,
      departureId: journey.departure_id,
      type: 'SCHEDULE_CHANGE',
      title: `Điều chỉnh lịch trình: Bỏ qua "${updatedStop.name}"`,
      message: `Địa điểm "${updatedStop.name}" đã được bỏ qua. Lý do: ${reason.trim()}`,
      metadata: { stop_id: updatedStop._id, reason: reason.trim() },
    });

    return { stop: updatedStop, progress, stats };
  }

  /**
   * Ghi chú sự kiện bất thường hoặc lưu ý tại một điểm dừng
   */
  async updateStopNote(journeyId, stopId, actor, { note, reason = '', version, io = null }) {
    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null });
    if (!journey) throw createHttpError(404, 'Hành trình không tồn tại');

    await assertCanOperate(actor, journey);

    const stop = await JourneyStop.findOne({ _id: stopId, journey_id: journeyId });
    if (!stop) throw createHttpError(404, 'Điểm dừng không tồn tại');

    if (version !== undefined && version !== null && stop.version !== Number(version)) {
      throw createHttpError(
        409,
        'Dữ liệu điểm dừng đã thay đổi bởi một thao tác khác. Vui lòng tải lại dữ liệu mới nhất.'
      );
    }

    const oldNote = stop.note;
    const trimmedNote = (note || '').trim();
    const updatedStop = await JourneyStop.findOneAndUpdate(
      { _id: stopId, journey_id: journeyId, version: stop.version },
      { $set: { note: trimmedNote }, $inc: { version: 1 } },
      { new: true }
    ).lean();

    if (!updatedStop) {
      throw createHttpError(409, 'Xung đột cập nhật. Vui lòng tải lại dữ liệu.');
    }

    await JourneyLog.create({
      journey_id: journeyId,
      stop_id: stopId,
      performed_by: actor._id,
      action: 'STOP_NOTE_UPDATED',
      old_value: { note: oldNote },
      new_value: { note: updatedStop.note },
      reason: reason.trim() || 'Cập nhật ghi chú điểm dừng',
      note: updatedStop.note,
    });

    emitJourneyEvent(io, journeyId, 'journey:stop_updated', { stop: updatedStop });

    return { stop: updatedStop };
  }
}

module.exports = new JourneyStopService();
