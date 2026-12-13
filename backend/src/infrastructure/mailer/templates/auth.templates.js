const { escapeHtml, renderEmailLayout } = require('./email-layout.template');
const { getMailPolicyConfig } = require('../../../config/mail.config');
const { AUTH } = require('../../../config/business.config');

const OTP_EXPIRY_LABEL = `${AUTH.OTP_EXPIRY_MINUTES} phút`;

// Legacy fallback templates (chỉ dùng khi bật MAIL_USE_LEGACY_AUTH_TEMPLATE=true)
const buildLegacyWelcomeOtpHtml = (fullName, otp) => `
  <div style="font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;max-width:600px;margin:0 auto;padding:40px 20px;">
    <div style="background:linear-gradient(135deg,#ea580c 0%,#fb923c 100%);padding:36px 30px;border-radius:16px 16px 0 0;text-align:center;">
      <h1 style="color:#fff;margin:0;font-size:26px;">TourGo</h1>
    </div>
    <div style="background:#fff;padding:36px;border-radius:0 0 16px 16px;">
      <h2>Chào mừng ${escapeHtml(fullName || 'bạn')}!</h2>
      <p>Mã OTP xác thực tài khoản của bạn là: <strong>${escapeHtml(otp)}</strong> (hiệu lực ${OTP_EXPIRY_LABEL}).</p>
    </div>
  </div>
`;

/**
 * Template email chào mừng thành viên mới + Mã OTP xác thực tài khoản (Nhóm 4: layout khối TourGo)
 */
const buildWelcomeOtpEmail = (fullName, otp, footerContact) => {
  const { useLegacyAuthTemplate } = getMailPolicyConfig();
  if (useLegacyAuthTemplate) {
    return {
      html: buildLegacyWelcomeOtpHtml(fullName, otp),
      text: `Xin chào ${fullName || 'bạn'}, mã OTP xác thực tài khoản TourGo của bạn là ${otp} (hiệu lực ${OTP_EXPIRY_LABEL}).`,
    };
  }
  return renderEmailLayout({
    title: 'Xác thực tài khoản TourGo',
    subtitle: 'Chào mừng bạn bắt đầu hành trình cùng TourGo',
    preheader: `Mã OTP xác thực tài khoản TourGo của bạn có hiệu lực trong ${OTP_EXPIRY_LABEL}.`,
    greetingName: fullName || 'bạn',
    themeColor: '#ea580c',
    footerContact,
    blocks: [
      {
        type: 'paragraph',
        text: 'Cảm ơn bạn đã đăng ký tài khoản tại TourGo. Để kích hoạt tài khoản, vui lòng nhập mã xác thực OTP bên dưới:',
      },
      {
        type: 'highlight',
        label: 'Mã xác thực tài khoản',
        code: otp,
        hint: `Mã có hiệu lực trong ${OTP_EXPIRY_LABEL}`,
      },
    ],
    note: 'Vui lòng không chia sẻ mã OTP này với bất kỳ ai. Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.',
  });
};

const buildWelcomeOtpTemplate = (fullName, otp, footerContact) =>
  buildWelcomeOtpEmail(fullName, otp, footerContact).html;

/**
 * Template email khôi phục mật khẩu + Mã OTP
 */
const buildForgotPasswordEmail = (otp, footerContact) => {
  const { useLegacyAuthTemplate } = getMailPolicyConfig();
  if (useLegacyAuthTemplate) {
    return {
      html: `<p>Mã OTP khôi phục mật khẩu TourGo: <strong>${escapeHtml(otp)}</strong> (hiệu lực ${OTP_EXPIRY_LABEL}).</p>`,
      text: `Mã OTP khôi phục mật khẩu TourGo của bạn là ${otp} (hiệu lực ${OTP_EXPIRY_LABEL}).`,
    };
  }
  return renderEmailLayout({
    title: 'Khôi phục mật khẩu tài khoản',
    preheader: `Nhập mã OTP để đặt lại mật khẩu tài khoản TourGo của bạn (hiệu lực ${OTP_EXPIRY_LABEL}).`,
    greetingName: 'bạn',
    themeColor: '#ea580c',
    footerContact,
    blocks: [
      {
        type: 'paragraph',
        text: 'TourGo nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Vui lòng nhập mã OTP bên dưới để tiếp tục:',
      },
      {
        type: 'highlight',
        label: 'Mã khôi phục mật khẩu',
        code: otp,
        hint: `Mã có hiệu lực trong ${OTP_EXPIRY_LABEL}`,
      },
    ],
    note: 'Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này để giữ an toàn cho tài khoản.',
  });
};

