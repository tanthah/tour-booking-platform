const TourDeparture = require('../models/tourDeparture.model');

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * DepartureSlotService — Nguồn quản lý sức chứa & giữ/chốt/trả chỗ duy nhất (MED-02).
 * Dùng atomic findOneAndUpdate để tránh overselling và hỗ trợ chạy kèm MongoDB session (nếu có)
 * lẫn standalone MongoDB (không yêu cầu Replica Set).
 */
class DepartureSlotService {
  /**
   * Đồng bộ trạng thái OPEN <-> FULL theo số chỗ trống thực tế.
   * @private
   */
  async _syncFullStatus(departure, session = null) {
    if (!departure) return departure;
    const available = (departure.total_slots || 0) - (departure.booked_slots || 0) - (departure.reserved_slots || 0);
    const opts = session ? { session } : {};

    if (available <= 0 && departure.status === 'OPEN') {
      await TourDeparture.updateOne({ _id: departure._id, status: 'OPEN' }, { $set: { status: 'FULL' } }, opts);
      departure.status = 'FULL';
    } else if (available > 0 && departure.status === 'FULL') {
      await TourDeparture.updateOne({ _id: departure._id, status: 'FULL' }, { $set: { status: 'OPEN' } }, opts);
      departure.status = 'OPEN';
    }
    return departure;
  }

  /**
   * Giữ chỗ tạm (reserved_slots) khi khách bắt đầu đặt tour.
   * @param {string|ObjectId} departureId
   * @param {number} quantity
   * @param {{ session?: object|null, tourName?: string }} [options]
   */
  async reserveSlots(departureId, quantity, options = {}) {
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      throw createHttpError(400, 'Số lượng chỗ giữ tạm phải là số nguyên >= 1');
    }

    const { session = null, tourName = '' } = options;
    const departure = await TourDeparture.findOneAndUpdate(
      {
        _id: departureId,
        status: { $in: ['OPEN', 'FULL'] },
        deleted_at: null,
        $expr: {
          $gte: [
            { $subtract: ['$total_slots', { $add: ['$booked_slots', '$reserved_slots'] }] },
            qty,
          ],
        },
      },
      { $inc: { reserved_slots: qty } },
      { new: true, ...(session ? { session } : {}) }
    );

    if (!departure) {
      const msg = tourName
        ? `Đợt khởi hành của tour "${tourName}" không còn đủ chỗ.`
        : 'Đợt khởi hành không còn đủ chỗ hoặc không ở trạng thái cho phép đặt';
      throw createHttpError(400, msg);
    }

    return this._syncFullStatus(departure, session);
  }

  /**
   * Xác nhận booking: chuyển reserved_slots -> booked_slots khi thanh toán / cọc thành công.
   * @param {string|ObjectId} departureId
   * @param {number} quantity
   * @param {{ session?: object|null, silent?: boolean }} [options]
   */
  async confirmSlots(departureId, quantity, options = {}) {
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      throw createHttpError(400, 'Số lượng chỗ xác nhận phải là số nguyên >= 1');
    }

    const { session = null, silent = false } = options;
    const departure = await TourDeparture.findOneAndUpdate(
      { _id: departureId, deleted_at: null, reserved_slots: { $gte: qty } },
      { $inc: { reserved_slots: -qty, booked_slots: qty } },
      { new: true, ...(session ? { session } : {}) }
    );

    if (!departure) {
      if (silent) return null;
      throw createHttpError(400, 'Không thể xác nhận booking — dữ liệu giữ chỗ không hợp lệ');
    }

    return departure;
  }

  /**
   * Alias tương thích ngược cho confirmSlots.
   */
  async confirmBookingSlots(departureId, quantity, options = {}) {
    return this.confirmSlots(departureId, quantity, options);
  }

  /**
   * Giải phóng chỗ (từ reserved_slots hoặc booked_slots) và tự động mở lại OPEN nếu đang FULL.
   * @param {string|ObjectId} departureId
   * @param {number} quantity
   * @param {{ type?: 'RESERVED'|'BOOKED', session?: object|null, silent?: boolean }} [options]
   */
  async releaseSlots(departureId, quantity, options = {}) {
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      throw createHttpError(400, 'Số lượng chỗ giải phóng phải là số nguyên >= 1');
    }

    const { type = 'RESERVED', session = null, silent = false } = options;
    const isReserved = type !== 'BOOKED';

    const filter = isReserved
      ? { _id: departureId, deleted_at: null, reserved_slots: { $gte: qty } }
      : { _id: departureId, deleted_at: null, booked_slots: { $gte: qty } };

    const update = isReserved
      ? { $inc: { reserved_slots: -qty } }
      : { $inc: { booked_slots: -qty } };

    const departure = await TourDeparture.findOneAndUpdate(filter, update, {
      new: true,
      ...(session ? { session } : {}),
    });

    if (!departure) {
      if (silent) return null;
      throw createHttpError(400, 'Đợt khởi hành không tồn tại hoặc dữ liệu không hợp lệ');
    }

    return this._syncFullStatus(departure, session);
  }

  /**
   * Hoàn trả chỗ giữ tạm (khi hết hạn hoặc hủy đơn chưa thanh toán).
   */
  async releaseReservedSlots(departureId, quantity, options = {}) {
    return this.releaseSlots(departureId, quantity, { ...options, type: 'RESERVED' });
  }

  /**
   * Hoàn trả chỗ đã xác nhận (khi hủy đơn đã cọc hoặc đã thanh toán).
   */
  async releaseBookedSlots(departureId, quantity, options = {}) {
    return this.releaseSlots(departureId, quantity, { ...options, type: 'BOOKED' });
  }

  // ============ BATCH HELPERS CHO ĐƠN HÀNG (Dùng từ order.helper.js) ============

  async reserveSlotsForItems(orderItems = [], session = null) {
    for (const item of orderItems) {
      if (!item?.departure_id) continue;
      await this.reserveSlots(item.departure_id, item.quantity, {
        session,
        tourName: item.tour_name || '',
      });
    }
  }

  async confirmSlotsForItems(orderItems = [], session = null) {
    for (const item of orderItems) {
      if (!item?.departure_id) continue;
      await this.confirmSlots(item.departure_id, item.quantity, {
        session,
        silent: true,
      });
    }
  }

  async releaseSlotsForItems(orderItems = [], options = {}) {
    const { isReserved = true, session = null } = options;
    const type = isReserved ? 'RESERVED' : 'BOOKED';
    for (const item of orderItems) {
      if (!item?.departure_id) continue;
      await this.releaseSlots(item.departure_id, item.quantity, {
        type,
        session,
        silent: true,
      });
    }
  }
}

module.exports = new DepartureSlotService();
