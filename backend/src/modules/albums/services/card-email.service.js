const crypto = require('crypto');
const { sendMail } = require('../../../infrastructure/mailer/mail-core.service');
const { FRONTEND_URL } = require('../../../config/app.config');
const { getMailPolicyConfig } = require('../../../config/mail.config');
const { getBrandSettings, DEFAULT_CONTACT } = require('../../../infrastructure/mailer/email-brand.helper');
const { escapeHtml, renderEmailLayout } = require('../../../infrastructure/mailer/templates/email-layout.template');
const CardEmailLog = require('../models/cardEmailLog.model');
const SouvenirCard = require('../models/souvenirCard.model');
const { createHttpError } = require('./albums.helper');

const DEFAULT_HOTLINE = DEFAULT_CONTACT.phone;
const DEFAULT_SUPPORT_EMAIL = DEFAULT_CONTACT.email;

/**
 * Lấy FRONTEND_URL hợp lệ từ biến môi trường (HIGH-05: không hardcode localhost:5173)
 */
function resolveWebBaseUrl(overrideUrl) {
  const raw = (overrideUrl || process.env.FRONTEND_URL || FRONTEND_URL || '').trim();
  if (!raw) {
    throw createHttpError(500, 'Chưa cấu hình FRONTEND_URL để tạo đường dẫn thiệp điện tử');
  }
  return raw.replace(/\/+$/, '');
}

/**
 * Tạo giao diện HTML & Text cho email thông báo thiệp kỷ niệm (Nhóm 1: layout khối cardList + tông xanh-tím)
 */
function buildSouvenirEmailContent({
  recipientName,
  tourName,
  cards = [],
  webBaseUrl,
  footerContact,
  hotline = DEFAULT_HOTLINE,
  supportEmail = DEFAULT_SUPPORT_EMAIL,
}) {
  const baseUrl = resolveWebBaseUrl(webBaseUrl);
  const contact = footerContact || {
    ...DEFAULT_CONTACT,
    phone: hotline || DEFAULT_HOTLINE,
    email: supportEmail || DEFAULT_SUPPORT_EMAIL,
  };

  const { useLegacyCardTemplate } = getMailPolicyConfig();
  if (useLegacyCardTemplate) {
    const safeRecipientName = escapeHtml(recipientName || 'bạn');
    const safeTourName = escapeHtml(tourName || 'chuyến đi');
    const cardsHtml = cards
      .map(
        (c) =>
          `<p>Thiệp cho <strong>${escapeHtml(c.recipient_name || 'bạn')}</strong>: <a href="${escapeHtml(`${baseUrl}/account/souvenirs/${encodeURIComponent(c.public_code || '')}`)}">Mở xem thiệp</a></p>`
      )
      .join('');
    return {
      html: `<div><h2>Xin chào ${safeRecipientName},</h2><p>Thiệp kỷ niệm chuyến đi ${safeTourName}</p>${cardsHtml}${contact.phone ? `<p>Hotline: ${escapeHtml(contact.phone)}</p>` : ''}</div>`,
      text: `Xin chào ${recipientName || 'bạn'}, thiệp kỷ niệm chuyến đi ${tourName || 'chuyến đi'} đã sẵn sàng.`,
    };
  }

  const cardItems = cards.map((c) => ({
    recipientName: c.recipient_name || 'bạn',
    tourName: tourName || 'chuyến đi',
    url: `${baseUrl}/account/souvenirs/${encodeURIComponent(c.public_code || '')}`,
    ctaLabel: 'Mở xem thiệp kỷ niệm',
  }));

  const contactNoteParts = [
    contact.phone ? `hotline ${contact.phone}` : '',
    contact.email ? `email ${contact.email}` : '',
  ].filter(Boolean);
  const contactSentence =
    contactNoteParts.length > 0
      ? ` Mọi thắc mắc vui lòng liên hệ ${contactNoteParts.join(' hoặc ')}.`
      : '';

  return renderEmailLayout({
    title: 'Kỷ Niệm Chuyến Đi Cùng TourGo',
    subtitle: 'Cảm ơn bạn đã lựa chọn và đồng hành cùng TourGo!',
    preheader: `Bộ thiệp điện tử kỷ niệm chuyến đi ${tourName || ''} của bạn đã sẵn sàng.`,
    greetingName: recipientName || 'bạn',
    themeColor: '#2563eb',
    themeGradient: 'linear-gradient(135deg,#2563eb 0%,#7c3aed 100%)',
    footerContact: contact,
    blocks: [
      {
        type: 'paragraph',
        text: `Chuyến đi ${tourName || 'vừa qua'} đã khép lại với biết bao khoảnh khắc đáng nhớ. Đội ngũ TourGo xin gửi tặng bạn bộ thiệp điện tử cùng bộ ảnh kỷ niệm riêng dành tặng bạn!`,
      },
      {
        type: 'cardList',
        heading: 'Danh sách thiệp của bạn:',
        items: cardItems,
      },
    ],
    note: `Lưu ý bảo mật: Bạn cần đăng nhập đúng tài khoản TourGo đã đặt tour để xem thiệp và tải ảnh kỷ niệm riêng.${contactSentence}`,
  });
}

