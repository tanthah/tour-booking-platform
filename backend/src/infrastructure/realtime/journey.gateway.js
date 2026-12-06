const TourJourney = require('../../modules/journeys/models/tourJourney.model');
const { canUserViewJourney } = require('../../modules/journeys/services/journey.helper');

/**
 * Gắn các sự kiện Socket.IO của module Hành trình (Journey) lên kết nối đã xác thực.
 * Sử dụng trực tiếp `socket.user` (đã populate `role_id`, `department_id` và tính `permissions`)
 * từ middleware xác thực duy nhất tại `infrastructure/realtime/socket.js` (sửa CRIT-03).
 */
function registerJourneyGateway(socket) {
  if (!socket) return;

  socket.on('journey:join', async (payload, callback) => {
    try {
      if (!socket.user) {
        if (typeof callback === 'function') {
          callback({ ok: false, message: 'Unauthorized: Chưa xác thực tài khoản' });
        }
        return;
      }

      const journeyId = typeof payload === 'string' ? payload : payload?.journeyId;
      if (!journeyId) {
        if (typeof callback === 'function') callback({ ok: false, message: 'Thiếu journeyId' });
        return;
      }

      const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null }).lean();
      if (!journey) {
        if (typeof callback === 'function') callback({ ok: false, message: 'Hành trình không tồn tại' });
        return;
      }

      const allowed = await canUserViewJourney(socket.user, journey);
      if (!allowed) {
        if (typeof callback === 'function') {
          callback({ ok: false, message: 'Bạn không có quyền theo dõi hành trình này' });
        }
        return;
      }

      const room = `journey:${journey._id.toString()}`;
      await socket.join(room);
      if (typeof callback === 'function') callback({ ok: true, room });
    } catch (err) {
      if (typeof callback === 'function') {
        callback({ ok: false, message: err.message || 'Không thể tham gia kênh hành trình' });
      }
    }
  });

  socket.on('journey:leave', async (payload) => {
    const journeyId = typeof payload === 'string' ? payload : payload?.journeyId;
    if (journeyId) {
      await socket.leave(`journey:${journeyId}`);
    }
  });
}

/**
 * Helper phát sự kiện tới room của một hành trình.
 * Luôn được gọi SAU KHI dữ liệu đã lưu thành công vào MongoDB.
 */
function emitJourneyEvent(io, journeyId, eventName, data) {
  if (!io || !journeyId) return;
  io.to(`journey:${journeyId.toString()}`).emit(eventName, {
    journeyId: journeyId.toString(),
    ...data,
    timestamp: new Date().toISOString(),
  });
}

module.exports = {
  registerJourneyGateway,
  emitJourneyEvent,
};
