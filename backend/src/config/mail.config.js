// Đảm bảo biến môi trường đã được nạp trước khi đọc cấu hình Mail
require('./app.config');

const MAIL_HOST = process.env.MAIL_HOST;
const MAIL_PORT = process.env.MAIL_PORT;
const MAIL_USER = process.env.MAIL_USER;
const MAIL_PASS = process.env.MAIL_PASS;
const MAIL_FROM = process.env.MAIL_FROM;

const parsePositiveInt = (val, fallback) => {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : fallback;
};

/**
 * Đọc cấu hình gửi email qua Resend API từ biến môi trường (cấu hình thuần).
 */
const getMailConfig = () => ({
  host: process.env.MAIL_HOST || MAIL_HOST || '',
  port: process.env.MAIL_PORT || MAIL_PORT || '',
  user: process.env.MAIL_USER || MAIL_USER || '',
  apiKey: (process.env.MAIL_PASS || process.env.RESEND_API_KEY || MAIL_PASS || '').trim(),
  fromAddress: process.env.MAIL_FROM || MAIL_FROM || '',
});

/**
 * Đọc hạn mức gửi email, TTL sổ cái và cờ rollback template từ `.env`.
 * Mặc định an toàn cho gói Resend Free (100 email/ngày).
 */
const getMailPolicyConfig = () => {
  const dailyLimit = parsePositiveInt(process.env.MAIL_DAILY_LIMIT, 100);
  const rawBulkCap = parsePositiveInt(process.env.MAIL_BULK_DAILY_CAP, 50);
  const reservedForTransactional = parsePositiveInt(
    process.env.MAIL_RESERVED_FOR_TRANSACTIONAL,
    30
  );
  // Đảm bảo trần bulk không vượt quá phần còn lại sau khi trừ phần dự phòng transactional
  const maxSafeBulkCap = Math.max(0, dailyLimit - reservedForTransactional);
  const bulkDailyCap = Math.min(rawBulkCap, maxSafeBulkCap);

  return {
    dailyLimit,
    bulkDailyCap,
    reservedForTransactional,
    maxRecipientsPerCampaign: parsePositiveInt(process.env.MAIL_MAX_RECIPIENTS_PER_CAMPAIGN, 200),
    bulkRequiresPermissionAbove: parsePositiveInt(
      process.env.MAIL_BULK_REQUIRES_PERMISSION_ABOVE,
      50
    ),
    logTtlDays: Math.max(1, parsePositiveInt(process.env.EMAIL_LOG_TTL_DAYS, 180)),
    staffInviteExpiryHours: Math.max(
      1,
      Math.min(168, parsePositiveInt(process.env.STAFF_INVITE_EXPIRY_HOURS, 48))
    ),
    useLegacyCardTemplate: process.env.MAIL_USE_LEGACY_CARD_TEMPLATE === 'true',
    useLegacyDepartureTemplate: process.env.MAIL_USE_LEGACY_DEPARTURE_TEMPLATE === 'true',
    useLegacyAuthTemplate: process.env.MAIL_USE_LEGACY_AUTH_TEMPLATE === 'true',
  };
};

// Lazy delegate tạm giữ tương thích ngược cho caller cũ đang import từ config/mail.config
const getResendClient = (...args) =>
  require('../infrastructure/mailer/resend.client').getResendClient(...args);

const sendMail = (...args) =>
  require('../infrastructure/mailer/mail-core.service').sendMail(...args);

module.exports = {
  MAIL_HOST,
  MAIL_PORT,
  MAIL_USER,
  MAIL_PASS,
  MAIL_FROM,
  getMailConfig,
  getMailPolicyConfig,
  getResendClient,
  sendMail,
};
