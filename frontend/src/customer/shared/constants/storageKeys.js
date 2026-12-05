/**
 * Khóa lưu trữ phiên cục bộ dành riêng cho phân hệ Khách hàng (CRIT-02).
 * Tách biệt hoàn toàn với phân hệ Admin (`tourgo_admin_*`) để 2 phiên có thể hoạt động song song trên cùng origin.
 */
export const CUSTOMER_STORAGE_KEYS = Object.freeze({
  TOKEN: 'tourgo_customer_token',
  USER: 'tourgo_customer_user',
  PROFILE_TAB: 'tourgo_customer_profile_tab',
});

// Khóa bàn giao tạm khi nhân viên/Admin đăng nhập qua AuthModal chung (sẽ bỏ khi tách AdminLoginPage ở Phase 18)
const ADMIN_HANDOFF_KEYS = Object.freeze({
  TOKEN: 'tourgo_admin_token',
  USER: 'tourgo_admin_user',
});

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

export function setAdminHandoffSession(token, user) {
  if (token) {
    localStorage.setItem(ADMIN_HANDOFF_KEYS.TOKEN, token);
  }
  if (user) {
    localStorage.setItem(ADMIN_HANDOFF_KEYS.USER, JSON.stringify(user));
  }
}

export function isAdminEligibleUser(user) {
  if (!user) return false;
  const roleCode = user.role?.code?.toLowerCase() || '';
  return (
    user.can_access_admin === true ||
    roleCode === 'admin' ||
    (roleCode === 'staff' && Boolean(user.department || user.department_id))
  );
}

export default CUSTOMER_STORAGE_KEYS;
