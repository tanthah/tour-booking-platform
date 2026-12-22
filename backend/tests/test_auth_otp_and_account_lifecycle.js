/**
 * Automated Integration Test — Nhóm Auth, OTP & Vòng đời Tài khoản (File 1)
 * Phủ các Test Case: TC-01, TC-02, TC-04, TC-25, TC-46.1, TC-46.2, TC-46.3
 * - Mock hoàn toàn Resend API (không gửi email thật, không tốn quota)
 * - Cleanup sạch toàn bộ dữ liệu sinh ra trong phiên test ở khối finally
 */
const path = require('path');
const http = require('http');
const assert = require('assert');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// 1. Mock Resend client trước khi require bất kỳ service/app nào
const sentEmails = [];
const resendClientPath = require.resolve('../src/infrastructure/mailer/resend.client');
require.cache[resendClientPath] = {
  id: resendClientPath,
  filename: resendClientPath,
  loaded: true,
  exports: {
    getResendClient: () => ({}),
    classifyResendError: () => 'permanent',
    sendRawEmail: async (payload = {}) => {
      sentEmails.push({ type: 'single', ...payload });
      return { messageId: `mock_msg_${sentEmails.length}`, id: `mock_msg_${sentEmails.length}` };
    },
    sendBatchEmails: async (items = []) => {
      items.forEach((it) => sentEmails.push({ type: 'batch', ...it }));
      return { data: items.map((_, idx) => ({ id: `mock_batch_${idx}` })), errors: [] };
    },
    sendMail: async (toOrOptions, subject, html) => {
      const payload =
        toOrOptions && typeof toOrOptions === 'object'
          ? toOrOptions
          : { to: toOrOptions, subject, html };
      sentEmails.push({ type: 'legacy', ...payload });
      return { messageId: `mock_legacy_${sentEmails.length}`, id: `mock_legacy_${sentEmails.length}` };
    },
  },
};

const { MONGO_URI } = require('../src/config/database.config');
const { JWT_SECRET } = require('../src/config/jwt.config');
const { AUTH } = require('../src/config/business.config');
const app = require('../src/app');
const User = require('../src/modules/auth/models/user.model');
const OtpVerification = require('../src/modules/auth/models/otp.model');
const PasswordSetupToken = require('../src/modules/auth/models/passwordSetupToken.model');
const Role = require('../src/modules/rbac/models/role.model');
const Department = require('../src/modules/rbac/models/department.model');
const AuditLog = require('../src/modules/audit/models/auditLog.model');
const Notification = require('../src/modules/notifications/models/notification.model');
const EmailDeliveryLog = require('../src/infrastructure/mailer/models/email-delivery-log.model');
const NotificationEmailLog = require('../src/infrastructure/mailer/notification-email-log.model');

const authService = require('../src/modules/auth/services/auth.service');
const staffInviteService = require('../src/modules/auth/services/staff-invite.service');
const staffAccountService = require('../src/modules/staff/services/staff-account.service');
const permissionService = require('../src/modules/rbac/services/permission.service');

const RUN_ID = Date.now().toString();
const createdUserIds = [];
const createdEmails = [];
let server = null;
let baseUrl = '';

let passed = 0;
let failed = 0;
const failures = [];

