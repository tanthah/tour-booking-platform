const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const OtpVerification = require('../models/otp.model');
const userQueryService = require('./user-query.service');
const Role = require('../../rbac/models/role.model');
const permissionService = require('../../rbac/services/permission.service');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../../../config/jwt.config');
const { AUTH } = require('../../../config/business.config');
const { generateOTP } = require('../../../common/utils/otp-generator.util');
const {
  sendWelcomeOtpEmail,
  sendForgotPasswordEmail,
  sendRegistrationWelcomeEmail,
} = require('../../../infrastructure/mailer/mailer.service');
const notificationEmailService = require('../../../infrastructure/mailer/notification-email.service');

function createAuthHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

class AuthService {
  /**
   * Đăng ký tài khoản Khách hàng mới (Role CUSTOMER)
   */
  async register({ full_name, phone, email, password }) {
    const existingEmail = await User.findOne({ email, deleted_at: null });
    if (existingEmail) {
      throw createAuthHttpError(409, 'Email đã được sử dụng');
    }

    const existingPhone = await User.findOne({ phone, deleted_at: null });
    if (existingPhone) {
      throw createAuthHttpError(409, 'Số điện thoại đã được sử dụng');
    }

    const customerRole = await Role.findOne({ code: 'customer' });

    const user = new User({
      full_name,
      phone,
      email,
      password_hash: password,
      status: 'PENDING_VERIFICATION',
      roles: ['CUSTOMER'],
      role_id: customerRole ? customerRole._id : null,
    });

    await user.save();
    await this._createAndSendOtp(email, 'REGISTER', full_name);

    return { email: user.email };
  }

  /**
   * Xác thực mã OTP đăng ký 6 chữ số & kích hoạt tài khoản
   */
  async verifyOtp({ email, otp }) {
    const otpRecord = await OtpVerification.findOne({
      email,
      type: 'REGISTER',
      is_used: false,
      expires_at: { $gt: new Date() },
    });

    if (!otpRecord) {
      throw createAuthHttpError(400, 'Mã OTP không tồn tại hoặc đã hết hạn. Vui lòng yêu cầu gửi lại mã.');
    }

    if (otpRecord.attempts >= 5) {
      throw createAuthHttpError(429, 'Đã vượt quá số lần thử cho phép. Vui lòng yêu cầu gửi lại mã OTP mới.');
    }

    if (otpRecord.otp_code !== otp) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      throw createAuthHttpError(400, `Mã OTP không đúng. Bạn còn ${5 - otpRecord.attempts} lần thử.`);
    }

    otpRecord.is_used = true;
    await otpRecord.save();

    const activatedUser = await User.findOneAndUpdate(
      { email, deleted_at: null },
      { status: 'ACTIVE' },
      { new: true }
    ).select('full_name email');

    if (activatedUser) {
      sendRegistrationWelcomeEmail(activatedUser.email, activatedUser.full_name).catch((error) => {
        console.error('[AuthService] Gửi email chào mừng sau đăng ký thất bại:', error.message);
      });
    }

