const mongoose = require('mongoose');
const { getMailPolicyConfig } = require('../../../config/mail.config');

/**
 * EmailDeliveryLog — Sổ cái thống nhất cho toàn bộ email hệ thống (auto | manual_bulk | test)
 * đồng thời đóng vai trò hàng đợi MongoDB (PENDING -> SENDING -> SENT / FAILED / SKIPPED).
 * TUYỆT ĐỐI KHÔNG lưu nội dung HTML/text hay mã OTP trong collection này.
 */
const emailDeliveryLogSchema = new mongoose.Schema(
  {
    mode: {
      type: String,
      enum: ['auto', 'manual_bulk', 'test'],
      required: true,
      default: 'auto',
      index: true,
    },
    priority: {
      type: String,
      enum: ['transactional', 'bulk'],
      required: true,
      default: 'transactional',
      index: true,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailCampaign',
      default: null,
      index: true,
    },
    eventType: {
      type: String,
      default: null,
      trim: true,
    },
    eventKey: {
      type: String,
      default: null,
      trim: true,
    },
    recipientEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    recipientName: {
      type: String,
      default: '',
      trim: true,
    },
    recipientRef: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    subject: {
      type: String,
      required: true,
      maxlength: 300,
    },
    status: {
      type: String,
      enum: ['PENDING', 'SENDING', 'SENT', 'FAILED', 'SKIPPED'],
      default: 'PENDING',
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastAttemptAt: {
      type: Date,
      default: null,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
    lockToken: {
      type: String,
      default: null,
    },
    providerMessageId: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
      maxlength: 1000,
    },
    errorType: {
      type: String,
      enum: ['transient', 'permanent', null],
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    expireAt: {
      type: Date,
      default: () => {
        const { logTtlDays } = getMailPolicyConfig();
        return new Date(Date.now() + logTtlDays * 24 * 60 * 60 * 1000);
      },
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

// Chống gửi trùng 1 email trong cùng 1 chiến dịch
emailDeliveryLogSchema.index(
  { campaignId: 1, recipientEmail: 1 },
  { unique: true, partialFilterExpression: { campaignId: { $ne: null } } }
);
// Worker claim & phục hồi lô treo
emailDeliveryLogSchema.index({ status: 1, lockedUntil: 1 });
// Truy vấn quota ngày & sổ cái lịch sử
emailDeliveryLogSchema.index({ status: 1, sentAt: -1, priority: 1 });
emailDeliveryLogSchema.index({ createdAt: -1 });
// Tự động dọn log theo TTL (mặc định 180 ngày)
emailDeliveryLogSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

const EmailDeliveryLog =
  mongoose.models.EmailDeliveryLog ||
  mongoose.model('EmailDeliveryLog', emailDeliveryLogSchema);

module.exports = EmailDeliveryLog;
