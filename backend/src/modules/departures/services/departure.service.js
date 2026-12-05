const TourDeparture = require('../models/tourDeparture.model');
const DepartureChangeLog = require('../models/departureChangeLog.model');
const Tour = require('../../tours/models/tour.model');
const { DEPARTURE } = require('../../../config/business.config');
const departureSlotService = require('./departure-slot.service');
const departureNotificationService = require('./departure-notification.service');
const { emitDepartureCancelled } = require('../events/departure.events');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/**
 * Chuẩn hóa đối tượng đợt khởi hành kèm các trường tính toán:
 * - available_slots / remaining_slots
 * - is_low_seat (theo ngưỡng business.config.js: <= 5 chỗ hoặc <= 20% tổng sức chứa)
 * - is_full (trạng thái FULL hoặc hết chỗ trống)
 * - Alias tương thích ngược: departure_date, meeting_point_address
 */
function enrichDeparture(dep) {
  const totalSlots = Number(dep.total_slots || 0);
  const bookedSlots = Number(dep.booked_slots || 0);
  const reservedSlots = Number(dep.reserved_slots || 0);
  const availableSlots = Math.max(0, totalSlots - bookedSlots - reservedSlots);
  const isFull = dep.status === 'FULL' || availableSlots <= 0;
  const isOpen = dep.status === 'OPEN' && availableSlots > 0;
  const isLowSeat =
    isOpen &&
    (availableSlots <= DEPARTURE.LOW_SEAT_THRESHOLD_SLOTS ||
      (totalSlots > 0 && availableSlots / totalSlots <= DEPARTURE.LOW_SEAT_THRESHOLD_RATIO));

  return {
    ...dep,
    available_slots: availableSlots,
    remaining_slots: availableSlots,
    is_low_seat: isLowSeat,
    is_full: isFull,
    departure_date: dep.start_datetime,
    meeting_point_address: dep.meeting_point,
  };
}

/**
 * DepartureService — Quản lý vòng đời đợt/lịch khởi hành (CRUD, trạng thái, lịch sử đổi điểm tập trung, ẩn đợt quá hạn).
 */
class DepartureService {
  /**
   * Tạo đợt khởi hành mới cho Tour.
   * Điều kiện: Tour phải ACTIVE, ngày bắt đầu phải trong tương lai.
   */
  async createDeparture(productId, data) {
    const tour = await Tour.findOne({ _id: productId, deleted_at: null });
    if (!tour) {
      throw createHttpError(404, 'Tour không tồn tại');
    }

    if (tour.status !== 'ACTIVE') {
      throw createHttpError(400, 'Chỉ có thể tạo đợt khởi hành khi Tour ở trạng thái ACTIVE');
    }

    const startDatetime = new Date(data.start_datetime || data.departure_date);
    if (Number.isNaN(startDatetime.getTime()) || startDatetime <= new Date()) {
      throw createHttpError(400, 'Ngày giờ bắt đầu tour phải là thời điểm trong tương lai');
    }

    const meetingPoint = (data.meeting_point || data.meeting_point_address || '').trim();
    if (!meetingPoint) {
      throw createHttpError(400, 'Địa điểm tập trung là bắt buộc');
    }

    const totalSlots = Number(data.total_slots);
    if (!totalSlots || totalSlots < 1) {
      throw createHttpError(400, 'Tổng số chỗ phải lớn hơn hoặc bằng 1');
    }

    const departure = new TourDeparture({
      product_id: productId,
      start_datetime: startDatetime,
      meeting_point: meetingPoint,
      total_slots: totalSlots,
      booked_slots: 0,
      reserved_slots: 0,
      status: 'OPEN',
    });

    await departure.save();
    return departure;
  }

  /**
   * Lấy danh sách đợt khởi hành công khai của 1 Tour (OPEN & FULL, còn hạn tương lai).
   * Trả thêm đợt FULL kèm cờ `remaining_slots`, `is_low_seat`, `is_full` để UI hiển thị cảnh báo & gợi ý chọn ngày khác.
   */
  async getPublicDepartures(productId) {
    const departures = await TourDeparture.find({
      product_id: productId,
      status: { $in: ['OPEN', 'FULL'] },
      deleted_at: null,
      start_datetime: { $gt: new Date() },
    })
      .sort({ start_datetime: 1 })
      .lean();

    return departures.map(enrichDeparture);
  }

