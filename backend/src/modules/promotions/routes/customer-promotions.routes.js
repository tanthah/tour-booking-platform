const express = require('express');
const router = express.Router();
const customerPromotionsController = require('../controllers/customer-promotions.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { validateCouponInput } = require('../validations/promotions.validation');

// Lấy danh sách mã giảm giá công khai đang áp dụng (cho trang ưu đãi)
router.get('/', customerPromotionsController.getPublicCoupons);
router.get('/public', customerPromotionsController.getPublicCoupons);
router.get('/available', customerPromotionsController.getPublicCoupons);

// Kiểm tra và tính mức giảm giá cho mã coupon (cần đăng nhập)
router.post('/validate', authenticate, validateCouponInput, validate, customerPromotionsController.validateCoupon);

// Gợi ý mã giảm giá tốt nhất cho đơn hàng hiện tại
router.post('/recommend', authenticate, customerPromotionsController.recommendBestCoupon);

module.exports = router;
