const { sendMail } = require('./mail-core.service');
const { getBrandSettings } = require('./email-brand.helper');
const {
  buildWelcomeOtpEmail,
  buildForgotPasswordEmail,
  buildRegistrationWelcomeEmail,
  buildStaffInviteEmail,
  buildMeetingPointChangeEmail,
  buildContactConfirmationEmail,
  buildAdminRefundFailedEmail,
} = require('./templates');

/**
 * Gửi email chào mừng thành viên mới kèm mã OTP xác thực tài khoản
 */
const sendWelcomeOtpEmail = async (to, fullName, otp) => {
  const footerContact = await getBrandSettings();
  const subject = 'Xác thực tài khoản | TourGo';
  const { html, text } = buildWelcomeOtpEmail(fullName, otp, footerContact);
  await sendMail({
    to,
    subject,
    html,
    text,
    mode: 'auto',
    priority: 'transactional',
    eventType: 'AUTH_REGISTER_OTP',
    recipientName: fullName || '',
  });
};

/**
 * Gửi email mã OTP khôi phục mật khẩu
 */
const sendForgotPasswordEmail = async (to, otp) => {
  const footerContact = await getBrandSettings();
  const subject = 'Khôi phục mật khẩu | TourGo';
  const { html, text } = buildForgotPasswordEmail(otp, footerContact);
  await sendMail({
    to,
    subject,
    html,
    text,
    mode: 'auto',
    priority: 'transactional',
    eventType: 'AUTH_FORGOT_PASSWORD_OTP',
  });
};

/**
 * Gửi email chào mừng sau khi khách hàng xác thực tài khoản thành công
 */
const sendRegistrationWelcomeEmail = async (to, fullName) => {
  const footerContact = await getBrandSettings();
  const subject = 'Chào mừng bạn đến với TourGo!';
  const { html, text } = buildRegistrationWelcomeEmail(fullName, footerContact);
  await sendMail({
    to,
    subject,
    html,
    text,
    mode: 'auto',
    priority: 'transactional',
    eventType: 'AUTH_WELCOME',
    recipientName: fullName || '',
  });
};

/**
 * Gửi email mời nhân viên đặt mật khẩu lần đầu qua link dùng 1 lần (X4-A)
 */
const sendStaffInviteEmail = async ({ to, fullName, departmentName, inviteUrl, expiryHours = 48 }) => {
  const footerContact = await getBrandSettings();
  const subject = 'Kích hoạt tài khoản nhân sự | TourGo';
  const { html, text } = buildStaffInviteEmail({
    fullName,
    departmentName,
    inviteUrl,
    expiryHours,
    footerContact,
  });
  await sendMail({
    to,
    subject,
    html,
    text,
    mode: 'auto',
    priority: 'transactional',
    eventType: 'STAFF_ACCOUNT_INVITE',
    recipientName: fullName || '',
  });
};

/**
 * Gửi email thông báo thay đổi địa điểm tập trung chuyến đi
 */
const sendMeetingPointChangeEmail = async (to, customerName, data) => {
  const footerContact = await getBrandSettings();
  const subject = `Cập nhật địa điểm tập trung tour ${data.tourTitle || ''} | TourGo`;
  const { html, text } = buildMeetingPointChangeEmail(customerName, data, footerContact);
  await sendMail({
    to,
    subject,
    html,
    text,
    mode: 'auto',
    priority: 'transactional',
    eventType: 'MEETING_POINT_CHANGED',
    recipientName: customerName || '',
  });
};

/**
 * Gửi email xác nhận tự động cho khách gửi form Liên hệ / Hỗ trợ (Reply-To từ Setting.email)
 */
const sendContactConfirmationEmail = async ({ to, fullName, subject: contactSubject, message }) => {
  const footerContact = await getBrandSettings();
  const { subject, html, text } = buildContactConfirmationEmail(
    { fullName, subject: contactSubject, message },
    footerContact
  );
  await sendMail({
    to,
    subject,
    html,
    text,
    replyTo: footerContact.email || undefined,
    mode: 'auto',
    priority: 'transactional',
    eventType: 'CONTACT_RECEIVED',
    recipientName: fullName || '',
  });
};

/**
 * Gửi email cảnh báo nội bộ khi hoàn tiền thất bại (`ADMIN_REFUND_FAILED`)
 */
const sendAdminRefundFailedEmail = async ({
  to,
  recipientName,
  orderCode,
  refundAmount,
  reason,
  cancellationRequestId,
  idempotencyKey,
}) => {
  const footerContact = await getBrandSettings();
  const { subject, html, text } = buildAdminRefundFailedEmail(
    { recipientName, orderCode, refundAmount, reason, cancellationRequestId },
    footerContact
  );
  await sendMail({
    to,
    subject,
    html,
    text,
    mode: 'auto',
    priority: 'transactional',
    eventType: 'ADMIN_REFUND_FAILED',
    recipientName: recipientName || '',
    idempotencyKey,
  });
};

module.exports = {
  sendMail,
  sendWelcomeOtpEmail,
  sendForgotPasswordEmail,
  sendRegistrationWelcomeEmail,
  sendStaffInviteEmail,
  sendMeetingPointChangeEmail,
  sendContactConfirmationEmail,
  sendAdminRefundFailedEmail,
};
