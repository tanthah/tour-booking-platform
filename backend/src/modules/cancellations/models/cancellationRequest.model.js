const mongoose = require('mongoose');

/**
 * CancellationRequest Schema — Yêu cầu hủy tour theo quy trình 2 bước (Phase 24 - Q3, HIGH-03)
 * Trạng thái: PENDING_REVIEW → REVIEWED → APPROVED | REJECTED
 * - Bước 1: Nhân viên có quyền `booking.cancel_review` tiếp nhận & kiểm tra (PENDING_REVIEW → REVIEWED)
 * - Bước 2: Admin/Trưởng phòng có quyền `refund.approve` phê duyệt hoặc từ chối (REVIEWED/PENDING_REVIEW → APPROVED | REJECTED)
 * - Bước 3: Khi APPROVED, giải phóng chỗ, hoàn lượt coupon, tạo Refund để xử lý hoàn tiền (`refund.process`)
 */
const cancellationRequestSchema = new mongoose.Schema(
  {
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order ID là bắt buộc'],
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID là bắt buộc'],
    },
    reason: {
      type: String,
      trim: true,
      default: 'Khách hàng yêu cầu hủy tour',
      maxlength: [1000, 'Lý do hủy không quá 1000 ký tự'],
    },
    status: {
      type: String,
      enum: ['PENDING_REVIEW', 'REVIEWED', 'APPROVED', 'REJECTED'],
      default: 'PENDING_REVIEW',
    },

    // Snapshot chính sách hủy tại thời điểm khách gửi yêu cầu (tính từ booking.policy.js)
    departure_date: {
      type: Date,
      default: null,
    },
    days_before_departure: {
      type: Number,
      default: 0,
    },
    order_total_amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paid_amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    cancel_fee_percent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    cancel_fee_amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    estimated_refund_amount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Bước 1: Nhân viên tiếp nhận & kiểm tra (booking.cancel_review)
    reviewed_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewed_at: {
      type: Date,
      default: null,
    },
    review_note: {
      type: String,
      default: '',
      maxlength: [1000, 'Ghi chú kiểm tra không quá 1000 ký tự'],
    },
    recommended_fee_percent: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    recommended_refund_amount: {
      type: Number,
      default: null,
      min: 0,
    },

    // Bước 2: Admin/Trưởng phòng phê duyệt hoặc từ chối (refund.approve)
    approved_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approved_at: {
      type: Date,
      default: null,
    },
    approval_note: {
      type: String,
      default: '',
      maxlength: [1000, 'Ghi chú phê duyệt không quá 1000 ký tự'],
    },
    approved_fee_percent: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    approved_refund_amount: {
      type: Number,
      default: null,
      min: 0,
    },
    rejected_reason: {
      type: String,
      default: '',
      maxlength: [1000, 'Lý do từ chối không quá 1000 ký tự'],
    },

    // Liên kết bản ghi Refund sau khi được duyệt hủy
    refund_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Refund',
      default: null,
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

cancellationRequestSchema.index({ order_id: 1, created_at: -1 });
cancellationRequestSchema.index({ user_id: 1, created_at: -1 });
cancellationRequestSchema.index({ status: 1, created_at: -1 });

const CancellationRequest =
  mongoose.models.CancellationRequest ||
  mongoose.model('CancellationRequest', cancellationRequestSchema);

module.exports = CancellationRequest;
