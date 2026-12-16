/**
 * Khóa lưu trữ phiên cục bộ dành riêng cho phân hệ Khách hàng (CRIT-02).
 * Tách biệt hoàn toàn với phân hệ Admin (`tourgo_admin_*`) để 2 phiên hoạt động song song độc lập.
 */
export const CUSTOMER_STORAGE_KEYS = Object.freeze({
  TOKEN: 'tourgo_customer_token',
  USER: 'tourgo_customer_user',
  PROFILE_TAB: 'tourgo_customer_profile_tab',
});

const ADMIN_PORTAL_STORAGE_KEYS = Object.freeze({
  TOKEN: 'tourgo_admin_token',
  USER: 'tourgo_admin_user',
});

export function setAdminPortalSession(token, user) {
  if (token) {
    localStorage.setItem(ADMIN_PORTAL_STORAGE_KEYS.TOKEN, token);
  }
  if (user) {
    localStorage.setItem(ADMIN_PORTAL_STORAGE_KEYS.USER, JSON.stringify(user));
  }
}

export function getCustomerToken() {
  try {
    return localStorage.getItem(CUSTOMER_STORAGE_KEYS.TOKEN);
  } catch {
    return null;
  }
}

export function getCustomerUser() {
  try {
    const raw = localStorage.getItem(CUSTOMER_STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    clearCustomerSession();
    return null;
  }
}

export function setCustomerSession(token, user) {
  if (token) {
    localStorage.setItem(CUSTOMER_STORAGE_KEYS.TOKEN, token);
  }
  if (user) {
    localStorage.setItem(CUSTOMER_STORAGE_KEYS.USER, JSON.stringify(user));
  }
}

export function setCustomerUser(user) {
  if (!user) return;
  localStorage.setItem(CUSTOMER_STORAGE_KEYS.USER, JSON.stringify(user));
}

export function clearCustomerSession() {
  localStorage.removeItem(CUSTOMER_STORAGE_KEYS.TOKEN);
  localStorage.removeItem(CUSTOMER_STORAGE_KEYS.USER);
}

export default CUSTOMER_STORAGE_KEYS;
