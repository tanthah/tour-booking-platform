// Đảm bảo biến môi trường đã được nạp trước khi đọc cấu hình Mail
require('./app.config');

const MAIL_HOST = process.env.MAIL_HOST;
const MAIL_PORT = process.env.MAIL_PORT;
const MAIL_USER = process.env.MAIL_USER;
const MAIL_PASS = process.env.MAIL_PASS;
const MAIL_FROM = process.env.MAIL_FROM;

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

// Lazy delegate tạm giữ tương thích ngược cho caller cũ đang import từ config/mail.config
const getResendClient = (...args) =>
  require('../infrastructure/mailer/resend.client').getResendClient(...args);

const sendMail = (...args) =>
  require('../infrastructure/mailer/resend.client').sendMail(...args);

module.exports = {
  MAIL_HOST,
  MAIL_PORT,
  MAIL_USER,
  MAIL_PASS,
  MAIL_FROM,
  getMailConfig,
  getResendClient,
  sendMail,
};
