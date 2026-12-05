/**
 * Re-export tạm (Phase 2 -> xóa ở Phase 25).
 * Module mới hãy import từ ../../infrastructure/realtime/socket.
 */
const { initSocket } = require('../../infrastructure/realtime/socket');

module.exports = {
  initNotificationSocket: initSocket,
};
