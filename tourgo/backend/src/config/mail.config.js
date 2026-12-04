const { Resend } = require('resend');
// Đảm bảo biến môi trường đã được nạp trước khi đọc cấu hình Mail
require('./app.config');

const MAIL_HOST = process.env.MAIL_HOST;
const MAIL_PORT = process.env.MAIL_PORT;
const MAIL_USER = process.env.MAIL_USER;
const MAIL_PASS = process.env.MAIL_PASS;
const MAIL_FROM = process.env.MAIL_FROM;

// Khởi tạo Resend Client (gửi qua HTTPS cổng 443, tận dụng biến MAIL_PASS hoặc RESEND_API_KEY)
let resendClient = null;

const getResendClient = () => {
  const apiKey = (process.env.MAIL_PASS || process.env.RESEND_API_KEY || MAIL_PASS || '').trim();
  if (!apiKey) {
    throw new Error('Chưa cấu hình Resend API Key (MAIL_PASS).');
  }
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
};

/**
 * Hàm gửi email chung cho hệ thống qua Resend API (HTTPS)
 * @param {string} to - Địa chỉ email người nhận
 * @param {string} subject - Tiêu đề (Subject) của email
 * @param {string} html - Nội dung HTML của email
 */
const sendMail = async (to, subject, html) => {
  try {
    const fromAddress = process.env.MAIL_FROM || MAIL_FROM;
    if (!fromAddress) {
      throw new Error('Chưa cấu hình địa chỉ gửi email (MAIL_FROM).');
    }

    const resend = getResendClient();
    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to,
      subject,
      html,
      replyTo: fromAddress,
    });

    if (error) {
      throw new Error(error.message || 'Gửi email qua Resend thất bại');
    }

    const messageId = data?.id || null;
    console.log(`[Mailer] Email sent to: ${to} | MessageId: ${messageId}`);
    return { messageId, id: messageId, data };
  } catch (error) {
    console.error(`[Mailer] Send email error to ${to}: ${error.message}`);
    throw error;
  }
};

module.exports = {
  MAIL_HOST,
  MAIL_PORT,
  MAIL_USER,
  MAIL_PASS,
  MAIL_FROM,
  getResendClient,
  sendMail,
};
