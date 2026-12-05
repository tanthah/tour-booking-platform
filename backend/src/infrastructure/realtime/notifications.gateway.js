let _io = null;

/**
 * Xác định user có thuộc phân hệ quản trị (Admin / Staff) hay không.
 */
function isAdminOrStaffUser(user) {
  if (!user) return false;
  const roleCode = String(user.role_id?.code || '').toLowerCase();
  if (roleCode === 'admin' || roleCode.includes('staff')) return true;
  if (Array.isArray(user.roles) && user.roles.some((r) => ['ADMIN', 'STAFF'].includes(r))) {
    return true;
  }
  if (Array.isArray(user.permissions) && user.permissions.length > 0) return true;
  return false;
}

function setIO(io) {
  _io = io;
}

function getIO() {
  return _io;
}

/**
 * Gắn các sự kiện Socket.IO cho thông báo (Notification) lên kết nối đã xác thực.
 * - Customer tự động join room `customer:{userId}`.
 * - Admin / Staff tự động join room `admin:{userId}` (sửa triệt để HIGH-06).
 * - Khi client gọi `notification:join` kèm token mới, dùng chung `authenticateSocketToken`
 *   để giữ nguyên `role_id`, `department_id` và `permissions` trên `socket.user` (tránh CRIT-03).
 */
async function registerNotificationGateway(socket, { authenticateSocketToken } = {}) {
  if (!socket) return;

  const joinRoomsForUser = async (activeUser) => {
    if (!activeUser?._id) return null;
    const uid = activeUser._id.toString();
    const isAdmin = isAdminOrStaffUser(activeUser);
    const primaryRoom = isAdmin ? `admin:${uid}` : `customer:${uid}`;
    await socket.join(primaryRoom);
    if (!isAdmin) {
      return primaryRoom;
    }
    return primaryRoom;
  };

  if (socket.user?._id) {
    await joinRoomsForUser(socket.user);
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

      const room = await joinRoomsForUser(activeUser);
      if (typeof callback === 'function') callback({ ok: true, room });
    } catch {
      if (typeof callback === 'function') {
        callback({ ok: false, message: 'Token không hợp lệ hoặc đã hết hạn' });
      }
    }
  });

  socket.on('notification:leave', async () => {
    if (socket.user?._id) {
      const uid = socket.user._id.toString();
      await socket.leave(`customer:${uid}`);
      await socket.leave(`admin:${uid}`);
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
 * Emit socket đến room riêng của 1 admin/staff (`admin:{userId}`).
 */
function emitToAdmin(userId, eventName, payload) {
  if (!_io || !userId) return;
  _io.to(`admin:${userId.toString()}`).emit(eventName, {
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
  isAdminOrStaffUser,
  registerNotificationGateway,
  emitToCustomer,
  emitToAdmin,
  emitToRoom,
};
