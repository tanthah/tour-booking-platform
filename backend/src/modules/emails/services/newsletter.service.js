const crypto = require('crypto');
const { NewsletterSubscriber } = require('../models/newsletterSubscriber.model');
const EmailSuppression = require('../../../infrastructure/mailer/models/email-suppression.model');
const mailCore = require('../../../infrastructure/mailer/mail-core.service');
const { getBrandSettings } = require('../../../infrastructure/mailer/email-brand.helper');
const {
  renderEmailLayout,
  sanitizeHref,
  escapeHtml,
} = require('../../../infrastructure/mailer/templates/email-layout.template');
const { buildSafeRegex } = require('../../../common/utils/regex.util');
const { FRONTEND_URL } = require('../../../config/app.config');

const STRICT_NEWSLETTER_EMAIL_REGEX = /^(?!.*\.\.)[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const createHttpError = (statusCode, message, code = null) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (code) err.code = code;
  return err;
};

const isValidNewsletterEmail = (rawEmail) => {
  if (typeof rawEmail !== 'string') return false;
  const cleaned = rawEmail.trim();
  if (!cleaned || cleaned.length > 254) return false;
  return STRICT_NEWSLETTER_EMAIL_REGEX.test(cleaned) && mailCore.isValidEmailAddress(cleaned);
};

const buildUnsubscribeUrl = (token, baseUrl = '') => {
  const rawBase = String(baseUrl || process.env.BACKEND_URL || FRONTEND_URL || '').trim().replace(/\/$/, '');
  const candidate = rawBase
    ? `${rawBase}/api/v1/customer/newsletter/unsubscribe?token=${encodeURIComponent(token)}`
    : '';
  return sanitizeHref(candidate);
};

/**
 * Đăng ký nhận bản tin khuyến mãi từ Website Khách hàng (Footer).
 */
async function subscribe({ email, fullName = '', source = 'footer', baseUrl = '' } = {}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!isValidNewsletterEmail(cleanEmail)) {
    throw createHttpError(400, 'Vui lòng nhập địa chỉ email hợp lệ.');
  }

  const cleanName = String(fullName || '').trim().slice(0, 120);
  const existing = await NewsletterSubscriber.findOne({ email: cleanEmail });

  if (existing && existing.status === 'ACTIVE') {
    return {
      email: existing.email,
      status: existing.status,
      alreadySubscribed: true,
      confirmationSent: false,
      subscribedAt: existing.subscribedAt,
    };
  }

  const now = new Date();
  let subscriber;

  if (existing) {
    existing.status = 'ACTIVE';
    existing.unsubscribedAt = null;
    existing.subscribedAt = now;
    if (cleanName) existing.fullName = cleanName;
    if (!existing.unsubscribeToken) {
      existing.unsubscribeToken = crypto.randomBytes(24).toString('hex');
    }
    subscriber = await existing.save();
  } else {
    subscriber = await NewsletterSubscriber.create({
      email: cleanEmail,
      fullName: cleanName,
      status: 'ACTIVE',
      source: String(source || 'footer').trim().slice(0, 50) || 'footer',
      unsubscribeToken: crypto.randomBytes(24).toString('hex'),
      subscribedAt: now,
    });
  }

  // Gỡ trạng thái chặn tự hủy trước đó nếu khách chủ động đăng ký lại
  await EmailSuppression.deleteMany({ email: cleanEmail, reason: 'unsubscribed' }).catch(() => {});

  // Gửi email chào mừng / xác nhận qua MailCore (không chặn lưu DB nếu môi trường chưa cấu hình mail)
  let confirmationSent = false;
  try {
    const brand = await getBrandSettings();
    const unsubscribeUrl = buildUnsubscribeUrl(subscriber.unsubscribeToken, baseUrl);
    const exploreUrl = sanitizeHref(FRONTEND_URL ? `${String(FRONTEND_URL).replace(/\/$/, '')}/uu-dai` : '');

    const blocks = [
      {
        type: 'greeting',
        name: cleanName || 'bạn',
        intro: 'Cảm ơn bạn đã đăng ký nhận bản tin du lịch và ưu đãi độc quyền từ TourGo.',
      },
      {
        type: 'paragraph',
        text: 'Từ nay bạn sẽ nhận được thông tin sớm nhất về các tour nổi bật theo mùa, mã giảm giá và cẩm nang kinh nghiệm du lịch hữu ích.',
      },
    ];

    if (exploreUrl) {
      blocks.push({
        type: 'cta',
        label: 'Khám phá ưu đãi TourGo',
        url: exploreUrl,
      });
    }

    if (unsubscribeUrl) {
      blocks.push({
        type: 'richText',
        html: `<p style="margin:12px 0 0;font-size:12px;color:#64748b;">Nếu không muốn tiếp tục nhận bản tin, bạn có thể <a href="${escapeHtml(unsubscribeUrl)}" style="color:#ea580c;text-decoration:underline;">hủy đăng ký tại đây</a>.</p>`,
        text: `Hủy đăng ký nhận bản tin: ${unsubscribeUrl}`,
      });
    }

    const layout = renderEmailLayout({
      title: 'Đăng ký nhận bản tin thành công',
      badge: 'Bản tin TourGo',
      themeColor: '#ea580c',
      blocks,
      preheader: 'Chào mừng bạn đến với bản tin ưu đãi TourGo!',
      footerContact: brand,
    });

    await mailCore.sendMail({
      to: cleanEmail,
      subject: 'Chào mừng bạn đăng ký nhận bản tin từ TourGo',
      html: layout.html,
      text: layout.text,
      mode: 'auto',
      priority: 'transactional',
      eventType: 'NEWSLETTER_SUBSCRIBE_CONFIRM',
      eventKey: `newsletter-welcome:${cleanEmail}:${now.getTime()}`,
      recipientName: cleanName,
    });

    confirmationSent = true;
    subscriber.lastConfirmationSentAt = new Date();
    await subscriber.save().catch(() => {});
  } catch (mailErr) {
    console.warn('[Newsletter] Không thể gửi email xác nhận:', mailErr.message);
  }

  return {
    email: subscriber.email,
    status: subscriber.status,
    alreadySubscribed: false,
    confirmationSent,
    subscribedAt: subscriber.subscribedAt,
  };
}

