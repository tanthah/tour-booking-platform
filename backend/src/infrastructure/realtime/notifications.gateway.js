let _io = null;

/**
 * Lưu Socket.IO Server instance dùng chung cho tầng thông báo realtime.
 */
function setIO(io) {
  _io = io;
}

/**
 * Lấy Socket.IO Server instance hiện hành.
 */
function getIO() {
  return _io;
}

/**
 * Gắn các sự kiện Socket.IO cho thông báo (Notification) lên kết nối đã xác thực.
 * - Tự động join room `customer:{userId}` khi `socket.user` hợp lệ.
 * - Đã gỡ toàn bộ console.log debug thừa (LOW-01).
 * - Khi client gọi `notification:join` kèm token mới, dùng chung `authenticateSocketToken`
 *   để giữ nguyên `role_id`, `department_id` và `permissions` trên `socket.user` (tránh tái diễn CRIT-03).
 */
async function registerNotificationGateway(socket, { authenticateSocketToken } = {}) {
  if (!socket) return;

  if (socket.user?._id) {
    const room = `customer:${socket.user._id.toString()}`;
    await socket.join(room);
  }

  socket.on('notification:join', async ({ token } = {}, callback) => {
    try {
      let activeUser = socket.user;

      if (token && typeof authenticateSocketToken === 'function') {
        activeUser = await authenticateSocketToken(token);
        socket.user = activeUser;
      }

      if (!activeUser?._id) {
        if (typeof callback === 'function') {
          callback({ ok: false, message: token ? 'Tài khoản không hợp lệ' : 'Thiếu token' });
        }
        return;
      }

      const room = `customer:${activeUser._id.toString()}`;
      await socket.join(room);

      if (typeof callback === 'function') callback({ ok: true, room });
    } catch {
      if (typeof callback === 'function') {
        callback({ ok: false, message: 'Token không hợp lệ hoặc đã hết hạn' });
      }
    }
  });

  socket.on('notification:leave', async () => {
    if (socket.user?._id) {
      const room = `customer:${socket.user._id.toString()}`;
      await socket.leave(room);
    }
  });
}

/**
 * Emit socket đến room riêng của 1 customer (`customer:{userId}`).
 */
function emitToCustomer(userId, eventName, payload) {
  if (!_io || !userId) return;
  _io.to(`customer:${userId.toString()}`).emit(eventName, {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Emit trực tiếp đến một room bất kỳ trên Socket.IO server.
 */
function emitToRoom(room, eventName, payload) {
  if (!_io || !room) return;
  _io.to(room).emit(eventName, payload);
}

module.exports = {
  setIO,
  getIO,
  registerNotificationGateway,
  emitToCustomer,
  emitToRoom,
};
