import axiosClient from '../../../shared/lib/api-client';

/**
 * Promotions API (Customer) - Gọi các API liên quan đến Mã giảm giá
 */
export const getPublicCoupons = async () => {
  try {
    const res = await axiosClient.get('/coupons/public');
    // axiosClient unwrap response.data -> res là { success: true, message: ..., data: [...] }
    return res?.data || [];
  } catch (error) {
    console.error('Lỗi khi tải danh sách mã giảm giá công khai:', error);
    throw error;
  }
};

/**
 * Kiểm tra mã coupon trước khi đặt tour
 * @param {string} code - Mã coupon
 * @param {number} subtotal - Tổng tiền đơn
 * @param {object} [context] - Thông tin bổ sung ({ tourIds, items })
 */
export const validateCouponCode = async (code, subtotal, context = {}) => {
  try {
    const payload = {
      code: code.trim().toUpperCase(),
      subtotal: Number(subtotal),
    };
    if (Array.isArray(context.tourIds)) payload.tour_ids = context.tourIds;
    if (Array.isArray(context.items)) payload.items = context.items;

    const res = await axiosClient.post('/coupons/validate', payload);
    return res?.data || res;
  } catch (error) {
    console.error('Lỗi khi kiểm tra mã coupon:', error);
    throw error;
  }
};

/**
 * Gợi ý mã giảm giá tốt nhất cho đơn hàng hiện tại
 * @param {number} subtotal - Tổng tiền tạm tính
 * @param {object} [context] - Thông tin bổ sung ({ tourIds, items })
 */
export const recommendBestCoupon = async (subtotal, context = {}) => {
  try {
    const payload = {
      subtotal: Number(subtotal) || 0,
    };
    if (Array.isArray(context.tourIds)) payload.tour_ids = context.tourIds;
    if (Array.isArray(context.items)) payload.items = context.items;

    const res = await axiosClient.post('/coupons/recommend', payload);
    return res?.data || res;
  } catch (error) {
    console.error('Lỗi khi gợi ý mã giảm giá tốt nhất:', error);
    throw error;
  }
};

const promotionsApi = {
  getPublicCoupons,
  validateCouponCode,
  recommendBestCoupon,
  getPublicPromotionBanner: async () => {
    try {
      const res = await axiosClient.get('/page-banners/public/promotions');
      return typeof res?.data?.image_url === 'string' && res.data.image_url.trim()
        ? res.data
        : null;
    } catch {
      return null;
    }
  },
};

export default promotionsApi;