function buildSouvenirEmailHtml(params) {
  return buildSouvenirEmailContent(params).html;
}

function buildCardEmailIdempotencyKey({ email, cardIds = [], isResend = false, retryCount = 0 }) {
  const normalizedIds = cardIds.map((id) => String(id)).sort().join('_');
  const scope = isResend ? `resend_${retryCount}` : 'initial';
  return crypto
    .createHash('sha256')
    .update(`${scope}_${String(email).trim().toLowerCase()}_${normalizedIds}`)
    .digest('hex');
}

class CardEmailService {
  /**
   * Gửi email thông báo cho một hoặc nhiều thiệp theo nhóm địa chỉ email (BR09, BR19)
   * H3: Khóa idempotency ổn định cho lần phát hành đầu; nhánh gửi lại dùng khóa theo retryCount.
   */
  async sendCardsNotification(cardIds = [], triggeredBy = null, options = {}) {
    if (!cardIds || cardIds.length === 0) return { sent: 0, failed: 0, skipped: 0 };
    const { isResend = false } = options;

    const cards = await SouvenirCard.find({
      _id: { $in: cardIds },
      status: 'PUBLISHED',
      deleted_at: null,
    }).lean();

    if (cards.length === 0) {
      return { sent: 0, failed: 0, skipped: cardIds.length };
    }

    const footerContact = await getBrandSettings();
    const emailGroups = new Map();

    for (const card of cards) {
      const email = (card.recipient_email || '').trim().toLowerCase();
      if (!email) {
        await SouvenirCard.findByIdAndUpdate(card._id, { email_status: 'NO_EMAIL' });
        continue;
      }

      if (!emailGroups.has(email)) {
        emailGroups.set(email, {
          email,
          recipientName: card.customer_snapshot?.full_name || card.recipient_name,
          tourName: card.tour_info_snapshot?.tour_name || 'chuyến đi',
          cards: [],
        });
      }
      emailGroups.get(email).cards.push(card);
    }

    let sentCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    for (const [email, group] of emailGroups.entries()) {
      const currentCardIds = group.cards.map((c) => c._id);
      const retryCount = isResend
        ? (await CardEmailLog.countDocuments({ card_id: currentCardIds[0] })) + 1
        : 0;

      const idempotencyKey = buildCardEmailIdempotencyKey({
        email,
        cardIds: currentCardIds,
        isResend,
        retryCount,
      });

      const subject = `🎉 [TourGo] Thiệp điện tử kỷ niệm chuyến đi ${group.tourName}`.replace(/[\r\n]+/g, ' ');
      let emailLog = null;

      if (!isResend) {
        const existingLog = await CardEmailLog.findOne({ idempotency_key: idempotencyKey });
        if (existingLog) {
          const isRecentPending =
            existingLog.delivery_status === 'PENDING' &&
            existingLog.updated_at &&
            Date.now() - existingLog.updated_at.getTime() < 5 * 60 * 1000;
          if (existingLog.delivery_status === 'SENT' || isRecentPending) {
            skippedCount += group.cards.length;
            continue;
          }
          // Cho phép thử lại nếu bản ghi trước đó FAILED hoặc PENDING bị treo > 5 phút
          existingLog.delivery_status = 'PENDING';
          existingLog.last_error = null;
          existingLog.retry_count = (existingLog.retry_count || 0) + 1;
          existingLog.triggered_by = triggeredBy?._id || triggeredBy || existingLog.triggered_by;
          await existingLog.save();
          emailLog = existingLog;
        }
      }

      if (!emailLog) {
        try {
          emailLog = await CardEmailLog.create({
            card_id: currentCardIds[0],
            recipient_email: email,
            recipient_name: group.recipientName,
            subject,
            delivery_status: 'PENDING',
            idempotency_key: idempotencyKey,
            retry_count: retryCount,
            triggered_by: triggeredBy?._id || triggeredBy,
          });
        } catch (createErr) {
          if (createErr?.code === 11000) {
            skippedCount += group.cards.length;
            continue;
          }
          throw createErr;
        }
      }

      await SouvenirCard.updateMany(
        { _id: { $in: currentCardIds } },
        { email_status: 'SENDING' }
      );

      try {
        const { html, text } = buildSouvenirEmailContent({
          recipientName: group.recipientName,
          tourName: group.tourName,
          cards: group.cards,
          webBaseUrl: resolveWebBaseUrl(),
          footerContact,
        });

        const sendResult = await sendMail({
          to: email,
          subject,
          html,
          text,
          mode: 'auto',
          priority: 'transactional',
          eventType: 'CARD_PUBLISHED',
          eventKey: idempotencyKey,
          recipientName: group.recipientName || '',
          idempotencyKey,
        });

        emailLog.delivery_status = 'SENT';
        emailLog.sent_at = new Date();
        emailLog.provider_message_id = sendResult?.messageId || null;
        emailLog.last_error = null;
        await emailLog.save();

        await SouvenirCard.updateMany(
          { _id: { $in: currentCardIds } },
          { email_status: 'SENT', email_sent_at: new Date() }
        );

        sentCount += group.cards.length;
      } catch (err) {
        emailLog.delivery_status = 'FAILED';
        emailLog.last_error = err.message;
        await emailLog.save();

        await SouvenirCard.updateMany(
          { _id: { $in: currentCardIds } },
          { email_status: 'FAILED' }
        );

        failedCount += group.cards.length;
      }
    }

    return {
      sent: sentCount,
      failed: failedCount,
      skipped: skippedCount,
      total_cards: cards.length,
    };
  }

  /**
   * Gửi lại email khi thất bại (BR10, BR11)
   */
  async resendEmail(cardId, user) {
    const card = await SouvenirCard.findOne({ _id: cardId, deleted_at: null });
    if (!card) {
      throw createHttpError(404, 'Không tìm thấy thiệp điện tử');
    }

    if (card.status !== 'PUBLISHED') {
      throw createHttpError(400, 'Chỉ có thể gửi email cho thiệp đã phát hành (PUBLISHED)');
    }

    if (!card.recipient_email) {
      throw createHttpError(400, 'Thiệp không có địa chỉ email người nhận');
    }

    return await this.sendCardsNotification([card._id], user, { isResend: true });
  }

  /**
   * Lấy lịch sử gửi email của thiệp
   */
  async getCardEmailLogs(cardId) {
    return await CardEmailLog.find({ card_id: cardId })
      .sort({ created_at: -1 })
      .lean();
  }
}

const cardEmailService = new CardEmailService();
cardEmailService.buildSouvenirEmailHtml = buildSouvenirEmailHtml;
cardEmailService.buildCardEmailIdempotencyKey = buildCardEmailIdempotencyKey;
cardEmailService.resolveWebBaseUrl = resolveWebBaseUrl;

module.exports = cardEmailService;
