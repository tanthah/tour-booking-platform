const crypto = require('crypto');
const PasswordSetupToken = require('../models/passwordSetupToken.model');
const User = require('../models/user.model');
const { FRONTEND_URL } = require('../../../config/app.config');
const { getMailPolicyConfig } = require('../../../config/mail.config');
const mailerService = require('../../../infrastructure/mailer/mailer.service');
const notificationEmailService = require('../../../infrastructure/mailer/notification-email.service');

const hashToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * Tạo token đặt mật khẩu dùng 1 lần (hết hạn mặc định 48h) và gửi email kích hoạt cho nhân viên mới.
 */
async function createAndSendStaffInvite({ user, actorId = null, departmentName = '' }) {
  const { staffInviteExpiryHours } = getMailPolicyConfig();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + staffInviteExpiryHours * 60 * 60 * 1000);

  // Vô hiệu hóa các token mời cũ chưa dùng của cùng user
  await PasswordSetupToken.updateMany(
    { user_id: user._id, purpose: 'STAFF_INVITE', used_at: null },
    { $set: { used_at: new Date() } }
  );

  await PasswordSetupToken.create({
    user_id: user._id,
    token_hash: tokenHash,
    purpose: 'STAFF_INVITE',
    created_by: actorId,
    expires_at: expiresAt,
  });

  const baseUrl = (process.env.FRONTEND_URL || FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const inviteUrl = `${baseUrl}/admin/set-password?token=${encodeURIComponent(rawToken)}`;

  await mailerService.sendStaffInviteEmail({
    to: user.email,
    fullName: user.full_name,
    departmentName,
    inviteUrl,
    expiryHours: staffInviteExpiryHours,
  });

  return { expires_at: expiresAt, expiry_hours: staffInviteExpiryHours };
}

/**
 * Xác minh link đặt mật khẩu còn hợp lệ và chưa sử dụng.
 */
async function verifyStaffInviteToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string' || rawToken.trim().length < 20) {
    throw createHttpError(400, 'Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.');
  }

  const record = await PasswordSetupToken.findOne({
    token_hash: hashToken(rawToken.trim()),
    purpose: 'STAFF_INVITE',
  })
    .populate('user_id', 'full_name email status deleted_at')
    .lean();

  if (!record || record.used_at || new Date(record.expires_at) <= new Date()) {
    throw createHttpError(400, 'Liên kết đặt mật khẩu đã hết hạn hoặc đã được sử dụng.');
  }

  if (!record.user_id || record.user_id.deleted_at || record.user_id.status !== 'ACTIVE') {
    throw createHttpError(400, 'Tài khoản không còn hoạt động. Vui lòng liên hệ quản trị viên.');
  }

  return {
    valid: true,
    full_name: record.user_id.full_name,
    email: record.user_id.email,
    expires_at: record.expires_at,
  };
}

/**
 * Hoàn tất đặt mật khẩu mới bằng token dùng 1 lần.
 */
async function completeStaffInvitePassword({ token, new_password }) {
  if (!token || typeof token !== 'string' || token.trim().length < 20) {
    throw createHttpError(400, 'Liên kết kích hoạt không hợp lệ.');
  }

  const now = new Date();
  // Nhận token nguyên tử để tránh dùng lại 2 lần song song
  const claimed = await PasswordSetupToken.findOneAndUpdate(
    {
      token_hash: hashToken(token.trim()),
      purpose: 'STAFF_INVITE',
      used_at: null,
      expires_at: { $gt: now },
    },
    { $set: { used_at: now } },
    { new: true }
  );

  if (!claimed) {
    throw createHttpError(400, 'Liên kết đặt mật khẩu đã hết hạn hoặc đã được sử dụng.');
  }

  const user = await User.findOne({ _id: claimed.user_id, deleted_at: null });
  if (!user || user.status !== 'ACTIVE') {
    throw createHttpError(400, 'Tài khoản không còn hoạt động.');
  }

  user.password_hash = new_password;
  user.must_change_password = false;
  await user.save();

  notificationEmailService
    .sendCustomerEventEmail('PASSWORD_CHANGED', user._id, {
      eventId: user.updated_at?.toISOString() || now.toISOString(),
      changedAt: user.updated_at || now,
    })
    .catch(() => {});

  return {
    message: 'Đặt mật khẩu thành công. Bạn có thể đăng nhập vào trang quản trị ngay bây giờ.',
    email: user.email,
  };
}

module.exports = {
  hashToken,
  createAndSendStaffInvite,
  verifyStaffInviteToken,
  completeStaffInvitePassword,
};
