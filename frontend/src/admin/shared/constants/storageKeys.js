/**
 * Khóa lưu trữ phiên cục bộ dành riêng cho phân hệ Quản trị (CRIT-02).
 * Tách biệt hoàn toàn với phân hệ Khách hàng (`tourgo_customer_*`) để tránh ghi đè/rớt phiên chéo.
 */
export const ADMIN_STORAGE_KEYS = Object.freeze({
  TOKEN: 'tourgo_admin_token',
  USER: 'tourgo_admin_user',
});

export function getAdminToken() {
  try {
    return localStorage.getItem(ADMIN_STORAGE_KEYS.TOKEN);
  } catch {
    return null;
  }
}

export function getAdminUser() {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAdminSession(token, user) {
  if (token) {
    localStorage.setItem(ADMIN_STORAGE_KEYS.TOKEN, token);
  }
  if (user) {
    localStorage.setItem(ADMIN_STORAGE_KEYS.USER, JSON.stringify(user));
  }
}

export function setAdminUser(user) {
  if (!user) return;
  localStorage.setItem(ADMIN_STORAGE_KEYS.USER, JSON.stringify(user));
}

export function clearAdminSession() {
  localStorage.removeItem(ADMIN_STORAGE_KEYS.TOKEN);
  localStorage.removeItem(ADMIN_STORAGE_KEYS.USER);
}

export default ADMIN_STORAGE_KEYS;
