const cancellationService = require('../services/cancellation.service');
const refundService = require('../services/refund.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');
const { getUserRoleCode } = require('../../../common/middlewares/role.middleware');
const { ROLES } = require('../../../common/constants/roles');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

/**
 * Chuẩn hóa kiểm tra quyền xem thông tin hủy/hoàn tiền của Staff/Admin (RBAC v2.0)
 */
const hasCancellationStaffAccess = (user) => {
  const roleCode = getUserRoleCode(user);
  if (roleCode === ROLES.ADMIN) return true;
  const permissions = Array.isArray(user?.permissions) ? user.permissions : [];
  return (
    permissions.includes(PERMISSIONS.REFUND_VIEW) ||
    permissions.includes(PERMISSIONS.BOOKING_VIEW) ||
    permissions.includes(PERMISSIONS.BOOKING_CANCEL_REVIEW) ||
    permissions.includes(PERMISSIONS.REFUND_APPROVE)
  );
};

/**
 * PATCH /api/orders/:id/cancel | POST /api/v1/customer/cancellations/orders/:id
 * Khách hàng gửi yêu cầu hủy tour theo quy trình 2 bước (Q3)
 */
const requestCancelOrder = asyncHandler(async (req, res) => {
  const reason = req.body.cancel_reason || req.body.reason || '';
  const result = await cancellationService.requestCancellation(
    req.user._id,
    req.params.id,
    reason
  );
  ApiResponse.success(
    res,
    201,
    'Đã gửi yêu cầu hủy tour. Nhân viên sẽ kiểm tra và phản hồi sớm nhất.',
    result
  );
});

/**
 * GET /api/orders/:id/cancellations | GET /api/v1/customer/cancellations/orders/:id
 * Lấy danh sách yêu cầu hủy, ước tính phí và lịch sử hoàn tiền của 1 đơn hàng
 */
const getOrderCancellations = asyncHandler(async (req, res) => {
  const isStaff = hasCancellationStaffAccess(req.user);
  const result = await cancellationService.getOrderCancellationsForUser(
    req.params.id,
    req.user._id,
    isStaff
  );
  ApiResponse.success(res, 200, 'Lấy thông tin hủy tour & hoàn tiền thành công', result);
});

/**
 * GET /api/orders/:id/refunds | GET /api/v1/customer/cancellations/orders/:id/refunds
 * Lấy lịch sử hoàn tiền của 1 đơn hàng (đã gỡ Order.findById khỏi controller — MED-01)
 */
const getOrderRefunds = asyncHandler(async (req, res) => {
  const isStaff = hasCancellationStaffAccess(req.user);
  const refunds = await refundService.getOrderRefundsForUser(
    req.params.id,
    req.user._id,
    isStaff
  );
  ApiResponse.success(res, 200, 'Lấy lịch sử hoàn tiền thành công', refunds);
});

/**
 * GET /api/v1/customer/cancellations
 * Danh sách yêu cầu hủy tour của khách hàng hiện tại
 */
const getMyCancellations = asyncHandler(async (req, res) => {
  const result = await cancellationService.getMyCancellations(req.user._id, req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách yêu cầu hủy tour thành công', result);
});

module.exports = {
  requestCancelOrder,
  getOrderCancellations,
  getOrderRefunds,
  getMyCancellations,
  hasCancellationStaffAccess,
};
