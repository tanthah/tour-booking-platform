const paymentService = require('../services/payment.service');
const paymentAdminService = require('../services/payment-admin.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/**
 * GET /api/admin/payments | /api/v1/admin/payments
 * Danh sách tất cả giao dịch thanh toán + lọc + thống kê tổng quan cho Admin
 */
const listPayments = asyncHandler(async (req, res) => {
  const { page, limit, status, payment_type, search } = req.query;
  const result = await paymentAdminService.listPayments({
    page,
    limit,
    status,
    payment_type,
    search,
  });
  ApiResponse.success(res, 200, 'Lấy danh sách giao dịch thanh toán thành công', result);
});

/**
 * GET /api/admin/payments/:id | /api/v1/admin/payments/:id
 * Chi tiết 1 giao dịch thanh toán
 */
const getPaymentDetail = asyncHandler(async (req, res) => {
  const payment = await paymentAdminService.getPaymentDetail(req.params.id);
  ApiResponse.success(res, 200, 'Lấy chi tiết giao dịch thanh toán thành công', payment);
});

/**
 * POST /api/admin/payments/:id/sync | /api/v1/admin/payments/:id/sync
 * Chủ động gọi ZaloPay Query API để đồng bộ trạng thái giao dịch
 */
const syncPaymentStatus = asyncHandler(async (req, res) => {
  const result = await paymentAdminService.syncPaymentStatus(req.params.id);
  ApiResponse.success(res, 200, 'Đồng bộ trạng thái giao dịch ZaloPay thành công', result);
});

/**
 * POST /api/payments/admin/refunds/:cancellationId | /api/admin/payments/refunds/:cancellationId
 * Admin phê duyệt và gọi ZaloPay API hoàn tiền
 */
const processRefund = asyncHandler(async (req, res) => {
  const result = await paymentService.processZaloPayRefund({
    cancellationId: req.params.cancellationId,
    adminId: req.user._id,
    notes: req.body.notes,
  });
  ApiResponse.success(res, 200, 'Xử lý hoàn tiền ZaloPay thành công', result);
});

module.exports = {
  listPayments,
  getPaymentDetail,
  syncPaymentStatus,
  processRefund,
};
