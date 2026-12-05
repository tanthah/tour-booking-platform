const ApiResponse = require('../utils/api-response');
const permissionService = require('../../modules/authorization/services/permission.service');
const { AUTH_ERROR_CODES } = require('../constants/error-codes');

/**
 * Middleware kiểm tra quyền truy cập dựa trên permission codes (OR logic)
 * Đọc trực tiếp req.user.permissions đã được tính tại auth.middleware (FR-BE-01, FR-BE-02)
 * @param {...(string|string[])} permissions - Mã quyền hoặc mảng mã quyền cần kiểm tra
 */
const requirePermission = (...permissions) => {
  const flattenedPermissions = permissions.flat().filter(Boolean);

  return async (req, res, next) => {
    try {
      if (!req.user) {
        return ApiResponse.error(res, 401, 'Bạn chưa đăng nhập.');
      }

      const hasAccess = await permissionService.hasPermission(req.user, flattenedPermissions);

      if (!hasAccess) {
        return ApiResponse.error(
          res,
          403,
          'Bạn không có quyền thực hiện hành động này.',
          [],
          {
            code: AUTH_ERROR_CODES.PERMISSION_DENIED,
            required: flattenedPermissions,
          }
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = requirePermission;