    return { message: 'Xác thực thành công. Vui lòng đăng nhập.' };
  }

  /**
   * Gửi lại mã OTP mới
   */
  async resendOtp({ email, type }) {
    const user = await userQueryService.findByEmail(email);
    if (!user) {
      throw createAuthHttpError(404, 'Email không tồn tại trong hệ thống');
    }

    await OtpVerification.deleteMany({ email, type, is_used: false });
    await this._createAndSendOtp(email, type, user.full_name || '');
    return { message: 'Mã OTP mới đã được gửi tới email của bạn' };
  }

  /**
   * Đăng nhập hệ thống và phát hành JWT Access Token
   */
  async login({ email, password }) {
    const user = await userQueryService.findByEmail(email, {
      includePassword: true,
      populateAuth: true,
    });
    if (!user) {
      throw createAuthHttpError(401, 'Email hoặc mật khẩu không đúng');
    }

    if (user.status === 'PENDING_VERIFICATION') {
      throw createAuthHttpError(403, 'Tài khoản chưa được xác thực. Vui lòng kiểm tra email để nhận mã OTP.');
    }
    if (user.status === 'LOCKED') {
      throw createAuthHttpError(403, 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
    }
    if (user.status === 'INACTIVE') {
      throw createAuthHttpError(403, 'Tài khoản đã bị vô hiệu hóa.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw createAuthHttpError(401, 'Email hoặc mật khẩu không đúng');
    }

    const token = this._generateToken(user._id);
    const userObj = await permissionService.buildAuthUserPayload(user);

    return {
      token,
      user: userObj,
    };
  }

  /**
   * Yêu cầu khôi phục mật khẩu — Gửi mã OTP qua Email
   */
  async forgotPassword({ email }) {
    const user = await User.findOne({ email, deleted_at: null, status: 'ACTIVE' });
    if (!user) {
      throw createAuthHttpError(404, 'Email không tồn tại hoặc tài khoản chưa được kích hoạt');
    }

    await OtpVerification.deleteMany({ email, type: 'FORGOT_PASSWORD', is_used: false });
    await this._createAndSendOtp(email, 'FORGOT_PASSWORD', user.full_name || '');

    return { message: 'Mã OTP đã được gửi tới email của bạn' };
  }

  /**
   * Đặt lại mật khẩu mới bằng mã OTP
   */
  async resetPassword({ email, otp, new_password }) {
    const otpRecord = await OtpVerification.findOne({
      email,
      type: 'FORGOT_PASSWORD',
      is_used: false,
      expires_at: { $gt: new Date() },
    });

    if (!otpRecord) {
      throw createAuthHttpError(400, 'Mã OTP không tồn tại hoặc đã hết hạn');
    }

    if (otpRecord.attempts >= 5) {
      throw createAuthHttpError(429, 'Đã vượt quá số lần thử cho phép. Vui lòng yêu cầu gửi lại mã OTP.');
    }

    if (otpRecord.otp_code !== otp) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      throw createAuthHttpError(400, `Mã OTP không đúng. Bạn còn ${5 - otpRecord.attempts} lần thử.`);
    }

    otpRecord.is_used = true;
    await otpRecord.save();

    const user = await userQueryService.findByEmail(email, { includePassword: true });
    if (!user) {
      throw createAuthHttpError(404, 'Tài khoản không tồn tại');
    }

    user.password_hash = new_password;
    await user.save();

    notificationEmailService
      .sendCustomerEventEmail('PASSWORD_CHANGED', user._id, {
        eventId: user.updated_at?.toISOString() || new Date().toISOString(),
        changedAt: user.updated_at || new Date(),
      })
      .catch((error) => {
        console.error('[AuthService] Gửi email xác nhận đổi mật khẩu thất bại:', error.message);
      });

    return { message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' };
  }

  /**
   * Đổi mật khẩu tạm lần đầu cho tài khoản nhân viên mới được tạo (FR-AU-07)
   */
  async changeFirstPassword(userId, { current_password, new_password }) {
    const user = await userQueryService.findById(userId, {
      includePassword: true,
      populateAuth: true,
    });

    if (!user) {
      throw createAuthHttpError(404, 'Tài khoản không tồn tại');
    }

    const isMatch = await user.comparePassword(current_password);
    if (!isMatch) {
      throw createAuthHttpError(400, 'Mật khẩu hiện tại không đúng');
    }

    if (current_password === new_password) {
      throw createAuthHttpError(400, 'Mật khẩu mới không được trùng với mật khẩu tạm');
    }

    user.password_hash = new_password;
    user.must_change_password = false;
    await user.save();

    const userObj = await permissionService.buildAuthUserPayload(user);
    return {
      message: 'Đổi mật khẩu lần đầu thành công',
      user: userObj,
    };
  }

  /**
   * Đổi mật khẩu chủ động khi đang đăng nhập (HIGH-08 / Q4c — áp dụng cho cả Khách hàng & Nhân sự)
   */
  async changePassword(userId, { current_password, new_password }) {
    const user = await userQueryService.findById(userId, {
      includePassword: true,
      populateAuth: true,
    });

    if (!user) {
      throw createAuthHttpError(404, 'Tài khoản không tồn tại');
    }

    const isMatch = await user.comparePassword(current_password);
    if (!isMatch) {
      throw createAuthHttpError(400, 'Mật khẩu hiện tại không đúng');
    }

    if (current_password === new_password) {
      throw createAuthHttpError(400, 'Mật khẩu mới không được trùng với mật khẩu hiện tại');
    }

    user.password_hash = new_password;
    if (user.must_change_password) {
      user.must_change_password = false;
    }
    await user.save();

    notificationEmailService
      .sendCustomerEventEmail('PASSWORD_CHANGED', user._id, {
        eventId: user.updated_at?.toISOString() || new Date().toISOString(),
        changedAt: user.updated_at || new Date(),
      })
      .catch((error) => {
        console.error('[AuthService] Gửi email xác nhận đổi mật khẩu thất bại:', error.message);
      });

    const userObj = await permissionService.buildAuthUserPayload(user);
    return {
      message: 'Đổi mật khẩu thành công',
      user: userObj,
    };
  }

  async _createAndSendOtp(email, type, fullName = '') {
    const otp = generateOTP();

    await OtpVerification.create({
      email,
      otp_code: otp,
      type,
      expires_at: new Date(Date.now() + AUTH.OTP_EXPIRY_MS),
    });

    if (type === 'REGISTER') {
      await sendWelcomeOtpEmail(email, fullName, otp);
    } else {
      await sendForgotPasswordEmail(email, otp);
    }
  }

  _generateToken(userId) {
    return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }
}

module.exports = new AuthService();
