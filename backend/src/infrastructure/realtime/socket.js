const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../../config/jwt.config');
const User = require('../../modules/auth/models/user.model');
const permissionService = require('../../modules/authorization/services/permission.service');
const { registerJourneyGateway } = require('./journey.gateway');
const notificationsGateway = require('./notifications.gateway');

let _io = null;

/**
 * Trích xuất JWT từ Socket.IO handshake (auth.token hoặc Authorization Bearer header).
 */
function extractSocketToken(socket) {
  const authHeader = socket.handshake?.headers?.authorization || '';
  return (
    socket.handshake?.auth?.token ||
    (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null)
  );
}

/**
 * Xác thực JWT và nạp đầy đủ thông tin User (role_id, department_id, permissions).
 * Nguồn chân lý duy nhất cho mọi gateway Socket.IO (sửa triệt để CRIT-03).
 */
async function authenticateSocketToken(rawToken) {
  if (!rawToken) {
    const err = new Error('Unauthorized: Thiếu token xác thực');
    err.code = 'MISSING_TOKEN';
    throw err;
  }

  let decoded;
  try {
    decoded = jwt.verify(rawToken, JWT_SECRET);
  } catch {
    const err = new Error('Unauthorized: Token không hợp lệ hoặc đã hết hạn');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  const user = await User.findOne({ _id: decoded.id, deleted_at: null })
    .populate('role_id')
    .populate('department_id')
    .select('-password_hash');

  if (!user || user.status !== 'ACTIVE') {
    const err = new Error('Unauthorized: Tài khoản không hợp lệ hoặc bị khóa');
    err.code = 'INACTIVE_USER';
    throw err;
  }

  user.department = user.department_id || null;
  user.permissions = await permissionService.getEffectivePermissions(user);
  user._permissionsComputed = true;

  return user;
}

/**
 * Khởi tạo Socket.IO tập trung:
 * - Chỉ đăng ký 1 middleware xác thực JWT + nạp `permissions` duy nhất trên namespace `/` (CRIT-03).
 * - Gắn `journey.gateway` và `notifications.gateway` trên cùng kết nối.
 */
function initSocket(io) {
  if (!io) return null;
  if (io._tourgoSocketInitialized) {
    return io;
  }

  _io = io;
  io._tourgoSocketInitialized = true;
  notificationsGateway.setIO(io);

  io.use(async (socket, next) => {
    try {
      const rawToken = extractSocketToken(socket);
      socket.user = await authenticateSocketToken(rawToken);
      return next();
    } catch (err) {
      return next(new Error(err.message || 'Unauthorized: Token không hợp lệ hoặc đã hết hạn'));
    }
  });

  io.on('connection', async (socket) => {
    registerJourneyGateway(socket);
    await notificationsGateway.registerNotificationGateway(socket, {
      authenticateSocketToken,
    });
  });

  console.log('[Realtime] Socket.IO initialized with unified JWT/RBAC middleware');
  return io;
}

function getIO() {
  return _io;
}

module.exports = {
  initSocket,
  getIO,
  extractSocketToken,
  authenticateSocketToken,
};
