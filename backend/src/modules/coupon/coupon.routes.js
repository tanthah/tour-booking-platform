const express = require('express');
const router = express.Router();
const couponController = require('./coupon.controller');
const { authenticate } = require('../../common/middlewares/auth.middleware');
const requirePermission = require('../../common/middlewares/permission.middleware');
const validate = require('../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../common/constants/permission-keys');
const {
  createCouponValidation,
  updateCouponValidation,
  couponIdValidation,
  changeCouponStatusValidation,
  listCouponsValidation,
  validateCouponInput,
} = require('./coupon.validation');

// ============ CUSTOMER ROUTES — Khách hàng sử dụng coupon ============

// Lấy danh sách mã giảm giá công khai đang áp dụng (cho trang ưu đãi)
router.get('/public', couponController.getPublicCoupons);
router.get('/available', couponController.getPublicCoupons);

// Kiểm tra và tính mức giảm giá cho mã coupon (cần đăng nhập)
router.post('/validate', authenticate, validateCouponInput, validate, couponController.validateCoupon);

// Gợi ý mã giảm giá tốt nhất cho đơn hàng hiện tại (Giai đoạn 6)
router.post('/recommend', authenticate, couponController.recommendBestCoupon);

// ============ ADMIN ROUTES — Quản lý coupon & Báo cáo ============

// Báo cáo thống kê hiệu quả chiến dịch (Giai đoạn 5)
router.get('/admin/report', authenticate, requirePermission(PERMISSIONS.COUPON_VIEW), couponController.getCouponReport);

// Toàn bộ lịch sử sử dụng có lọc & xuất CSV (Giai đoạn 5)
router.get('/admin/usages/all', authenticate, requirePermission(PERMISSIONS.COUPON_VIEW), couponController.getAllUsages);
router.get('/admin/usages/export', authenticate, requirePermission(PERMISSIONS.COUPON_VIEW), couponController.exportUsagesCsv);

// Lấy danh sách tất cả coupon (phân trang, lọc, tìm kiếm)
router.get('/admin', authenticate, requirePermission(PERMISSIONS.COUPON_VIEW), listCouponsValidation, couponController.getAllCoupons);

// Tạo coupon mới
router.post('/admin', authenticate, requirePermission(PERMISSIONS.COUPON_MANAGE), createCouponValidation, validate, couponController.createCoupon);

// Phát hành coupon theo lô (Giai đoạn 5)
router.post('/admin/batch', authenticate, requirePermission(PERMISSIONS.COUPON_MANAGE), couponController.createBatchCoupons);

// Lấy chi tiết coupon theo ID
router.get('/admin/:id', authenticate, requirePermission(PERMISSIONS.COUPON_VIEW), couponIdValidation, validate, couponController.getCouponById);

// Cập nhật thông tin coupon
router.patch('/admin/:id', authenticate, requirePermission(PERMISSIONS.COUPON_MANAGE), updateCouponValidation, validate, couponController.updateCoupon);

// Đổi trạng thái coupon (ACTIVE / INACTIVE)
router.patch('/admin/:id/status', authenticate, requirePermission(PERMISSIONS.COUPON_MANAGE), changeCouponStatusValidation, validate, couponController.changeStatus);

// Xóa mềm coupon
router.delete('/admin/:id', authenticate, requirePermission(PERMISSIONS.COUPON_MANAGE), couponIdValidation, validate, couponController.deleteCoupon);

// Xem lịch sử sử dụng của một coupon cụ thể
router.get('/admin/:id/usages', authenticate, requirePermission(PERMISSIONS.COUPON_VIEW), couponIdValidation, validate, couponController.getCouponUsages);

module.exports = router;
