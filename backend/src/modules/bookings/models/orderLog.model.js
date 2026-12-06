const mongoose = require('mongoose');

/**
 * OrderLog Schema — Nhật ký xử lý đơn hàng
 */
const orderLogSchema = new mongoose.Schema(
  {
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    performed_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    action: {
      type: String,
      enum: [
        'CREATED',
        'STATUS_CHANGED',
        'PAYMENT_QR_CREATED',
        'DEPOSIT_PAID',
        'REMAINING_PAID',
        'FULL_PAID',
        'PAYMENT_FAILED',
        'PAYMENT_EXPIRED',
        'CANCEL_REQUESTED',
        'CANCEL_APPROVED',
        'CANCEL_REJECTED',
        'COMPANY_CANCELLED',
        'REFUND_CREATED',
        'REFUND_PROCESSING',
        'REFUND_COMPLETED',
        'REFUND_FAILED',
        'OVERDUE_FLAGGED',
        'STAFF_NOTE',
      ],
      required: true,
    },
    description: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

orderLogSchema.index({ order_id: 1, created_at: -1 });

const OrderLog = mongoose.models.OrderLog || mongoose.model('OrderLog', orderLogSchema);

module.exports = OrderLog;
