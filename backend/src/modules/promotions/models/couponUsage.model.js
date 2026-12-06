const mongoose = require('mongoose');

/**
 * CouponUsage Schema — Ghi nhận lượt sử dụng coupon cho từng booking
 * Trạng thái: RESERVED (giữ lượt khi tạo đơn) → USED (thanh toán xong)
 *             hoặc → RELEASED (đơn hết hạn / hủy)
 *
 * Chống race condition `per_user_limit` (MED-04):
 * Mỗi lượt dùng đang hoạt động (RESERVED / USED) chiếm một `usage_slot` trong khoảng `1..per_user_limit`.
 * Unique partial index đảm bảo tại cùng thời điểm không có 2 tiến trình nào cùng chiếm 1 slot cho cùng (coupon_id, user_id).
 */
const couponUsageSchema = new mongoose.Schema(
  {
    coupon_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Coupon',
      required: [true, 'Coupon ID là bắt buộc'],
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID là bắt buộc'],
    },
    booking_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Booking ID là bắt buộc'],
    },
    // Số tiền giảm thực tế đã chốt tại thời điểm đặt
    discount_amount: {
      type: Number,
      required: [true, 'Số tiền giảm là bắt buộc'],
      min: [0, 'Số tiền giảm phải >= 0'],
    },
    status: {
      type: String,
      enum: ['RESERVED', 'USED', 'RELEASED'],
      default: 'RESERVED',
    },
    // Thứ tự lượt sử dụng của khách hàng (1..per_user_limit) để chống race condition bằng unique partial index (MED-04)
    usage_slot: {
      type: Number,
      default: null,
      min: [1, 'usage_slot phải >= 1'],
    },
    used_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

// ========== INDEX ==========
couponUsageSchema.index({ coupon_id: 1, user_id: 1, status: 1 });
couponUsageSchema.index({ booking_id: 1 });
couponUsageSchema.index(
  { coupon_id: 1, user_id: 1, usage_slot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['RESERVED', 'USED'] },
      usage_slot: { $type: 'number' },
    },
    name: 'uniq_active_coupon_user_slot',
  }
);

const CouponUsage = mongoose.model('CouponUsage', couponUsageSchema);

module.exports = CouponUsage;
