const mongoose = require('mongoose');

/**
 * Schema lưu bản ghi thông báo cho từng người nhận.
 * Cả Customer lẫn Staff/Admin đều dùng chung collection `notifications`,
 * phân biệt qua trường `recipientType: 'customer' | 'admin'`.
 */
const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipientType: {
      type: String,
      enum: ['customer', 'admin'],
      required: true,
      default: 'customer',
    },
    eventType: {
      type: String,
      required: true,
      enum: [
        // === CUSTOMER EVENTS ===
        'ORDER_CREATED',
        'PAYMENT_SUCCESS',
        'PAYMENT_REMINDER',
        'CANCEL_REQUESTED',
        'CANCEL_APPROVED',
        'CANCEL_REJECTED',
        'REFUND_SUCCESS',
        'DEPARTURE_CHANGED',
        'DEPARTURE_CANCELLED',
        'DEPARTURE_REMINDER',
        'ORDER_AUTO_CANCELLED',
        'MEETING_POINT_CHANGED',
        'CARD_PUBLISHED',
        'PHOTO_ADDED',
        'NEWS_PUBLISHED',
        'JOURNEY_UPDATED',

        // === ADMIN / STAFF EVENTS ===
        'ADMIN_NEW_ORDER',
        'ADMIN_ORDER_OVERDUE',
        'ADMIN_CANCEL_REQUEST',
        'ADMIN_CANCEL_PENDING_APPROVAL',
        'ADMIN_REFUND_FAILED',
        'ADMIN_DEPARTURE_ALERT',
        'ADMIN_NEW_EMPLOYEE',
        'ADMIN_NEW_CONTACT',
        'ADMIN_PERMISSION_CHANGED',
        'ADMIN_ARTICLE_REVIEW',
        'ADMIN_ARTICLE_RESULT',
        'ADMIN_CARD_REVIEW',
        'ADMIN_CARD_RESULT',
        'ADMIN_EMAIL_CAMPAIGN_RESULT',
      ],
    },
    title: {
      type: String,
      required: true,
      maxlength: 200,
    },
    body: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    link: {
      type: String,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  }
);

notificationSchema.index({ recipientId: 1, recipientType: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, createdAt: -1 });

const Notification = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);

module.exports = Notification;
