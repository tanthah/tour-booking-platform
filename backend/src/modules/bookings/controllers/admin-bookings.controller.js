const bookingAdminService = require('../services/booking-admin.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

// MED-04: Không gọi đồng bộ expirePendingOrders() trong HTTP GET (đã chuyển sang expire-order.job.js)
const getAllOrdersAdmin = asyncHandler(async (req, res) => {
  const result = await bookingAdminService.getAllOrdersAdmin(req.query);
  return ApiResponse.success(res, 200, 'Lấy danh sách đơn hàng thành công', result);
});

const getOrderDetailAdmin = asyncHandler(async (req, res) => {
  const order = await bookingAdminService.getOrderDetailAdmin(req.params.id);
  return ApiResponse.success(res, 200, 'Lấy chi tiết đơn hàng thành công', order);
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await bookingAdminService.updateOrderStatus(req.params.id, req.body, req.user._id);
  return ApiResponse.success(res, 200, 'Cập nhật trạng thái đơn hàng thành công', order);
});

const confirmDeposit = asyncHandler(async (req, res) => {
  const order = await bookingAdminService.confirmDeposit(req.params.id, req.user._id);
  return ApiResponse.success(res, 200, 'Xác nhận đặt cọc 30% thành công', order);
});

const companyCancel = asyncHandler(async (req, res) => {
  const result = await bookingAdminService.companyCancelOrder(req.params.id, req.user._id, req.body.cancel_reason);
  return ApiResponse.success(res, 200, 'Công ty hủy tour thành công, đã tạo yêu cầu hoàn tiền 100%', result);
});

const resolveOverdue = asyncHandler(async (req, res) => {
  const result = await bookingAdminService.resolveOverdueOrder(req.params.id, req.user._id, req.body);
  return ApiResponse.success(res, 200, 'Xử lý đơn quá hạn thành công', result);
});

const addOrderNote = asyncHandler(async (req, res) => {
  const note = await bookingAdminService.addOrderNote(req.params.id, req.user._id, req.body.content);
  return ApiResponse.success(res, 201, 'Thêm ghi chú nội bộ thành công', note);
});

const getOrderLogsAdmin = asyncHandler(async (req, res) => {
  const logs = await bookingAdminService.getOrderLogs(req.params.id, {
    userId: req.user._id,
    isStaff: true,
  });
  return ApiResponse.success(res, 200, 'Lấy nhật ký đơn hàng thành công', logs);
});

module.exports = {
  getAllOrdersAdmin,
  getOrderDetailAdmin,
  updateOrderStatus,
  confirmDeposit,
  companyCancel,
  resolveOverdue,
  addOrderNote,
  getOrderLogsAdmin,
};