/**
 * Hủy đăng ký nhận bản tin thông qua unsubscribeToken an toàn.
 */
async function unsubscribeByToken(token) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) {
    throw createHttpError(400, 'Thiếu mã xác thực hủy đăng ký.');
  }

  const subscriber = await NewsletterSubscriber.findOne({ unsubscribeToken: cleanToken });
  if (!subscriber) {
    throw createHttpError(404, 'Liên kết hủy đăng ký không hợp lệ hoặc đã hết hạn.');
  }

  if (subscriber.status !== 'UNSUBSCRIBED') {
    subscriber.status = 'UNSUBSCRIBED';
    subscriber.unsubscribedAt = new Date();
    await subscriber.save();
  }

  await EmailSuppression.findOneAndUpdate(
    { email: subscriber.email },
    {
      $setOnInsert: { email: subscriber.email },
      $set: {
        reason: 'unsubscribed',
        note: 'Khách hàng chủ động hủy đăng ký nhận bản tin',
      },
    },
    { upsert: true, new: true }
  );

  return {
    email: subscriber.email,
    status: subscriber.status,
    unsubscribedAt: subscriber.unsubscribedAt,
  };
}

/**
 * Danh sách người đăng ký nhận tin phục vụ Admin `/admin/emails`.
 */
async function listSubscribers({ page = 1, limit = 20, status = '', search = '' } = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (status && ['ACTIVE', 'UNSUBSCRIBED'].includes(String(status).trim().toUpperCase())) {
    filter.status = String(status).trim().toUpperCase();
  }

  const safeRegex = buildSafeRegex(search, 'i');
  if (safeRegex) {
    filter.$or = [{ email: safeRegex }, { fullName: safeRegex }];
  }

  const [items, total, statusAgg] = await Promise.all([
    NewsletterSubscriber.find(filter)
      .select('email fullName status source subscribedAt unsubscribedAt lastConfirmationSentAt')
      .sort({ subscribedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    NewsletterSubscriber.countDocuments(filter),
    NewsletterSubscriber.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  let activeCount = 0;
  let unsubscribedCount = 0;
  for (const row of statusAgg) {
    if (row._id === 'ACTIVE') activeCount = row.count;
    if (row._id === 'UNSUBSCRIBED') unsubscribedCount = row.count;
  }

  return {
    items,
    summary: {
      total: activeCount + unsubscribedCount,
      active: activeCount,
      unsubscribed: unsubscribedCount,
    },
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

module.exports = {
  isValidNewsletterEmail,
  subscribe,
  unsubscribeByToken,
  listSubscribers,
};
