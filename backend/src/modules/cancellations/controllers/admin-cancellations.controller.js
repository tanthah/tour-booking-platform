const cancellationService = require('../services/cancellation.service');
const refundService = require('../services/refund.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/**
 * GET /api/admin/cancellations | /api/v1/admin/cancellations
 * Danh sách yêu cầu hủy tour cho Admin / Staff
 */
const listCancellations = asyncHandler(async (req, res) => {
  const { page, limit, status, search } = req.query;
  const result = await cancellationService.listCancellationsAdmin({
    page,
    limit,
    status,
    search,
  });
  ApiResponse.success(res, 200, 'Lấy danh sách yêu cầu hủy tour thành công', result);
});

/**
 * GET /api/admin/cancellations/:id | /api/v1/admin/cancellations/:id
 * Chi tiết yêu cầu hủy tour (kèm thông tin đơn, ước tính phí và danh sách hoàn tiền)
 */
const getCancellationDetail = asyncHandler(async (req, res) => {
  const result = await cancellationService.getCancellationDetailAdmin(req.params.id);
  ApiResponse.success(res, 200, 'Lấy chi tiết yêu cầu hủy tour thành công', result);
});

/**
 * PATCH /api/admin/cancellations/:id/review | /api/v1/admin/cancellations/:id/review
 * Bước 1: Nhân viên có quyền `booking.cancel_review` tiếp nhận & kiểm tra yêu cầu hủy
 */
const reviewCancellation = asyncHandler(async (req, res) => {
  const result = await cancellationService.reviewCancellation(
    req.params.id,
    req.user._id,
    req.body
  );
  ApiResponse.success(res, 200, 'Đã tiếp nhận và kiểm tra yêu cầu hủy tour thành công', result);
});

/**
 * PATCH /api/admin/cancellations/:id/approve | /api/v1/admin/cancellations/:id/approve
 * Bước 2: Admin / Trưởng phòng có quyền `refund.approve` phê duyệt hủy tour
 */
const approveCancellation = asyncHandler(async (req, res) => {
  const result = await cancellationService.approveCancellation(
    req.params.id,
    req.user._id,
    req.body
  );
  ApiResponse.success(res, 200, 'Phê duyệt yêu cầu hủy tour thành công', result);
});

/**
 * PATCH /api/admin/cancellations/:id/reject | /api/v1/admin/cancellations/:id/reject
 * Bước 2 (nhánh từ chối): Admin / Trưởng phòng có quyền `refund.approve` từ chối yêu cầu hủy
 */
const rejectCancellation = asyncHandler(async (req, res) => {
  const result = await cancellationService.rejectCancellation(
    req.params.id,
    req.user._id,
    req.body
  );
  ApiResponse.success(res, 200, 'Đã từ chối yêu cầu hủy tour', result);
});

/**
 * GET /api/admin/cancellations/refunds | /api/orders/admin/refunds
 * Danh sách tất cả yêu cầu hoàn tiền
 */
const getAllRefundsAdmin = asyncHandler(async (req, res) => {
  const result = await refundService.getAllRefundsAdmin(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách yêu cầu hoàn tiền thành công', result);
});

/**
 * PATCH /api/admin/cancellations/refunds/:refundId/process | /api/orders/admin/refunds/:refundId/process
 * Bắt đầu duyệt & xử lý hoàn tiền (PENDING → PROCESSING)
 */
const processRefund = asyncHandler(async (req, res) => {
  const refund = await refundService.processRefund(req.params.refundId, req.user._id);
  ApiResponse.success(res, 200, 'Bắt đầu xử lý hoàn tiền thành công', refund);
});

/**
 * PATCH /api/admin/cancellations/refunds/:refundId/complete | /api/orders/admin/refunds/:refundId/complete
 * Xác nhận hoàn tiền thành công (PROCESSING → COMPLETED)
 */
const completeRefund = asyncHandler(async (req, res) => {
  const { transaction_id } = req.body;
  const refund = await refundService.completeRefund(
    req.params.refundId,
    req.user._id,
    transaction_id
  );
  ApiResponse.success(res, 200, 'Xác nhận hoàn tiền thành công', refund);
});

/**
 * PATCH /api/admin/cancellations/refunds/:refundId/fail | /api/orders/admin/refunds/:refundId/fail
 * Ghi nhận hoàn tiền thất bại
 */
const failRefund = asyncHandler(async (req, res) => {
  const { note } = req.body;
  const refund = await refundService.failRefund(req.params.refundId, req.user._id, note);
  ApiResponse.success(res, 200, 'Đã ghi nhận hoàn tiền thất bại', refund);
});

module.exports = {
  listCancellations,
  getCancellationDetail,
  reviewCancellation,
  approveCancellation,
  rejectCancellation,
  getAllRefundsAdmin,
  processRefund,
  completeRefund,
  failRefund,
};
