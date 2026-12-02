const { Resend } = require('resend');
const { MAIL_PASS, MAIL_FROM } = require('./env');

// Khởi tạo Resend Client (gửi qua HTTPS cổng 443, tận dụng biến MAIL_PASS chứa API Key)
let resendClient = null;

const getResendClient = () => {
  const apiKey = (MAIL_PASS || process.env.RESEND_API_KEY || '').trim();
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
    if (!MAIL_FROM) {
      throw new Error('Chưa cấu hình địa chỉ gửi email (MAIL_FROM).');
    }

    const resend = getResendClient();
    const { data, error } = await resend.emails.send({
      from: MAIL_FROM,
      to,
      subject,
      html,
      replyTo: MAIL_FROM,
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

module.exports = { getResendClient, sendMail };