  /**
   * Lấy danh sách đợt khởi hành (Admin — mọi trạng thái, phân trang).
   */
  async getAllDepartures(productId, queryParams = {}) {
    const { page = 1, limit = 20, status } = queryParams;
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));

    const filter = { product_id: productId, deleted_at: null };
    if (status) filter.status = status;

    const skip = (safePage - 1) * safeLimit;

    const [departures, total] = await Promise.all([
      TourDeparture.find(filter)
        .sort({ start_datetime: 1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      TourDeparture.countDocuments(filter),
    ]);

    return {
      departures: departures.map(enrichDeparture),
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  /**
   * Lấy chi tiết đợt khởi hành theo ID.
   */
  async getDepartureById(departureId) {
    const departure = await TourDeparture.findOne({
      _id: departureId,
      deleted_at: null,
    }).lean();

    if (!departure) {
      throw createHttpError(404, 'Đợt khởi hành không tồn tại');
    }

    return enrichDeparture(departure);
  }

  /**
   * Truy vấn nhiều đợt khởi hành theo danh sách ID (dùng cho giao tiếp chéo tầng service từ order).
   */
  async getDeparturesByIds(departureIds = []) {
    if (!Array.isArray(departureIds) || departureIds.length === 0) return [];
    return TourDeparture.find({
      _id: { $in: departureIds },
      deleted_at: null,
    }).lean();
  }

  /**
   * Cập nhật đợt khởi hành (Admin):
   * - Không cho sửa ngày nếu đã có booking
   * - Không cho giảm total_slots < booked + reserved
   * - Nếu đổi meeting_point: bắt buộc nhập lý do, lưu DepartureChangeLog và gửi email thông báo khách
   */
  async updateDeparture(departureId, updateData, adminUser = null) {
    const departure = await TourDeparture.findOne({ _id: departureId, deleted_at: null });
    if (!departure) {
      throw createHttpError(404, 'Đợt khởi hành không tồn tại');
    }

    const newDatetimeInput = updateData.start_datetime || updateData.departure_date;
    if (newDatetimeInput) {
      const newDatetime = new Date(newDatetimeInput);
      const currentDatetime = new Date(departure.start_datetime || departure.departure_date);
      if (newDatetime.getTime() !== currentDatetime.getTime() && departure.booked_slots > 0) {
        throw createHttpError(
          400,
          'Không thể sửa ngày giờ bắt đầu tour khi đã có booking. Hãy hủy đợt này và tạo đợt mới'
        );
      }
      departure.start_datetime = newDatetime;
    }

    if (updateData.total_slots !== undefined) {
      const minSlots = departure.booked_slots + departure.reserved_slots;
      if (Number(updateData.total_slots) < minSlots) {
        throw createHttpError(
          400,
          `Tổng số chỗ không được nhỏ hơn ${minSlots} (đã đặt: ${departure.booked_slots}, giữ tạm: ${departure.reserved_slots})`
        );
      }
      departure.total_slots = Number(updateData.total_slots);

      // Tự động đồng bộ trạng thái OPEN <-> FULL khi cập nhật sức chứa
      const updatedAvailable = departure.total_slots - minSlots;
      if (updatedAvailable === 0 && departure.status === 'OPEN') {
        departure.status = 'FULL';
      } else if (updatedAvailable > 0 && departure.status === 'FULL') {
        departure.status = 'OPEN';
      }
    }

    const newMeetingPointInput =
      updateData.meeting_point !== undefined
        ? updateData.meeting_point
        : updateData.meeting_point_address;

    if (newMeetingPointInput !== undefined) {
      const oldMeetingPoint = (departure.meeting_point || departure.meeting_point_address || '').trim();
      const newMeetingPoint = (newMeetingPointInput || '').trim();

      if (newMeetingPoint !== oldMeetingPoint) {
        const changeReason = (updateData.meeting_point_change_reason || updateData.reason || '').trim();
        if (!changeReason) {
          throw createHttpError(400, 'Bắt buộc phải nhập lý do khi thay đổi địa điểm tập trung');
        }

        const changeLog = new DepartureChangeLog({
          departure_id: departure._id,
          field: 'meeting_point',
          old_value: oldMeetingPoint || '(Chưa cấu hình)',
          new_value: newMeetingPoint,
          reason: changeReason,
          changed_by: adminUser?._id || null,
          changed_at: new Date(),
        });
        await changeLog.save();

        departure.meeting_point = newMeetingPoint;

        // Gửi email thông báo bất đồng bộ (fire-and-forget), không block request
        departureNotificationService
          .notifyMeetingPointChange(
            departure,
            oldMeetingPoint || '(Chưa cấu hình)',
            newMeetingPoint,
            changeReason
          )
          .catch((err) =>
            console.error('[DepartureService] Gửi email thông báo thất bại:', err?.message)
          );
      }
    }

    await departure.save();
    return enrichDeparture(departure.toObject());
  }

  /**
   * Lấy danh sách lịch sử thay đổi của đợt khởi hành.
   */
  async getChangeLogs(departureId) {
    return DepartureChangeLog.find({ departure_id: departureId })
      .sort({ changed_at: -1 })
      .populate('changed_by', 'full_name email')
      .lean();
  }

  /**
   * Đổi trạng thái đợt khởi hành (Admin).
   */
  async changeStatus(departureId, newStatus) {
    const departure = await TourDeparture.findOne({ _id: departureId, deleted_at: null });
    if (!departure) {
      throw createHttpError(404, 'Đợt khởi hành không tồn tại');
    }

    const validTransitions = {
      OPEN: ['CLOSED', 'CANCELLED'],
      FULL: ['OPEN', 'CLOSED'],
      CLOSED: ['OPEN'],
      CANCELLED: [],
    };

    const allowed = validTransitions[departure.status] || [];
    if (!allowed.includes(newStatus)) {
      throw createHttpError(400, `Không thể chuyển từ trạng thái ${departure.status} sang ${newStatus}`);
    }

    if (newStatus === 'CANCELLED' && departure.booked_slots > 0) {
      throw createHttpError(
        400,
        'Đợt khởi hành đã có booking. Vui lòng xử lý đơn/hoàn tiền trước khi hủy'
      );
    }

    departure.status = newStatus;
    await departure.save();

    if (newStatus === 'CANCELLED') {
      await emitDepartureCancelled({
        departureId: departure._id,
        actorId: null,
        reason: 'Đợt khởi hành đã bị hủy',
      });
    }

    return departure;
  }

  /**
   * Xóa mềm đợt khởi hành (Admin). Không cho xóa nếu đã có booking.
   */
  async softDeleteDeparture(departureId) {
    const departure = await TourDeparture.findOne({ _id: departureId, deleted_at: null });
    if (!departure) {
      throw createHttpError(404, 'Đợt khởi hành không tồn tại');
    }

    if (departure.booked_slots > 0) {
      throw createHttpError(
        400,
        'Không thể xóa đợt khởi hành đã có booking. Hãy dùng trạng thái CANCELLED'
      );
    }

    departure.deleted_at = new Date();
    await departure.save();
    return { message: 'Đã xóa đợt khởi hành thành công' };
  }

  /**
   * Tự động đóng các đợt khởi hành đã qua thời gian xuất phát (dùng bởi cron hide-past-departures.job.js).
   */
  async hidePastDepartures() {
    const now = new Date();
    const result = await TourDeparture.updateMany(
      {
        deleted_at: null,
        status: { $in: ['OPEN', 'FULL'] },
        start_datetime: { $lte: now },
      },
      { $set: { status: 'CLOSED' } }
    );
    return { closedCount: result.modifiedCount || 0 };
  }

  // ============ ỦY QUYỀN TƯƠNG THÍCH NGƯỢC SANG DepartureSlotService (MED-02) ============

  reserveSlots(departureId, quantity, options) {
    return departureSlotService.reserveSlots(departureId, quantity, options);
  }

  confirmSlots(departureId, quantity, options) {
    return departureSlotService.confirmSlots(departureId, quantity, options);
  }

  confirmBookingSlots(departureId, quantity, options) {
    return departureSlotService.confirmBookingSlots(departureId, quantity, options);
  }

  releaseSlots(departureId, quantity, options) {
    return departureSlotService.releaseSlots(departureId, quantity, options);
  }

  releaseReservedSlots(departureId, quantity, options) {
    return departureSlotService.releaseReservedSlots(departureId, quantity, options);
  }

  releaseBookedSlots(departureId, quantity, options) {
    return departureSlotService.releaseBookedSlots(departureId, quantity, options);
  }
}

module.exports = new DepartureService();
module.exports.enrichDeparture = enrichDeparture;