const buildForgotPasswordTemplate = (otp, footerContact) =>
  buildForgotPasswordEmail(otp, footerContact).html;

/**
 * Template email chào mừng sau khi khách hàng xác thực tài khoản thành công
 */
const buildRegistrationWelcomeEmail = (fullName, footerContact) =>
  renderEmailLayout({
    title: 'Chào mừng bạn đến với TourGo!',
    subtitle: 'Những hành trình đáng nhớ bắt đầu từ đây',
    preheader: 'Tài khoản TourGo của bạn đã được kích hoạt thành công.',
    greetingName: fullName || 'bạn',
    themeColor: '#ea580c',
    footerContact,
    blocks: [
      {
        type: 'paragraph',
        text: 'Tài khoản TourGo của bạn đã được xác thực và sẵn sàng sử dụng. Hãy đăng nhập để khám phá các tour du lịch hấp dẫn và chuẩn bị cho chuyến đi tiếp theo nhé!',
      },
      {
        type: 'cta',
        label: 'Khám phá tour ngay',
        path: '/tours',
      },
    ],
  });

const buildRegistrationWelcomeTemplate = (fullName, footerContact) =>
  buildRegistrationWelcomeEmail(fullName, footerContact).html;

/**
 * Template email mời nhân viên mới đặt mật khẩu (X4-A: link dùng 1 lần, không chứa mật khẩu)
 */
const buildStaffInviteEmail = ({ fullName, departmentName, inviteUrl, expiryHours = 48, footerContact }) =>
  renderEmailLayout({
    title: 'Kích hoạt tài khoản nhân sự TourGo',
    subtitle: departmentName ? `Phòng ban: ${departmentName}` : 'Hệ thống quản trị TourGo',
    preheader: `Chào mừng bạn gia nhập TourGo. Vui lòng đặt mật khẩu trong vòng ${expiryHours} giờ.`,
    greetingName: fullName || 'bạn',
    themeColor: '#0284c7',
    footerContact,
    blocks: [
      {
        type: 'paragraph',
        text: `Tài khoản nhân sự TourGo của bạn đã được khởi tạo${departmentName ? ` thuộc phòng ${departmentName}` : ''}. Để bảo mật, mật khẩu không được gửi qua email — vui lòng bấm vào nút bên dưới để tự thiết lập mật khẩu đăng nhập.`,
      },
      {
        type: 'details',
        rows: [
          ['Họ và tên', fullName || ''],
          ['Phòng ban', departmentName || ''],
          ['Hiệu lực liên kết', `${expiryHours} giờ (chỉ sử dụng 1 lần)`],
        ],
      },
      {
        type: 'cta',
        label: 'Đặt mật khẩu & Kích hoạt tài khoản',
        url: inviteUrl,
        color: '#2563eb',
      },
    ],
    note: 'Liên kết này chỉ có giá trị sử dụng một lần và sẽ tự động hết hạn sau thời gian quy định. Nếu liên kết hết hạn, vui lòng liên hệ Quản trị viên hoặc Trưởng phòng để được cấp lại.',
  });

module.exports = {
  buildWelcomeOtpEmail,
  buildWelcomeOtpTemplate,
  buildForgotPasswordEmail,
  buildForgotPasswordTemplate,
  buildRegistrationWelcomeEmail,
  buildRegistrationWelcomeTemplate,
  buildStaffInviteEmail,
};
