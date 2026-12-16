const mongoose = require('mongoose');

const EMAIL_CAMPAIGN_STATUSES = [
  'QUEUED',
  'PROCESSING',
  'PAUSED_QUOTA',
  'COMPLETED',
  'PARTIAL_FAILED',
  'FAILED',
  'CANCELLED',
];

const EMAIL_SOURCE_TYPES = ['manual', 'departure_filter', 'newsletter_subscribers'];

const emailCampaignSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    category: {
      type: String,
      enum: ['operational'],
      default: 'operational',
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 280,
    },
    bodySource: {
      type: String,
      required: true,
      maxlength: 20000,
    },
    bodyHtml: {
      type: String,
      default: '',
    },
    bodyText: {
      type: String,
      default: '',
    },
    themeColor: {
      type: String,
      default: '#ea580c',
      trim: true,
    },
    ctaLabel: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    ctaUrl: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    replyTo: {
      type: String,
      default: '',
      trim: true,
      maxlength: 160,
    },
    sourceType: {
      type: String,
      enum: EMAIL_SOURCE_TYPES,
      required: true,
    },
    filterCriteria: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    excludedRefs: {
      type: [String],
      default: [],
    },
    idempotencyKey: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    stats: {
      total: { type: Number, default: 0, min: 0 },
      sent: { type: Number, default: 0, min: 0 },
      failed: { type: Number, default: 0, min: 0 },
      pending: { type: Number, default: 0, min: 0 },
      skipped: { type: Number, default: 0, min: 0 },
    },
    status: {
      type: String,
      enum: EMAIL_CAMPAIGN_STATUSES,
      default: 'QUEUED',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

emailCampaignSchema.index({ createdAt: -1 });
emailCampaignSchema.index(
  { createdBy: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string', $gt: '' } },
  }
);

const EmailCampaign =
  mongoose.models.EmailCampaign || mongoose.model('EmailCampaign', emailCampaignSchema);

module.exports = {
  EmailCampaign,
  EMAIL_CAMPAIGN_STATUSES,
  EMAIL_SOURCE_TYPES,
};
