const { sendMail } = require('./resend.client');
const {
  buildWelcomeOtpTemplate,
  buildForgotPasswordTemplate,
  buildRegistrationWelcomeTemplate,
  buildMeetingPointChangeTemplate,
} = require('./templates');

/**
 * Gửi email chào mừng thành viên mới kèm mã OTP xác thực tài khoản
 * @param {string} to - Email người nhận
 * @param {string} fullName - Tên đầy đủ để cá nhân hóa lời chào
 * @param {string} otp - Mã OTP 6 chữ số
 */
const sendWelcomeOtpEmail = async (to, fullName, otp) => {
  const subject = '🎉 Chào mừng bạn! Xác thực tài khoản - Tour Booking Platform';
  const html = buildWelcomeOtpTemplate(fullName, otp);
  await sendMail(to, subject, html);
};

/**
 * Gửi email mã OTP khôi phục mật khẩu
 * @param {string} to - Email người nhận
 * @param {string} otp - Mã OTP 6 chữ số
 */
const sendForgotPasswordEmail = async (to, otp) => {
  const subject = '🔑 Khôi phục mật khẩu - Tour Booking Platform';
  const html = buildForgotPasswordTemplate(otp);
  await sendMail(to, subject, html);
};

/**
 * Gửi email chào mừng sau khi khách hàng xác thực tài khoản thành công
 */
const sendRegistrationWelcomeEmail = async (to, fullName) => {
  const subject = '🎉 Chúc mừng bạn đã đăng ký thành công - Chào mừng đến với TourGo!';
  await sendMail(to, subject, buildRegistrationWelcomeTemplate(fullName));
};

/**
 * Gửi email thông báo thay đổi địa điểm tập trung chuyến đi
 * @param {string} to - Email người nhận
 * @param {string} customerName - Tên khách hàng
 * @param {object} data - Thông tin tour, địa điểm cũ, mới, lý do
 */
const sendMeetingPointChangeEmail = async (to, customerName, data) => {
  const subject = `📢 Thông báo cập nhật địa điểm tập trung tour ${data.tourTitle || ''} - Tour Booking Platform`;
  const html = buildMeetingPointChangeTemplate(customerName, data);
  await sendMail(to, subject, html);
};

module.exports = {
  sendMail,
  sendWelcomeOtpEmail,
  sendForgotPasswordEmail,
  sendRegistrationWelcomeEmail,
  sendMeetingPointChangeEmail,
};
