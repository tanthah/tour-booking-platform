const mongoose = require('mongoose');

/**
 * EmailSuppression — Danh sách địa chỉ email bị chặn gửi bulk (chặn thủ công / bounced / complained / unsubscribed).
 * Email transactional (OTP, xác nhận đơn, hoàn tiền) KHÔNG bị chặn bởi bảng này.
 */
const emailSuppressionSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    reason: {
      type: String,
      enum: ['manual', 'bounced', 'complained', 'unsubscribed'],
      default: 'manual',
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  }
);

const EmailSuppression =
  mongoose.models.EmailSuppression ||
  mongoose.model('EmailSuppression', emailSuppressionSchema);

module.exports = EmailSuppression;
