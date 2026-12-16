const mongoose = require('mongoose');

/**
 * NewsletterSubscriber — Lưu danh sách email đăng ký nhận tin khuyến mãi từ Footer Khách hàng.
 * Cho phép đồng bộ vào trình soạn Email Admin (sourceType: 'newsletter_subscribers') và hủy đăng ký bằng token.
 */
const newsletterSubscriberSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    fullName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'UNSUBSCRIBED'],
      default: 'ACTIVE',
      index: true,
    },
    source: {
      type: String,
      default: 'footer',
      trim: true,
      maxlength: 50,
    },
    unsubscribeToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    subscribedAt: {
      type: Date,
      default: Date.now,
    },
    unsubscribedAt: {
      type: Date,
      default: null,
    },
    lastConfirmationSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

newsletterSubscriberSchema.index({ status: 1, subscribedAt: -1 });

const NewsletterSubscriber =
  mongoose.models.NewsletterSubscriber ||
  mongoose.model('NewsletterSubscriber', newsletterSubscriberSchema);

module.exports = {
  NewsletterSubscriber,
};
