const mongoose = require('mongoose');
const TourJourney = require('../models/tourJourney.model');
const JourneyStop = require('../models/journeyStop.model');
const JourneyLog = require('../models/journeyLog.model');
const journeyNotificationService = require('./journey-notification.service');
const { emitJourneyEvent } = require('../../../infrastructure/realtime/journey.gateway');
const {
  assertCanOperate,
  recalculateJourneyProgress,
  createHttpError,
} = require('./journey.helper');

class JourneyScheduleService {
  /**
   * Thêm địa điểm phát sinh vào hành trình thực tế (bắt buộc nhập lý do)
   */
  async addStop(
    journeyId,
    actor,
    {
      name,
      description = '',
      address = '',
      latitude,
      longitude,
      day_number = 1,
      planned_start = null,
      planned_end = null,
      insert_after_stop_id = null,
      reason,
      note = '',
      io = null,
    }
  ) {
    if (!reason || !reason.trim()) {
      throw createHttpError(400, 'Bắt buộc phải nhập lý do khi thêm địa điểm phát sinh');
    }

    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null });
    if (!journey) throw createHttpError(404, 'Hành trình không tồn tại');

    await assertCanOperate(actor, journey);

    if (['COMPLETED', 'CANCELLED'].includes(journey.status)) {
      throw createHttpError(400, 'Không thể thêm điểm vào hành trình đã kết thúc hoặc đã hủy');
    }

    const existingStops = await JourneyStop.find({ journey_id: journeyId }).sort({ order: 1 });

    let newOrder = existingStops.length;
    if (insert_after_stop_id) {
      const targetIdx = existingStops.findIndex((s) => s._id.toString() === insert_after_stop_id.toString());
      if (targetIdx !== -1) {
        newOrder = existingStops[targetIdx].order + 1;
        await JourneyStop.updateMany(
          { journey_id: journeyId, order: { $gte: newOrder } },
          { $inc: { order: 1, version: 1 } }
        );
      }
    }

    const createdStop = await JourneyStop.create({
      journey_id: journeyId,
      name: name.trim(),
      description: description.trim(),
      address: address.trim(),
      latitude: Number(latitude),
      longitude: Number(longitude),
      order: newOrder,
      day_number: Number(day_number) || 1,
      planned_start: planned_start ? new Date(planned_start) : null,
      planned_end: planned_end ? new Date(planned_end) : null,
      status: 'PENDING',
      is_additional: true,
      added_by: actor._id,
      note: note.trim(),
    });

    await JourneyLog.create({
      journey_id: journeyId,
      stop_id: createdStop._id,
      performed_by: actor._id,
      action: 'STOP_ADDED',
      old_value: null,
      new_value: {
        name: createdStop.name,
        address: createdStop.address,
        order: createdStop.order,
        latitude: createdStop.latitude,
        longitude: createdStop.longitude,
      },
      reason: reason.trim(),
      note: note.trim(),
    });

    const { progress, stats } = await recalculateJourneyProgress(journeyId);
    const stops = await JourneyStop.find({ journey_id: journeyId }).sort({ order: 1 }).lean();

    emitJourneyEvent(io, journeyId, 'journey:schedule_changed', {
      changeType: 'STOP_ADDED',
      stop: createdStop.toObject(),
      stops,
      reason: reason.trim(),
      progress,
      stats,
    });

    await journeyNotificationService.createAndBroadcast({
      io,
      journeyId,
      departureId: journey.departure_id,
      type: 'SCHEDULE_CHANGE',
      title: `Thêm điểm tham quan mới: ${createdStop.name}`,
      message: `Lịch trình vừa bổ sung địa điểm "${createdStop.name}". Lý do: ${reason.trim()}`,
      metadata: { stop_id: createdStop._id, reason: reason.trim() },
    });

    return { stop: createdStop, stops, progress, stats };
  }

  /**
   * Thay đổi thứ tự các điểm dừng (bắt buộc nhập lý do)
   */
  async reorderStops(journeyId, actor, { ordered_stop_ids, reason, note = '', version, io = null }) {
    if (!reason || !reason.trim()) {
      throw createHttpError(400, 'Bắt buộc phải nhập lý do khi thay đổi thứ tự lịch trình');
    }

    if (!Array.isArray(ordered_stop_ids) || ordered_stop_ids.length === 0) {
      throw createHttpError(400, 'Danh sách thứ tự điểm dừng không hợp lệ');
    }

    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null });
    if (!journey) throw createHttpError(404, 'Hành trình không tồn tại');

    await assertCanOperate(actor, journey);

    if (['COMPLETED', 'CANCELLED'].includes(journey.status)) {
      throw createHttpError(400, 'Không thể thay đổi thứ tự hành trình đã hoàn thành hoặc đã hủy');
    }

    const existingStops = await JourneyStop.find({ journey_id: journeyId }).sort({ order: 1 }).lean();
    const existingIdsSet = new Set(existingStops.map((s) => s._id.toString()));

    if (
      ordered_stop_ids.length !== existingStops.length ||
      ordered_stop_ids.some((id) => !existingIdsSet.has(id.toString()))
    ) {
      throw createHttpError(400, 'Danh sách điểm dừng không khớp với hành trình hiện tại');
    }

    const journeyFilter = { _id: journeyId, deleted_at: null };
    if (version !== undefined && version !== null) {
      journeyFilter.version = Number(version);
    }

    const bumpedJourney = await TourJourney.findOneAndUpdate(
      journeyFilter,
      { $inc: { version: 1 } },
      { new: true }
    );
    if (!bumpedJourney) {
      throw createHttpError(409, 'Hành trình vừa có thay đổi từ thao tác khác. Vui lòng tải lại.');
    }

    const oldOrderSnapshot = existingStops.map((s) => ({
      stop_id: s._id,
      name: s.name,
      order: s.order,
    }));

    const bulkOps = ordered_stop_ids.map((stopId, idx) => ({
      updateOne: {
        filter: { _id: new mongoose.Types.ObjectId(stopId), journey_id: journey._id },
        update: { $set: { order: idx }, $inc: { version: 1 } },
      },
    }));
    await JourneyStop.bulkWrite(bulkOps);

    const updatedStops = await JourneyStop.find({ journey_id: journeyId }).sort({ order: 1 }).lean();
    const newOrderSnapshot = updatedStops.map((s) => ({
      stop_id: s._id,
      name: s.name,
      order: s.order,
    }));

    await JourneyLog.create({
      journey_id: journeyId,
      stop_id: null,
      performed_by: actor._id,
      action: 'STOP_REORDERED',
      old_value: oldOrderSnapshot,
      new_value: newOrderSnapshot,
      reason: reason.trim(),
      note: note.trim(),
    });

    emitJourneyEvent(io, journeyId, 'journey:schedule_changed', {
      changeType: 'STOP_REORDERED',
      stops: updatedStops,
      reason: reason.trim(),
      journeyVersion: bumpedJourney.version,
    });

    await journeyNotificationService.createAndBroadcast({
      io,
      journeyId,
      departureId: journey.departure_id,
      type: 'SCHEDULE_CHANGE',
      title: 'Cập nhật thứ tự các điểm tham quan',
      message: `Thứ tự các điểm tham quan đã được điều chỉnh. Lý do: ${reason.trim()}`,
      metadata: { reason: reason.trim() },
    });

    return { stops: updatedStops, journey_version: bumpedJourney.version };
  }

  /**
   * Điều chỉnh thời gian dự kiến của một điểm dừng (bắt buộc lý do)
   */
  async adjustStopTime(
    journeyId,
    stopId,
    actor,
    { planned_start, planned_end, reason, note = '', version, io = null }
  ) {
    if (!reason || !reason.trim()) {
      throw createHttpError(400, 'Bắt buộc phải nhập lý do khi điều chỉnh thời gian dự kiến');
    }

    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null });
    if (!journey) throw createHttpError(404, 'Hành trình không tồn tại');

    await assertCanOperate(actor, journey);

    if (['COMPLETED', 'CANCELLED'].includes(journey.status)) {
      throw createHttpError(400, 'Không thể điều chỉnh hành trình đã kết thúc hoặc đã hủy');
    }

    const stop = await JourneyStop.findOne({ _id: stopId, journey_id: journeyId });
    if (!stop) throw createHttpError(404, 'Điểm dừng không tồn tại');

    if (version !== undefined && version !== null && stop.version !== Number(version)) {
      throw createHttpError(409, 'Dữ liệu điểm dừng đã thay đổi. Vui lòng tải lại.');
    }

    const nextStart = planned_start !== undefined ? (planned_start ? new Date(planned_start) : null) : stop.planned_start;
    const nextEnd = planned_end !== undefined ? (planned_end ? new Date(planned_end) : null) : stop.planned_end;

    if (nextStart && nextEnd && nextEnd < nextStart) {
      throw createHttpError(400, 'Thời gian dự kiến kết thúc không được nhỏ hơn thời gian bắt đầu');
    }

    const oldVal = { planned_start: stop.planned_start, planned_end: stop.planned_end };
    const updatedStop = await JourneyStop.findOneAndUpdate(
      { _id: stopId, journey_id: journeyId, version: stop.version },
      {
        $set: {
          planned_start: nextStart,
          planned_end: nextEnd,
          ...(note ? { note: note.trim() } : {}),
        },
        $inc: { version: 1 },
      },
      { new: true }
    ).lean();

    if (!updatedStop) {
      throw createHttpError(409, 'Xung đột cập nhật. Vui lòng tải lại.');
    }

    await JourneyLog.create({
      journey_id: journeyId,
      stop_id: stopId,
      performed_by: actor._id,
      action: 'STOP_TIME_ADJUSTED',
      old_value: oldVal,
      new_value: { planned_start: nextStart, planned_end: nextEnd },
      reason: reason.trim(),
      note: note.trim(),
    });

    emitJourneyEvent(io, journeyId, 'journey:stop_updated', { stop: updatedStop });
    emitJourneyEvent(io, journeyId, 'journey:schedule_changed', {
      changeType: 'STOP_TIME_ADJUSTED',
      stop: updatedStop,
      reason: reason.trim(),
    });

    await journeyNotificationService.createAndBroadcast({
      io,
      journeyId,
      departureId: journey.departure_id,
      type: 'SCHEDULE_CHANGE',
      title: `Điều chỉnh giờ dự kiến: ${updatedStop.name}`,
      message: `Thời gian dự kiến tại "${updatedStop.name}" đã được điều chỉnh. Lý do: ${reason.trim()}`,
      metadata: { stop_id: updatedStop._id, planned_start: nextStart, planned_end: nextEnd },
    });

    return { stop: updatedStop };
  }
}

module.exports = new JourneyScheduleService();
