const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../../config/jwt.config');
const User = require('../../modules/auth/models/user.model');
const ApiResponse = require('../utils/api-response');
const permissionService = require('../../modules/rbac/services/permission.service');
const { AUTH_ERROR_CODES } = require('../constants/error-codes');

// Các endpoint được phép truy cập ngay cả khi must_change_password = true (FR-AU-07)
const FIRST_PASSWORD_ALLOWED_PATHS = [
  '/api/auth/me',
  '/api/auth/change-first-password',
  '/api/auth/logout',
  '/api/v1/auth/me',
  '/api/v1/auth/change-first-password',
  '/api/v1/auth/logout',
  '/api/v1/customer/profile',
];

/**
 * Middleware Authentication: Xác thực JWT, populate role + department đúng 1 lần mỗi request,
 * tính quyền hiệu lực và chặn người dùng chưa đổi mật khẩu tạm lần đầu.
 */
const authenticate = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return ApiResponse.error(res, 401, 'Bạn chưa đăng nhập. Vui lòng đăng nhập để tiếp tục.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || JWT_SECRET);

    // Đọc DB 1 lần kèm populate role_id và department_id (FR-AU-02)
    const user = await User.findOne({ _id: decoded.id, deleted_at: null })
      .populate('role_id')
      .populate({
        path: 'department_id',
        populate: { path: 'head_id', select: 'full_name email phone' },
      })
      .select('-password_hash');

    if (!user) {
      return ApiResponse.error(res, 401, 'Tài khoản không tồn tại hoặc đã bị vô hiệu hóa.');
    }

    if (user.status !== 'ACTIVE') {
      return ApiResponse.error(res, 403, 'Tài khoản chưa được kích hoạt hoặc đã bị khóa.');
    }

    // Gắn user, department và quyền hiệu lực vào req
    req.user = user;
    req.user.department = user.department_id || null;
    req.user.permissions = await permissionService.getEffectivePermissions(user);
    req.user._permissionsComputed = true;

    // Kiểm tra bắt buộc đổi mật khẩu tạm lần đầu (FR-AU-07)
    if (user.must_change_password) {
      const fullPath = `${req.baseUrl || ''}${req.path || ''}`.replace(/\/+$/, '');
      if (!FIRST_PASSWORD_ALLOWED_PATHS.includes(fullPath)) {
        return ApiResponse.error(
          res,
          403,
          'Tài khoản cần đổi mật khẩu tạm lần đầu trước khi sử dụng hệ thống.',
          [],
          { code: AUTH_ERROR_CODES.PASSWORD_CHANGE_REQUIRED }
        );
      }
    }

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return ApiResponse.error(res, 401, 'Token không hợp lệ.');
    }
    if (error.name === 'TokenExpiredError') {
      return ApiResponse.error(res, 401, 'Token đã hết hạn. Vui lòng đăng nhập lại.');
    }
    next(error);
  }
};

/**
 * Middleware Authorization cũ theo Role (Legacy — giữ tương thích ngược cho các route chưa chuyển sang requireRole)
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.error(res, 401, 'Bạn chưa đăng nhập.');
    }

    const userRoles = [];
    if (Array.isArray(req.user.roles) && req.user.roles.length > 0) {
      userRoles.push(...req.user.roles);
    }

    if (req.user.role_id && req.user.role_id.code) {
      const codeUpper = req.user.role_id.code.toUpperCase();
      userRoles.push(codeUpper);
      if (codeUpper === 'STAFF' || codeUpper.includes('STAFF')) userRoles.push('STAFF');
      if (codeUpper === 'ADMIN') userRoles.push('ADMIN');
      if (codeUpper === 'CUSTOMER') userRoles.push('CUSTOMER');
    }

    const allowedRoles = roles.map((r) => r.toUpperCase());
    const hasRole = userRoles.some((role) => allowedRoles.includes(role.toUpperCase()));

    if (!hasRole) {
      return ApiResponse.error(
        res,
        403,
        'Bạn không có quyền thực hiện hành động này.',
        [],
        { code: AUTH_ERROR_CODES.PERMISSION_DENIED }
      );
    }

    next();
  };
};

module.exports = { authenticate, authorize };
