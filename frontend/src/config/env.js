/**
 * Tập trung các biến môi trường cho Frontend (Vite)
 */
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const SOCKET_URL = (
  import.meta.env.VITE_SOCKET_URL || API_URL.replace(/\/api$/, '')
).replace(/\/+$/, '');

export const env = {
  API_URL,
  SOCKET_URL,
};
console.log('API_URL =', import.meta.env.VITE_API_URL);

export default env;
