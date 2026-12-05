/**
 * Danh mục mã lỗi chuẩn hóa cho phân hệ Phân quyền & Phòng ban (Mục 8.5 Đặc tả v2.0)
 */
const AUTH_ERROR_CODES = {
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  PASSWORD_CHANGE_REQUIRED: 'PASSWORD_CHANGE_REQUIRED',
  GRANT_SELF: 'GRANT_SELF',
  GRANT_CROSS_DEPARTMENT: 'GRANT_CROSS_DEPARTMENT',
  GRANT_TARGET_NOT_MEMBER: 'GRANT_TARGET_NOT_MEMBER',
  GRANT_OUT_OF_CEILING: 'GRANT_OUT_OF_CEILING',
  GRANT_NOT_HELD: 'GRANT_NOT_HELD',
  GRANT_NOT_DELEGABLE: 'GRANT_NOT_DELEGABLE',
  LOCKED_BY_ADMIN: 'LOCKED_BY_ADMIN',
  DEPARTMENT_INACTIVE: 'DEPARTMENT_INACTIVE',
  NOT_TOUR_LEAD: 'NOT_TOUR_LEAD',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  HEAD_EXISTS: 'HEAD_EXISTS',
  VERSION_CONFLICT: 'VERSION_CONFLICT',
  MISSING_DEPENDENCY: 'MISSING_DEPENDENCY',
  MULTIPLE_TOUR_LEADS: 'MULTIPLE_TOUR_LEADS',
};

/**
 * Tạo HTTP Error chuẩn hóa có statusCode, errorCode và details
 * @param {number} statusCode
 * @param {string} errorCode
 * @param {string} message
 * @param {Object} [details]
 */
function createAuthError(statusCode, errorCode, message, details = null) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.errorCode = errorCode;
  if (details && typeof details === 'object') {
    err.details = details;
  }
  return err;
}

module.exports = {
  AUTH_ERROR_CODES,
  createAuthError,
};
