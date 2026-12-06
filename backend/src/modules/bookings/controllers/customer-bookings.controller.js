const bookingService = require('../services/booking.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');
const { getUserRoleCode } = require('../../../common/middlewares/role.middleware');
const { ROLES } = require('../../../common/constants/roles');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

/**
 * Kiểm tra tài khoản có quyền xem đơn hàng ở vai trò quản trị theo RBAC v2.0
 */
const hasBookingViewAccess = (user) => {
  const roleCode = getUserRoleCode(user);
  if (roleCode === ROLES.ADMIN) return true;
  const permissions = Array.isArray(user?.permissions) ? user.permissions : [];
  return permissions.includes(PERMISSIONS.BOOKING_VIEW);
};

// MED-04: Không gọi đồng bộ expirePendingOrders() trong HTTP handler (đã chuyển sang expire-order.job.js)
const checkout = asyncHandler(async (req, res) => {
  const order = await bookingService.createOrderFromCart(req.user._id, req.body);
  return ApiResponse.success(res, 201, 'Đặt tour thành công', order);
});

const getMyOrders = asyncHandler(async (req, res) => {
  const result = await bookingService.getMyOrders(req.user._id, req.query);
  return ApiResponse.success(res, 200, 'Lấy lịch sử đơn hàng thành công', result);
});

const getOrderDetail = asyncHandler(async (req, res) => {
  const isStaff = hasBookingViewAccess(req.user);
  const order = await bookingService.getOrderDetail(
    req.user._id,
    req.params.id,
    isStaff ? ['ADMIN', 'STAFF'] : []
  );
  return ApiResponse.success(res, 200, 'Lấy chi tiết đơn hàng thành công', order);
});

const cancelOrder = asyncHandler(async (req, res) => {
  const result = await bookingService.cancelOrder(req.user._id, req.params.id, req.body.cancel_reason);
  return ApiResponse.success(res, 200, 'Hủy đơn hàng thành công', result);
});

const getOrderLogs = asyncHandler(async (req, res) => {
  const isStaff = hasBookingViewAccess(req.user);
  const logs = await bookingService.getOrderLogs(req.params.id, {
    userId: req.user._id,
    isStaff,
  });
  return ApiResponse.success(res, 200, 'Lấy nhật ký đơn hàng thành công', logs);
});

module.exports = {
  checkout,
  getMyOrders,
  getOrderDetail,
  cancelOrder,
  getOrderLogs,
};
