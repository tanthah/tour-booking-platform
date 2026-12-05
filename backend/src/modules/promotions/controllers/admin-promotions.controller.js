const couponService = require('../services/coupon.service');
const couponReportService = require('../services/couponReport.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/** POST /api/coupons/admin — Tạo coupon mới */
const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await couponService.createCoupon(req.body, req.user._id);
  ApiResponse.success(res, 201, 'Tạo mã giảm giá thành công', coupon);
});

/** POST /api/coupons/admin/batch — Phát hành mã giảm giá theo lô */
const createBatchCoupons = asyncHandler(async (req, res) => {
  const result = await couponService.createBatchCoupons(req.body, req.user._id);
  ApiResponse.success(res, 201, 'Phát hành lô mã giảm giá thành công', result);
});

/** GET /api/coupons/admin — Danh sách coupon (phân trang, lọc) */
const getAllCoupons = asyncHandler(async (req, res) => {
  const result = await couponService.getAllCoupons(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách mã giảm giá thành công', result);
});

/** GET /api/coupons/admin/report — Báo cáo thống kê tổng quan */
const getCouponReport = asyncHandler(async (req, res) => {
  const report = await couponReportService.getCouponReport();
  ApiResponse.success(res, 200, 'Lấy báo cáo thống kê coupon thành công', report);
});

/** GET /api/coupons/admin/usages/all — Toàn bộ lịch sử sử dụng có lọc */
const getAllUsages = asyncHandler(async (req, res) => {
  const result = await couponReportService.getAllUsages(req.query);
  ApiResponse.success(res, 200, 'Lấy lịch sử sử dụng thành công', result);
});

/** GET /api/coupons/admin/usages/export — Xuất CSV lịch sử sử dụng */
const exportUsagesCsv = asyncHandler(async (req, res) => {
  const csvData = await couponReportService.exportUsagesToCsv(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="coupon_usages_report.csv"');
  res.status(200).send(csvData);
});

/** GET /api/coupons/admin/:id — Chi tiết coupon */
const getCouponById = asyncHandler(async (req, res) => {
  const coupon = await couponService.getCouponById(req.params.id);
  ApiResponse.success(res, 200, 'Lấy chi tiết mã giảm giá thành công', coupon);
});

/** PATCH /api/coupons/admin/:id — Cập nhật coupon */
const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await couponService.updateCoupon(req.params.id, req.body);
  ApiResponse.success(res, 200, 'Cập nhật mã giảm giá thành công', coupon);
});

/** PATCH /api/coupons/admin/:id/status — Bật/tắt coupon */
const changeStatus = asyncHandler(async (req, res) => {
  const coupon = await couponService.changeStatus(req.params.id, req.body.status);
  ApiResponse.success(res, 200, 'Đổi trạng thái mã giảm giá thành công', coupon);
});

/** DELETE /api/coupons/admin/:id — Xóa mềm coupon */
const deleteCoupon = asyncHandler(async (req, res) => {
  await couponService.deleteCoupon(req.params.id);
  ApiResponse.success(res, 200, 'Xóa mã giảm giá thành công');
});

/** GET /api/coupons/admin/:id/usages — Lịch sử sử dụng của một coupon */
const getCouponUsages = asyncHandler(async (req, res) => {
  const result = await couponService.getCouponUsages(req.params.id, req.query);
  ApiResponse.success(res, 200, 'Lấy lịch sử sử dụng thành công', result);
});

module.exports = {
  createCoupon,
  createBatchCoupons,
  getAllCoupons,
  getCouponReport,
  getAllUsages,
  exportUsagesCsv,
  getCouponById,
  updateCoupon,
  changeStatus,
  deleteCoupon,
  getCouponUsages,
};