function check(label, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  ✅ [PASS] ${label}${detail ? ` (${detail})` : ''}`);
  } else {
    failed++;
    const msg = `${label}${detail ? ` — ${detail}` : ''}`;
    failures.push(msg);
    console.error(`  ❌ [FAIL] ${msg}`);
  }
}

async function expectThrows(label, fn, expectedStatus, expectedCode = null) {
  try {
    await fn();
    check(label, false, `Mong đợi lỗi ${expectedStatus} nhưng lại thành công`);
  } catch (err) {
    const actualCode = err.errorCode || err.code;
    const statusOk = expectedStatus ? err.statusCode === expectedStatus : true;
    const codeOk = expectedCode ? actualCode === expectedCode : true;
    check(
      label,
      statusOk && codeOk,
      `status=${err.statusCode}${actualCode ? `, code=${actualCode}` : ''}: ${err.message}`
    );
  }
}

function httpRequest(method, urlPath, { token = null, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body !== null ? JSON.stringify(body) : null;
    const req = http.request(
      `${baseUrl}${urlPath}`,
      {
        method,
        headers: {
          Accept: 'application/json',
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = raw ? JSON.parse(raw) : null;
          } catch {
            json = { raw };
          }
          resolve({ status: res.statusCode, headers: res.headers, body: json });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function makeJwt(userId) {
  return jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET || JWT_SECRET, { expiresIn: '1h' });
}

async function runTests() {
  console.log('===================================================================');
  console.log('🚀 FILE 1: KIỂM THỬ AUTH, OTP & VÒNG ĐỜI TÀI KHOẢN');
  console.log('   Phạm vi: TC-01, TC-02, TC-04, TC-25, TC-46.1, TC-46.2, TC-46.3');
  console.log('===================================================================\n');

  await mongoose.connect(MONGO_URI);
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  const restoredAdmins = [];

  try {
    const [adminRole, staffRole, customerRole] = await Promise.all([
      Role.findOne({ code: 'admin' }).lean(),
      Role.findOne({ code: 'staff' }).lean(),
      Role.findOne({ code: 'customer' }).lean(),
    ]);
    assert(adminRole && staffRole && customerRole, 'Cần có đủ 3 role admin/staff/customer trong DB');

    const activeDept = await Department.findOne({ is_active: true, deleted_at: null }).lean();
    assert(activeDept, 'Cần có ít nhất 1 phòng ban đang hoạt động trong DB');

    // Tạo Admin test riêng cho phiên chạy này
    const adminTestEmail = `test_admin_${RUN_ID}@tourgo.test`;
    createdEmails.push(adminTestEmail);
    const adminActor = await User.create({
      full_name: 'Admin Test Lifecycle',
      email: adminTestEmail,
      phone: `098${RUN_ID.slice(-7)}`,
      password_hash: 'Admin@1234',
      status: 'ACTIVE',
      roles: ['ADMIN'],
      role_id: adminRole._id,
      must_change_password: false,
    });
    createdUserIds.push(adminActor._id);
    const adminActorPopulated = await User.findById(adminActor._id).populate('role_id');

    // =====================================================================
    // TC-01: Đăng ký tài khoản mới & xác thực OTP 2 phút
    // =====================================================================
    console.log('\n--- [TC-01] Đăng ký & Xác thực OTP 2 phút ---');
    const tc01Email = `tc01_${RUN_ID}@tourgo.test`;
    const tc01Phone = `091${RUN_ID.slice(-7)}`;
    createdEmails.push(tc01Email);

    const beforeEmails = sentEmails.length;
    const regRes = await authService.register({
      full_name: 'Nguyễn Văn TC01',
      phone: tc01Phone,
      email: tc01Email,
      password: 'Password@123',
    });
    check('TC-01: register trả về đúng email', regRes.email === tc01Email);

    const tc01User = await User.findOne({ email: tc01Email });
    if (tc01User) createdUserIds.push(tc01User._id);
    check(
      'TC-01: User mới tạo ở trạng thái PENDING_VERIFICATION',
      tc01User && tc01User.status === 'PENDING_VERIFICATION'
    );

    const otpDoc1 = await OtpVerification.findOne({ email: tc01Email, type: 'REGISTER', is_used: false });
    const ttlMs = otpDoc1 ? new Date(otpDoc1.expires_at).getTime() - Date.now() : 0;
    check(
      'TC-01: OtpVerification có mã 6 số và thời hạn ~2 phút',
      Boolean(otpDoc1 && /^\d{6}$/.test(otpDoc1.otp_code) && ttlMs > 60 * 1000 && ttlMs <= AUTH.OTP_EXPIRY_MS + 5000),
      `otp=${otpDoc1?.otp_code}, ttlSec=${Math.round(ttlMs / 1000)}`
    );
    check('TC-01: Đã gửi email OTP qua mailer', sentEmails.length > beforeEmails);

    await expectThrows(
      'TC-01: Chưa xác thực OTP không thể đăng nhập (403)',
      () => authService.login({ email: tc01Email, password: 'Password@123' }),
      403
    );

    const emailsBeforeVerify = sentEmails.length;
    await authService.verifyOtp({ email: tc01Email, otp: otpDoc1.otp_code });
    // Chờ nhẹ để promise gửi email chào mừng (fire-and-forget) hoàn tất
    await new Promise((r) => setTimeout(r, 150));

    const tc01Activated = await User.findById(tc01User._id).lean();
    const welcomeBellCount = await Notification.countDocuments({ recipientId: tc01User._id });
    check('TC-01: Xác thực OTP đúng chuyển user sang ACTIVE', tc01Activated.status === 'ACTIVE');
    check(
      'TC-01: Gửi email chào mừng & KHÔNG tạo Notification chuông',
      sentEmails.length > emailsBeforeVerify && welcomeBellCount === 0,
      `newEmails=${sentEmails.length - emailsBeforeVerify}, bellCount=${welcomeBellCount}`
    );

    const loginRes1 = await authService.login({ email: tc01Email, password: 'Password@123' });
    check('TC-01: Đăng nhập thành công sau kích hoạt & nhận JWT', Boolean(loginRes1.token && loginRes1.user?.email === tc01Email));

    // =====================================================================
    // TC-02: Nhập sai OTP 5 lần & OTP hết hạn 2 phút + Gửi lại OTP
    // =====================================================================
    console.log('\n--- [TC-02] Biên OTP: Sai 5 lần (429), Hết hạn 2p & Resend OTP ---');
    const tc02Email = `tc02_${RUN_ID}@tourgo.test`;
    const tc02Phone = `092${RUN_ID.slice(-7)}`;
    createdEmails.push(tc02Email);

    await authService.register({
      full_name: 'Trần Thị TC02',
      phone: tc02Phone,
      email: tc02Email,
      password: 'Password@123',
    });
    const tc02User = await User.findOne({ email: tc02Email });
    if (tc02User) createdUserIds.push(tc02User._id);

    const otpDoc2 = await OtpVerification.findOne({ email: tc02Email, type: 'REGISTER', is_used: false });
    const wrongOtp = otpDoc2.otp_code === '000000' ? '999999' : '000000';

    let fiveAttempts400 = true;
    for (let i = 1; i <= 5; i++) {
      try {
        await authService.verifyOtp({ email: tc02Email, otp: wrongOtp });
        fiveAttempts400 = false;
      } catch (err) {
        if (err.statusCode !== 400) fiveAttempts400 = false;
      }
    }
    check('TC-02: Sai OTP 5 lần liên tiếp đều trả 400', fiveAttempts400);

    await expectThrows(
      'TC-02: Lần thứ 6 (attempts >= 5) bị chặn 429',
      () => authService.verifyOtp({ email: tc02Email, otp: otpDoc2.otp_code }),
      429
    );

    // Gửi lại OTP mới và kiểm tra hết hạn 2 phút
    await authService.resendOtp({ email: tc02Email, type: 'REGISTER' });
    const oldUnusedCount = await OtpVerification.countDocuments({ _id: otpDoc2._id });
    const otpDoc2New = await OtpVerification.findOne({ email: tc02Email, type: 'REGISTER', is_used: false });
    check('TC-02: resendOtp xóa OTP cũ chưa dùng và tạo OTP mới', oldUnusedCount === 0 && Boolean(otpDoc2New));

    // Đẩy expires_at về quá khứ 5 giây
    otpDoc2New.expires_at = new Date(Date.now() - 5000);
    await otpDoc2New.save();
    await expectThrows(
      'TC-02: OTP hết hạn quá 2 phút trả 400',
      () => authService.verifyOtp({ email: tc02Email, otp: otpDoc2New.otp_code }),
      400
    );

    // Resend lại lần nữa và xác thực thành công
    await authService.resendOtp({ email: tc02Email, type: 'REGISTER' });
    const otpDoc2Final = await OtpVerification.findOne({ email: tc02Email, type: 'REGISTER', is_used: false });
    await authService.verifyOtp({ email: tc02Email, otp: otpDoc2Final.otp_code });
    const tc02Activated = await User.findById(tc02User._id).lean();
    check('TC-02: Sau resendOtp xác thực đúng mã thành công (ACTIVE)', tc02Activated.status === 'ACTIVE');

    // =====================================================================
    // TC-04: Quên mật khẩu (OTP) & Đổi mật khẩu chủ động
    // =====================================================================
    console.log('\n--- [TC-04] Quên mật khẩu & Đổi mật khẩu chủ động ---');
    await authService.forgotPassword({ email: tc01Email });
    const forgotOtp = await OtpVerification.findOne({
      email: tc01Email,
      type: 'FORGOT_PASSWORD',
      is_used: false,
    });
    check('TC-04: forgotPassword tạo OTP loại FORGOT_PASSWORD', Boolean(forgotOtp));

    const newPwd1 = 'ResetPass@456';
    await authService.resetPassword({
      email: tc01Email,
      otp: forgotOtp.otp_code,
      new_password: newPwd1,
    });

    const userAfterReset = await User.findById(tc01User._id).select('+password_hash').lean();
    check(
      'TC-04: Mật khẩu mới được băm bcrypt trong DB (không lưu plaintext)',
      userAfterReset.password_hash !== newPwd1 && (await bcrypt.compare(newPwd1, userAfterReset.password_hash))
    );
    await expectThrows(
      'TC-04: Mật khẩu cũ sau resetPassword không đăng nhập được (401)',
      () => authService.login({ email: tc01Email, password: 'Password@123' }),
      401
    );
    const loginAfterReset = await authService.login({ email: tc01Email, password: newPwd1 });
    check('TC-04: Mật khẩu mới sau resetPassword đăng nhập thành công', Boolean(loginAfterReset.token));

    // Đổi mật khẩu chủ động
    await expectThrows(
      'TC-04: changePassword nhập sai mật khẩu hiện tại bị từ chối (400)',
      () => authService.changePassword(tc01User._id, { current_password: 'WrongPassword@1', new_password: 'Changed@789' }),
      400
    );
    await authService.changePassword(tc01User._id, {
      current_password: newPwd1,
      new_password: 'Changed@789',
    });
    const loginAfterChange = await authService.login({ email: tc01Email, password: 'Changed@789' });
    check('TC-04: changePassword thành công và đăng nhập được bằng mật khẩu mới', Boolean(loginAfterChange.token));

    // =====================================================================
    // TC-25: Tạo nhân viên bằng Link mời 48h dùng 1 lần
    // =====================================================================
    console.log('\n--- [TC-25] Tạo nhân viên bằng Link mời 48h dùng 1 lần ---');
    const inviteStaffEmail = `tc25_staff_${RUN_ID}@tourgo.test`;
    createdEmails.push(inviteStaffEmail);
    const emailIdxBeforeInvite = sentEmails.length;

    const invitedStaff = await staffAccountService.createStaffByAdmin({
      actor: adminActorPopulated,
      full_name: 'Nhân viên Link Mời TC25',
      email: inviteStaffEmail,
      phone: `093${RUN_ID.slice(-7)}`,
      temp_password: '', // Không truyền mật khẩu tạm -> chế độ link mời 48h
      department_id: activeDept._id,
      position: 'MEMBER',
      reason: 'Tạo nhân viên mới kiểm thử luồng link mời kích hoạt 48 giờ',
    });
    createdUserIds.push(invitedStaff._id);

    const inviteEmail = sentEmails.slice(emailIdxBeforeInvite).find((m) => m.to === inviteStaffEmail);
    const tokenMatch = inviteEmail?.html?.match(/token=([a-f0-9]{40,})/i);
    const rawInviteToken = tokenMatch ? decodeURIComponent(tokenMatch[1]) : null;
    const tokenDoc = await PasswordSetupToken.findOne({ user_id: invitedStaff._id, purpose: 'STAFF_INVITE' });

    check(
      'TC-25: Tạo nhân viên gửi email link mời chứa token (không gửi mật khẩu thô), hạn 48h',
      Boolean(invitedStaff.invite_sent && invitedStaff.invite_expiry_hours === 48 && rawInviteToken && tokenDoc),
      `expiryHours=${invitedStaff.invite_expiry_hours}`
    );

    const verifyOk = await staffInviteService.verifyStaffInviteToken(rawInviteToken);
    check('TC-25: verifyStaffInviteToken hợp lệ trước khi sử dụng', verifyOk.valid === true && verifyOk.email === inviteStaffEmail);

    const completeRes = await staffInviteService.completeStaffInvitePassword({
      token: rawInviteToken,
      new_password: 'StaffInvite@123',
    });
    check('TC-25: completeStaffInvitePassword lần 1 thành công', completeRes.email === inviteStaffEmail);

    const staffLogin = await authService.login({ email: inviteStaffEmail, password: 'StaffInvite@123' });
    check(
      'TC-25: Nhân viên đăng nhập thành công sau khi đặt mật khẩu & must_change_password=false',
      Boolean(staffLogin.token && staffLogin.user?.must_change_password === false)
    );

    await expectThrows(
      'TC-25: Dùng lại token lần 2 ở verifyStaffInviteToken bị từ chối (400)',
      () => staffInviteService.verifyStaffInviteToken(rawInviteToken),
      400
    );
    await expectThrows(
      'TC-25: Dùng lại token lần 2 ở completeStaffInvitePassword bị từ chối (400)',
      () => staffInviteService.completeStaffInvitePassword({ token: rawInviteToken, new_password: 'Another@123' }),
      400
    );

    // Kiểm tra token hết hạn quá 48h bị từ chối
    const expiredRawToken = 'a'.repeat(64);
    await PasswordSetupToken.create({
      user_id: invitedStaff._id,
      token_hash: staffInviteService.hashToken(expiredRawToken),
      purpose: 'STAFF_INVITE',
      created_by: adminActor._id,
      expires_at: new Date(Date.now() - 60 * 1000),
    });
    await expectThrows(
      'TC-25: Token hết hạn quá 48h bị từ chối (400)',
      () => staffInviteService.verifyStaffInviteToken(expiredRawToken),
      400
    );

    // =====================================================================
    // TC-46.1: Khóa/Mở khóa Khách hàng & Vô hiệu phiên cũ + Chặn Staff thiếu user.manage
    // =====================================================================
    console.log('\n--- [TC-46.1] Khóa/Mở khóa Khách hàng & Vô hiệu JWT cũ ---');
    const custOldToken = loginAfterChange.token;
    const beforeLockProfile = await httpRequest('GET', '/api/v1/customer/profile', { token: custOldToken });
    check('TC-46.1: Trước khi khóa, JWT khách gọi /api/v1/customer/profile thành công (200)', beforeLockProfile.status === 200);

    // Staff 0 quyền (không có user.manage) thử gọi API khóa khách hàng -> bị 403
    const staffNoManageRes = await httpRequest('PATCH', `/api/v1/admin/customers/${tc01User._id}/status`, {
      token: staffLogin.token,
      body: { status: 'LOCKED', reason: 'Nhân viên không có quyền user.manage thử khóa khách' },
    });
    check(
      'TC-46.1: Staff thiếu quyền user.manage gọi khóa khách bị chặn 403',
      staffNoManageRes.status === 403,
      `status=${staffNoManageRes.status}`
    );

    // Admin khóa khách hàng
    await staffAccountService.changeStatus({
      actor: adminActorPopulated,
      targetId: tc01User._id,
      status: 'LOCKED',
      reason: 'Khóa tài khoản khách hàng kiểm thử TC-46.1',
    });

    await expectThrows(
      'TC-46.1: Khách bị LOCKED đăng nhập mới bị từ chối (403)',
      () => authService.login({ email: tc01Email, password: 'Changed@789' }),
      403
    );

    const afterLockProfile = await httpRequest('GET', '/api/v1/customer/profile', { token: custOldToken });
    check(
      'TC-46.1: JWT cũ của khách bị LOCKED bị middleware authenticate chặn ngay lập tức (403)',
      afterLockProfile.status === 403,
      `status=${afterLockProfile.status}`
    );

    // Mở khóa về ACTIVE
    await staffAccountService.changeStatus({
      actor: adminActorPopulated,
      targetId: tc01User._id,
      status: 'ACTIVE',
      reason: 'Mở khóa tài khoản khách hàng kiểm thử TC-46.1',
    });
    const afterUnlockProfile = await httpRequest('GET', '/api/v1/customer/profile', { token: custOldToken });
    check('TC-46.1: Sau mở khóa về ACTIVE, khách gọi lại API thành công (200)', afterUnlockProfile.status === 200);

    // =====================================================================
    // TC-46.2: Lọc danh sách nhân viên, Khóa/mở khóa Nhân viên & Bảo vệ Admin
    // =====================================================================
    console.log('\n--- [TC-46.2] Lọc nhân viên, Khóa Staff & Bảo vệ Admin cuối cùng ---');
    const filteredList = await staffAccountService.listStaff({
      department_id: activeDept._id.toString(),
      position: 'MEMBER',
      status: 'ACTIVE',
      search: inviteStaffEmail,
    });
    check(
      'TC-46.2: listStaff lọc đúng theo department_id, position, status, search',
      filteredList.items.some((u) => u.email === inviteStaffEmail)
    );

    // Khóa nhân viên invitedStaff -> đăng nhập bị 403
    await staffAccountService.changeStatus({
      actor: adminActorPopulated,
      targetId: invitedStaff._id,
      status: 'LOCKED',
      reason: 'Khóa nhân viên kiểm thử TC-46.2',
    });
    await expectThrows(
      'TC-46.2: Nhân viên bị LOCKED không thể đăng nhập (403)',
      () => authService.login({ email: inviteStaffEmail, password: 'StaffInvite@123' }),
      403
    );

    // Admin tự khóa chính mình bị chặn (mã GRANT_SELF, status 400 trong staff-account.service.js)
    await expectThrows(
      'TC-46.2: Admin tự khóa chính mình bị chặn (400 GRANT_SELF)',
      () =>
        staffAccountService.changeStatus({
          actor: adminActorPopulated,
          targetId: adminActor._id,
          status: 'LOCKED',
          reason: 'Thử tự khóa tài khoản của chính mình',
        }),
      400,
      'GRANT_SELF'
    );

    // Bảo vệ Admin ACTIVE cuối cùng (tạm set các Admin ACTIVE khác sang INACTIVE trong khối try/finally)
    const otherActiveAdmins = await User.find({
      _id: { $ne: adminActor._id },
      status: 'ACTIVE',
      deleted_at: null,
      $or: [{ role_id: adminRole._id }, { roles: 'ADMIN' }],
    })
      .select('_id status')
      .lean();

    try {
      if (otherActiveAdmins.length > 0) {
        const ids = otherActiveAdmins.map((a) => a._id);
        await User.updateMany({ _id: { $in: ids } }, { $set: { status: 'INACTIVE' } });
        restoredAdmins.push(...otherActiveAdmins);
      }

      const anotherActor = { _id: new mongoose.Types.ObjectId() };
      await expectThrows(
        'TC-46.2: Khi DB chỉ còn 1 Admin ACTIVE, thử khóa bị chặn 400 LAST_ADMIN_PROTECTED',
        () =>
          staffAccountService.changeStatus({
            actor: anotherActor,
            targetId: adminActor._id,
            status: 'LOCKED',
            reason: 'Thử khóa Admin hoạt động cuối cùng',
          }),
        400,
        'LAST_ADMIN_PROTECTED'
      );
    } finally {
      if (restoredAdmins.length > 0) {
        await User.updateMany(
          { _id: { $in: restoredAdmins.map((a) => a._id) } },
          { $set: { status: 'ACTIVE' } }
        );
        restoredAdmins.length = 0;
      }
    }

    // =====================================================================
    // TC-46.3: Nâng cấp Khách -> Nhân viên & Thu hồi Nhân viên -> Khách
    // =====================================================================
    console.log('\n--- [TC-46.3] Nâng cấp Khách -> Nhân viên & Thu hồi về Khách ---');
    await expectThrows(
      'TC-46.3: Nâng cấp với lý do < 10 ký tự bị chặn 400 VALIDATION_ERROR',
      () =>
        staffAccountService.assignDepartment({
          actor: adminActorPopulated,
          targetId: tc01User._id,
          action: 'ASSIGN',
          department_id: activeDept._id,
          position: 'MEMBER',
          reason: 'Quá ngắn',
        }),
      400,
      'VALIDATION_ERROR'
    );

    const promoted = await staffAccountService.assignDepartment({
      actor: adminActorPopulated,
      targetId: tc01User._id,
      action: 'ASSIGN',
      department_id: activeDept._id,
      position: 'MEMBER',
      reason: 'Nâng cấp khách hàng lên nhân viên kiểm thử TC-46.3',
    });
    const promotedDoc = await User.findById(tc01User._id).populate('role_id').populate('department_id');
    const promotedAuthPayload = await permissionService.buildAuthUserPayload(promotedDoc);
    const promoteAudit = await AuditLog.findOne({
      target_user_id: tc01User._id,
      action: 'ASSIGN_DEPARTMENT',
    }).sort({ created_at: -1 });

    check(
      'TC-46.3: Nâng cấp thành công -> can_access_admin=true, permissions=[], ghi AuditLog',
      promoted.role_id?.code === 'staff' &&
        promotedAuthPayload.can_access_admin === true &&
        Array.isArray(promotedAuthPayload.permissions) &&
        promotedAuthPayload.permissions.length === 0 &&
        Boolean(promoteAudit)
    );

    // Gán tạm 1 override để xác minh REVOKE_STAFF xóa sạch permission_overrides
    await User.updateOne(
      { _id: tc01User._id },
      {
        $set: {
          permission_overrides: [
            { permission: 'tour.view', effect: 'ALLOW', granted_by: adminActor._id, granted_at: new Date() },
          ],
        },
      }
    );

    const revoked = await staffAccountService.assignDepartment({
      actor: adminActorPopulated,
      targetId: tc01User._id,
      action: 'REVOKE_STAFF',
      reason: 'Thu hồi tư cách nhân viên đưa về khách hàng TC-46.3',
    });
    const revokedDoc = await User.findById(tc01User._id).lean();
    const revokeAuditCount = await AuditLog.countDocuments({
      target_user_id: tc01User._id,
      action: 'ASSIGN_DEPARTMENT',
    });

    check(
      'TC-46.3: REVOKE_STAFF đưa về customer, department_id=null, xóa sạch permission_overrides & ghi AuditLog',
      revoked.role_id?.code === 'customer' &&
        revokedDoc.department_id === null &&
        revokedDoc.permission_overrides.length === 0 &&
        revokeAuditCount >= 2
    );

    const revokedToken = makeJwt(tc01User._id);
    const adminApiAfterRevoke = await httpRequest('GET', '/api/v1/admin/staff', { token: revokedToken });
    const custApiAfterRevoke = await httpRequest('GET', '/api/v1/customer/profile', { token: revokedToken });
    check(
      'TC-46.3: Sau thu hồi, gọi API admin bị 403 nhưng vẫn dùng được API khách hàng (200)',
      adminApiAfterRevoke.status === 403 && custApiAfterRevoke.status === 200,
      `admin=${adminApiAfterRevoke.status}, customer=${custApiAfterRevoke.status}`
    );
  } finally {
    // Khôi phục Admin nếu có sự cố bất ngờ
    if (restoredAdmins.length > 0) {
      await User.updateMany(
        { _id: { $in: restoredAdmins.map((a) => a._id) } },
        { $set: { status: 'ACTIVE' } }
      ).catch(() => {});
    }

    // Dọn sạch toàn bộ dữ liệu test
    if (createdUserIds.length > 0) {
      await Promise.all([
        PasswordSetupToken.deleteMany({ user_id: { $in: createdUserIds } }),
        AuditLog.deleteMany({
          $or: [{ actor_user_id: { $in: createdUserIds } }, { target_user_id: { $in: createdUserIds } }],
        }),
        Notification.deleteMany({ recipientId: { $in: createdUserIds } }),
        NotificationEmailLog.deleteMany({ recipient_id: { $in: createdUserIds } }),
        User.deleteMany({ _id: { $in: createdUserIds } }),
      ]).catch(() => {});
    }
    if (createdEmails.length > 0) {
      await Promise.all([
        OtpVerification.deleteMany({ email: { $in: createdEmails } }),
        EmailDeliveryLog.deleteMany({ to: { $in: createdEmails } }),
      ]).catch(() => {});
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  }

  console.log('\n===================================================================');
  console.log(`🏁 KẾT QUẢ FILE 1 (AUTH & ACCOUNT LIFECYCLE): ${passed}/${passed + failed} TESTS PASSED`);
  if (failed > 0) {
    console.error('❌ Danh sách FAIL:', failures);
    process.exit(1);
  }
  console.log('===================================================================\n');
}

runTests().catch((err) => {
  console.error('❌ Lỗi nghiêm trọng File 1:', err);
  process.exit(1);
});
