const mongoose = require('mongoose');
const { AUTH } = require('../../../config/business.config');

const otpVerificationSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    otp_code: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['REGISTER', 'FORGOT_PASSWORD'],
      required: true,
    },
    is_used: {
      type: Boolean,
      default: false,
    },
    attempts: {
      type: Number,
      default: 0,
      max: [5, 'Đã vượt quá số lần thử cho phép'],
    },
    expires_at: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + AUTH.OTP_EXPIRY_MS),
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

otpVerificationSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });
otpVerificationSchema.index({ email: 1, type: 1 });

const OtpVerification =
  mongoose.models.OtpVerification || mongoose.model('OtpVerification', otpVerificationSchema);

module.exports = OtpVerification;
