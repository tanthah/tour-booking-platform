import { io } from 'socket.io-client';
import env from '../../../config/env';
import { getAdminToken } from '../constants/storageKeys';

/**
 * Khởi tạo kết nối Socket.IO cho phân hệ Quản trị (Admin/Staff) dùng token `tourgo_admin_token`.
 * Cô lập hoàn toàn với Socket.IO phía Khách hàng (CRIT-02 / HIGH-06).
 */
export function createAdminSocket(options = {}) {
  const token = getAdminToken();
  if (!token) return null;

  return io(env.SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 2000,
    ...options,
  });
}

export default createAdminSocket;
