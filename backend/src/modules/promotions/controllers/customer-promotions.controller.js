const couponService = require('../services/coupon.service');
const couponRecommendService = require('../services/couponRecommend.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/**
 * POST /api/coupons/validate (và /api/v1/customer/promotions/validate)
 * Kiểm tra mã coupon và tính mức giảm
 */
const validateCoupon = asyncHandler(async (req, res) => {
  try {
    const { code, subtotal, tour_ids, items } = req.body;
    const { coupon, discountAmount, eligibleSubtotal } = await couponService.validateCoupon(
      req.user._id,
      code,
      Number(subtotal),
      { tourIds: tour_ids, items }
    );

    const finalTotal = Math.max(0, Number(subtotal) - discountAmount);

    ApiResponse.success(res, 200, 'Áp dụng mã giảm giá thành công', {
      valid: true,
      coupon_id: coupon._id,
      code: coupon.code,
      discount_percent: coupon.discount_percent,
      max_discount_amount: coupon.max_discount_amount,
      discount_amount: discountAmount,
      discountAmount,
      eligible_subtotal: eligibleSubtotal,
      final_total: finalTotal,
      finalTotal,
      description: coupon.description,
      coupon: {
        _id: coupon._id,
        code: coupon.code,
        discount_percent: coupon.discount_percent,
        max_discount_amount: coupon.max_discount_amount,
        min_order_amount: coupon.min_order_amount,
      },
    });
  } catch (error) {
    const statusCode = error.statusCode || 400;
    ApiResponse.error(res, statusCode, error.message);
  }
});

/**
 * POST /api/coupons/recommend (và /api/v1/customer/promotions/recommend)
 * Gợi ý mã giảm giá tốt nhất cho khách hàng
 */
const recommendBestCoupon = asyncHandler(async (req, res) => {
  const { subtotal, tour_ids, items } = req.body;
  const result = await couponRecommendService.recommendBestCoupon(
    req.user._id,
    Number(subtotal) || 0,
    { tourIds: tour_ids, items }
  );
  ApiResponse.success(res, 200, 'Gợi ý mã giảm giá thành công', result);
});

/**
 * GET /api/coupons/public | /api/coupons/available (và /api/v1/customer/promotions)
 * Lấy danh sách mã giảm giá công khai đang có hiệu lực cho trang ưu đãi
 */
const getPublicCoupons = asyncHandler(async (req, res) => {
  const coupons = await couponService.getPublicCoupons();
  ApiResponse.success(res, 200, 'Lấy danh sách mã giảm giá thành công', coupons);
});

module.exports = {
  validateCoupon,
  recommendBestCoupon,
  getPublicCoupons,
};
