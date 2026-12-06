const { Resend } = require('resend');
const { getMailConfig } = require('../../config/mail.config');

// Khởi tạo Resend Client (gửi qua HTTPS cổng 443, dùng biến MAIL_PASS hoặc RESEND_API_KEY)
let resendClient = null;
let cachedApiKey = null;

const getResendClient = () => {
  const { apiKey } = getMailConfig();
  if (!apiKey) {
    throw new Error('Chưa cấu hình Resend API Key (MAIL_PASS).');
  }
  if (!resendClient || cachedApiKey !== apiKey) {
    resendClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  return resendClient;
};

/**
 * Hàm gửi email chung cho hệ thống qua Resend API (HTTPS)
 * @param {string} to - Địa chỉ email người nhận
 * @param {string} subject - Tiêu đề (Subject) của email
 * @param {string} html - Nội dung HTML của email
 * @returns {Promise<{ messageId: string|null, id: string|null, data: object|null }>}
 */
const sendMail = async (to, subject, html) => {
  try {
    const { fromAddress } = getMailConfig();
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
    return { messageId, id: messageId, data };
  } catch (error) {
    console.error(`[Mailer] Send email error to ${to}: ${error.message}`);
    throw error;
  }
};

module.exports = {
  getResendClient,
  sendMail,
};
