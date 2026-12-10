const mongoose = require('mongoose');

/**
 * PasswordSetupToken — Token đặt mật khẩu dùng 1 lần cho nhân viên mới (X4-A).
 * Chỉ lưu bản băm SHA-256 (`token_hash`), tuyệt đối không lưu raw token hay mật khẩu.
 */
const passwordSetupTokenSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    token_hash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['STAFF_INVITE'],
      default: 'STAFF_INVITE',
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    expires_at: {
      type: Date,
      required: true,
    },
    used_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: false },
  }
);

// Tự động dọn token hết hạn (TTL index)
passwordSetupTokenSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

const PasswordSetupToken =
  mongoose.models.PasswordSetupToken ||
  mongoose.model('PasswordSetupToken', passwordSetupTokenSchema);

module.exports = PasswordSetupToken;
