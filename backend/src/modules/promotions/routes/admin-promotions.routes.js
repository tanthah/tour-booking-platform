const express = require('express');
const router = express.Router();
const adminPromotionsController = require('../controllers/admin-promotions.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const {
  createCouponValidation,
  createBatchCouponsValidation,
  updateCouponValidation,
  couponIdValidation,
  changeCouponStatusValidation,
  listCouponsValidation,
} = require('../validations/promotions.validation');

// Mọi thao tác quản trị mã giảm giá bắt buộc qua chuỗi JWT -> vai trò nhân viên/admin -> quyền (Default-Deny)
router.use(authenticate, requireStaffOrAdmin);

// Báo cáo thống kê hiệu quả chiến dịch
router.get('/report', requirePermission(PERMISSIONS.COUPON_VIEW), adminPromotionsController.getCouponReport);

// Toàn bộ lịch sử sử dụng có lọc & xuất CSV
router.get('/usages/all', requirePermission(PERMISSIONS.COUPON_VIEW), adminPromotionsController.getAllUsages);
router.get('/usages/export', requirePermission(PERMISSIONS.COUPON_VIEW), adminPromotionsController.exportUsagesCsv);

// Lấy danh sách tất cả coupon (phân trang, lọc, tìm kiếm)
router.get('/', requirePermission(PERMISSIONS.COUPON_VIEW), listCouponsValidation, validate, adminPromotionsController.getAllCoupons);

// Tạo coupon mới
router.post('/', requirePermission(PERMISSIONS.COUPON_MANAGE), createCouponValidation, validate, adminPromotionsController.createCoupon);

// Phát hành coupon theo lô
router.post('/batch', requirePermission(PERMISSIONS.COUPON_MANAGE), createBatchCouponsValidation, validate, adminPromotionsController.createBatchCoupons);

// Lấy chi tiết coupon theo ID
router.get('/:id', requirePermission(PERMISSIONS.COUPON_VIEW), couponIdValidation, validate, adminPromotionsController.getCouponById);

// Cập nhật thông tin coupon
router.patch('/:id', requirePermission(PERMISSIONS.COUPON_MANAGE), updateCouponValidation, validate, adminPromotionsController.updateCoupon);

// Đổi trạng thái coupon (ACTIVE / INACTIVE)
router.patch('/:id/status', requirePermission(PERMISSIONS.COUPON_MANAGE), changeCouponStatusValidation, validate, adminPromotionsController.changeStatus);

// Xóa mềm coupon
router.delete('/:id', requirePermission(PERMISSIONS.COUPON_MANAGE), couponIdValidation, validate, adminPromotionsController.deleteCoupon);

// Xem lịch sử sử dụng của một coupon cụ thể
router.get('/:id/usages', requirePermission(PERMISSIONS.COUPON_VIEW), couponIdValidation, validate, adminPromotionsController.getCouponUsages);

module.exports = router;
