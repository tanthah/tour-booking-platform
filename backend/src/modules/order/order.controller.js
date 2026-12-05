const orderService = require('./order.service');
const ApiResponse = require('../../common/utils/api-response');
const asyncHandler = require('../../common/utils/async-handler');
const { getUserRoleCode } = require('../../common/middlewares/role.middleware');
const { ROLES } = require('../../common/constants/roles');
const { PERMISSIONS } = require('../../common/constants/permission-keys');

/**
 * Kiểm tra tài khoản có quyền xem đơn hàng ở vai trò quản trị theo RBAC v2.0
 */
const hasBookingViewAccess = (user) => {
  const roleCode = getUserRoleCode(user);
  if (roleCode === ROLES.ADMIN) return true;
  const permissions = Array.isArray(user?.permissions) ? user.permissions : [];
  return permissions.includes(PERMISSIONS.BOOKING_VIEW);
};

const checkout = asyncHandler(async (req, res) => {
  await orderService.expirePendingOrders();
  const order = await orderService.createOrderFromCart(req.user._id, req.body);
  ApiResponse.success(res, 201, 'Đặt tour thành công', order);
});

const getMyOrders = asyncHandler(async (req, res) => {
  await orderService.expirePendingOrders();
  const result = await orderService.getMyOrders(req.user._id, req.query);
  ApiResponse.success(res, 200, 'Lấy lịch sử đơn hàng thành công', result);
});

const getOrderDetail = asyncHandler(async (req, res) => {
  const isStaff = hasBookingViewAccess(req.user);
  const order = await orderService.getOrderDetail(
    req.user._id,
    req.params.id,
    isStaff ? ['ADMIN', 'STAFF'] : []
  );
  ApiResponse.success(res, 200, 'Lấy chi tiết đơn hàng thành công', order);
});

const cancelOrder = asyncHandler(async (req, res) => {
  const result = await orderService.cancelOrder(req.user._id, req.params.id, req.body.cancel_reason);
  ApiResponse.success(res, 200, 'Hủy đơn hàng thành công', result);
});

const getAllOrdersAdmin = asyncHandler(async (req, res) => {
  await orderService.expirePendingOrders();
  const result = await orderService.getAllOrdersAdmin(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách đơn hàng thành công', result);
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(req.params.id, req.body, req.user._id);
  ApiResponse.success(res, 200, 'Cập nhật trạng thái đơn hàng thành công', order);
});

const confirmDeposit = asyncHandler(async (req, res) => {
  const order = await orderService.confirmDeposit(req.params.id, req.user._id);
  ApiResponse.success(res, 200, 'Xác nhận đặt cọc 30% thành công', order);
});

const companyCancel = asyncHandler(async (req, res) => {
  const result = await orderService.companyCancelOrder(req.params.id, req.user._id, req.body.cancel_reason);
  ApiResponse.success(res, 200, 'Công ty hủy tour thành công, đã tạo yêu cầu hoàn tiền 100%', result);
});

const resolveOverdue = asyncHandler(async (req, res) => {
  const result = await orderService.resolveOverdueOrder(req.params.id, req.user._id, req.body);
  ApiResponse.success(res, 200, 'Xử lý đơn quá hạn thành công', result);
});

const addOrderNote = asyncHandler(async (req, res) => {
  const note = await orderService.addOrderNote(req.params.id, req.user._id, req.body.content);
  ApiResponse.success(res, 201, 'Thêm ghi chú nội bộ thành công', note);
});

const getOrderLogs = asyncHandler(async (req, res) => {
  const isStaff = hasBookingViewAccess(req.user);
  const logs = await orderService.getOrderLogs(req.params.id, {
    userId: req.user._id,
    isStaff,
  });
  ApiResponse.success(res, 200, 'Lấy nhật ký đơn hàng thành công', logs);
});

module.exports = {
  checkout,
  getMyOrders,
  getOrderDetail,
  cancelOrder,
  getAllOrdersAdmin,
  updateOrderStatus,
  confirmDeposit,
  companyCancel,
  resolveOverdue,
  addOrderNote,
  getOrderLogs,
};
