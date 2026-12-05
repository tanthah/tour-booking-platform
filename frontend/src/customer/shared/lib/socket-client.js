import { io } from 'socket.io-client';
import env from '../../../config/env';
import { getCustomerToken } from '../constants/storageKeys';

/**
 * Khởi tạo kết nối Socket.IO cho phân hệ Khách hàng dùng token `tourgo_customer_token`.
 */
export function createCustomerSocket(options = {}) {
  const token = getCustomerToken();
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

export default createCustomerSocket;
