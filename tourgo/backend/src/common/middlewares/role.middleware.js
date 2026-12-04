const ApiResponse = require('../utils/api-response');
const { ROLES } = require('../constants/roles');
const { AUTH_ERROR_CODES } = require('../constants/error-codes');

/**
 * Chuẩn hóa lấy mã vai trò hiện tại của user theo mô hình RBAC Phòng ban v2.0 (`role_id.code`).
 * Có fallback nhẹ sang mảng legacy `roles` nếu bản ghi cũ chưa được populate `role_id`.
 * @param {object|null|undefined} user
 * @returns {string|null} 'admin' | 'staff' | 'customer' | mã vai trò lowercase khác | null
 */
const getUserRoleCode = (user) => {
  if (!user) return null;

  if (user.role_id && typeof user.role_id === 'object' && user.role_id.code) {
    const normalized = String(user.role_id.code).trim().toLowerCase();
    if (normalized === ROLES.ADMIN) return ROLES.ADMIN;
    if (normalized === ROLES.CUSTOMER) return ROLES.CUSTOMER;
    if (normalized === ROLES.STAFF || normalized.includes('staff')) return ROLES.STAFF;
    return normalized;
  }

  if (Array.isArray(user.roles) && user.roles.length > 0) {
    const upper = user.roles.map((r) => String(r).trim().toUpperCase());
    if (upper.includes('ADMIN')) return ROLES.ADMIN;
    if (upper.includes('STAFF')) return ROLES.STAFF;
    if (upper.includes('CUSTOMER')) return ROLES.CUSTOMER;
    return String(user.roles[0]).trim().toLowerCase();
  }

  return null;
};

/**
 * Middleware kiểm tra vai trò của tài khoản đã xác thực (`customer` / `staff` / `admin`) theo `role_id.code`.
 * Mặc định từ chối (HTTP 403) nếu vai trò không nằm trong danh sách cho phép.
 * @param {...(string|string[])} allowedRoles
 */
const requireRole = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles
    .flat()
    .filter(Boolean)
    .map((role) => String(role).trim().toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.error(res, 401, 'Bạn chưa đăng nhập. Vui lòng đăng nhập để tiếp tục.');
    }

    const userRoleCode = getUserRoleCode(req.user);
    const rawRoleCode =
      req.user.role_id && typeof req.user.role_id === 'object' && req.user.role_id.code
        ? String(req.user.role_id.code).trim().toLowerCase()
        : null;

    const isAllowed =
      (userRoleCode && normalizedAllowed.includes(userRoleCode)) ||
      (rawRoleCode && normalizedAllowed.includes(rawRoleCode));

    if (!isAllowed) {
      return ApiResponse.error(
        res,
        403,
        'Bạn không có quyền truy cập khu vực này.',
        [],
        { code: AUTH_ERROR_CODES.PERMISSION_DENIED }
      );
    }

    return next();
  };
};

const requireAdmin = requireRole(ROLES.ADMIN);
const requireStaffOrAdmin = requireRole(ROLES.ADMIN, ROLES.STAFF);
const requireCustomer = requireRole(ROLES.CUSTOMER);

module.exports = {
  getUserRoleCode,
  requireRole,
  requireAdmin,
  requireStaffOrAdmin,
  requireCustomer,
};
