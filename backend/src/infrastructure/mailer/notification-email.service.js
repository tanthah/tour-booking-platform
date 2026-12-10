const { sendMail } = require('./mail-core.service');
const { getBrandSettings } = require('./email-brand.helper');
const NotificationEmailLog = require('./notification-email-log.model');
const { customerNotificationTemplates } = require('./templates');
const User = require('../../modules/auth/models/user.model');

const getEventReference = (eventType, userId, data) => {
  const reference =
    data.eventId ||
    data.transactionId ||
    data.refundId ||
    data.orderId ||
    data.departureId ||
    data.cardId ||
    userId;
  const variation =
    eventType === 'DEPARTURE_CHANGED'
      ? `${data.oldDate || ''}:${data.newDate || ''}`
      : '';
  return `${eventType}:${userId}:${reference}:${variation}`;
};

const claimEmailLog = async (values) => {
  const existing = await NotificationEmailLog.findOne({ event_key: values.event_key });
  if (existing?.status === 'SENT') return null;
  if (
    existing?.status === 'SENDING' &&
    Date.now() - existing.updated_at.getTime() < 5 * 60 * 1000
  ) {
    return null;
  }

  if (existing) {
    return NotificationEmailLog.findOneAndUpdate(
      { _id: existing._id, status: existing.status, updated_at: existing.updated_at },
      { $set: { ...values, status: 'SENDING', last_error: null } },
      { new: true }
    );
  }

  try {
    return await NotificationEmailLog.create({ ...values, status: 'SENDING' });
  } catch (error) {
    if (error.code === 11000) return null;
    throw error;
  }
};

const sendCustomerEventEmail = async (eventType, userId, data = {}) => {
  const build = customerNotificationTemplates[eventType];
  if (!build || !userId) return null;

  const user = await User.findById(userId).select('email full_name').lean();
  if (!user) return null;
  const recipientEmail = data.recipientEmail || user.email;
  if (!recipientEmail) return null;
  const recipient = { ...user, full_name: data.recipientName || user.full_name };

  const footerContact = await getBrandSettings();
  const built = build(data, recipient, footerContact);
  const { subject, html, text } = built;
  const eventKey = getEventReference(eventType, userId.toString(), data);
  const log = await claimEmailLog({
    event_key: eventKey,
    event_type: eventType,
    recipient_id: user._id,
    recipient_email: recipientEmail,
    subject,
  });
  if (!log) return null;

  try {
    const info = await sendMail({
      to: recipientEmail,
      subject,
      html,
      text,
      mode: 'auto',
      priority: 'transactional',
      eventType,
      eventKey,
      recipientName: recipient.full_name || '',
      recipientRef: user._id,
      idempotencyKey: eventKey,
    });
    log.status = 'SENT';
    log.provider_message_id = info?.messageId || null;
    log.sent_at = new Date();
    log.last_error = null;
    await log.save();
    return info;
  } catch (error) {
    log.status = 'FAILED';
    log.last_error = error.message?.slice(0, 1000) || 'Gửi email thất bại';
    await log.save();
    throw error;
  }
};

module.exports = { sendCustomerEventEmail };
