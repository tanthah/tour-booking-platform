/**
 * Unit test offline (không phụ thuộc MongoDB) cho Phase 0 Hotfix (H1, H2, H3, H4, H6):
 * - H1: notifyAdminsByPermission / findEligibleAdminRecipients lọc đúng Staff ACTIVE có quyền, bỏ INACTIVE/đã xóa/không có quyền, tôn trọng excludeUserId
 * - H2: buildSouvenirEmailHtml escapeHtml đầy đủ, không hardcode 1900-TOURGO, dùng xưng hô "bạn"
 * - H3: buildCardEmailIdempotencyKey ổn định cho phát hành đầu và tách biệt cho resend
 * - H4: otp-generator.util chỉ export generateOTP (đã gỡ dead code sendOtpEmail)
 * - H6: formatDate ép Asia/Ho_Chi_Minh qua mốc nửa đêm UTC, formatMoney chuẩn "1.500.000 đ"
 */
const assert = require('assert');
const mongoose = require('mongoose');

process.env.FRONTEND_URL = process.env.FRONTEND_URL || 'https://tourgo.vn';

const otpUtil = require('../src/common/utils/otp-generator.util');
const {
  formatDate,
  formatMoney,
  escapeHtml,
  sanitizeHref,
} = require('../src/infrastructure/mailer/templates/email-layout.template');
const {
  buildWelcomeOtpEmail,
  buildForgotPasswordEmail,
  buildStaffInviteEmail,
  buildMeetingPointChangeEmail,
  customerNotificationTemplates,
} = require('../src/infrastructure/mailer/templates');
const { sanitizeSubject, isValidEmailAddress } = require('../src/infrastructure/mailer/mail-core.service');
const { classifyResendError } = require('../src/infrastructure/mailer/resend.client');
const cardEmailService = require('../src/modules/albums/services/card-email.service');
const notificationService = require('../src/modules/notifications/services/notification.service');
const User = require('../src/modules/auth/models/user.model');

async function testH1NotifyAdminsByPermission() {
  const originalFind = User.find;
  let capturedSelect = '';

  const activeDept = {
    _id: 'dept_sales',
    code: 'sales_cs',
    name: 'Kinh doanh & CSKH',
    is_active: true,
    deleted_at: null,
    allowed_permissions: ['support.manage', 'booking.view'],
    head_permissions: ['support.manage', 'booking.view'],
  };

  const mockUsers = [
    {
      _id: 'admin_1',
      status: 'ACTIVE',
      deleted_at: null,
      roles: ['ADMIN'],
      role_id: { code: 'admin', is_active: true },
      email: 'admin@tourgo.vn',
      full_name: 'Admin',
    },
    {
      _id: 'staff_head_ok',
      status: 'ACTIVE',
      deleted_at: null,
      position: 'HEAD',
      roles: ['STAFF'],
      role_id: { code: 'staff', is_active: true },
      department_id: activeDept,
      permission_overrides: [],
      email: 'head@tourgo.vn',
      full_name: 'Trưởng phòng',
    },
    {
      _id: 'staff_member_ok',
      status: 'ACTIVE',
      deleted_at: null,
      position: 'MEMBER',
      roles: ['STAFF'],
      role_id: { code: 'staff', is_active: true },
      department_id: activeDept,
      permission_overrides: [{ permission: 'support.manage', effect: 'ALLOW' }],
      email: 'member.ok@tourgo.vn',
      full_name: 'CSKH',
    },
    {
      _id: 'staff_member_no_perm',
      status: 'ACTIVE',
      deleted_at: null,
      position: 'MEMBER',
      roles: ['STAFF'],
      role_id: { code: 'staff', is_active: true },
      department_id: activeDept,
      permission_overrides: [{ permission: 'booking.view', effect: 'ALLOW' }],
      email: 'member.noperm@tourgo.vn',
      full_name: 'No Perm',
    },
    {
      _id: 'staff_inactive',
      status: 'INACTIVE',
      deleted_at: null,
      position: 'HEAD',
      roles: ['STAFF'],
      role_id: { code: 'staff', is_active: true },
      department_id: activeDept,
      permission_overrides: [],
      email: 'inactive@tourgo.vn',
      full_name: 'Inactive',
    },
    {
      _id: 'staff_deleted',
      status: 'ACTIVE',
      deleted_at: new Date(),
      position: 'HEAD',
      roles: ['STAFF'],
      role_id: { code: 'staff', is_active: true },
      department_id: activeDept,
      permission_overrides: [],
      email: 'deleted@tourgo.vn',
      full_name: 'Deleted',
    },
    {
      _id: 'customer_1',
      status: 'ACTIVE',
      deleted_at: null,
      roles: ['CUSTOMER'],
      role_id: { code: 'customer', is_active: true },
      email: 'cust@tourgo.vn',
      full_name: 'Customer',
    },
  ];

  // Mock query chain: User.find(...).populate(...).populate(...).select(...).lean()
  User.find = () => ({
    populate() {
      return this;
    },
    select(fields) {
      capturedSelect = String(fields || '');
      return this;
    },
    async lean() {
      return mockUsers;
    },
  });

  try {
    const recipients = await notificationService.findEligibleAdminRecipients('support.manage', 'staff_head_ok');
    const ids = recipients.map((r) => String(r._id)).sort();

    // Xác nhận .select() chứa đủ trường bắt buộc của H1
    for (const requiredField of ['status', 'deleted_at', 'position', 'permission_overrides', 'email', 'full_name']) {
      assert.ok(capturedSelect.includes(requiredField), `H1: .select() must include "${requiredField}"`);
    }

    // Phải gồm admin_1 + staff_member_ok; loại trừ staff_head_ok (excludeUserId), staff_member_no_perm, staff_inactive, staff_deleted, customer_1
    assert.deepStrictEqual(ids, ['admin_1', 'staff_member_ok']);
    console.log('PASS [H1]: findEligibleAdminRecipients selects required fields & filters active staff with permission');
  } finally {
    User.find = originalFind;
  }
}

function testH2AndH3CardEmail() {
  const html = cardEmailService.buildSouvenirEmailHtml({
    recipientName: '<script>alert("xss")</script> & "An"',
    tourName: "Tour <Đà Nẵng> '2026'",
    cards: [{ recipient_name: '<b>Minh</b>', public_code: 'abc"123' }],
    webBaseUrl: 'https://tourgo.vn',
    hotline: '0867.208.239',
  });

  assert.ok(!html.includes('<script>'), 'H2: must escape <script>');
  assert.ok(!html.includes('<b>Minh</b>'), 'H2: must escape card recipient_name');
  assert.ok(!html.includes('1900-TOURGO'), 'H2: must remove hardcoded 1900-TOURGO');
  assert.ok(!/quý khách/i.test(html), 'H2: must not contain "quý khách"');
  assert.ok(html.includes('0867.208.239'), 'H2: must include unified hotline');
  assert.ok(html.includes('&lt;script&gt;'), 'H2: escaped payload must be present');

  const keyA = cardEmailService.buildCardEmailIdempotencyKey({
    email: 'Guest@TourGo.vn',
    cardIds: ['card2', 'card1'],
    isResend: false,
  });
  const keyB = cardEmailService.buildCardEmailIdempotencyKey({
    email: 'guest@tourgo.vn',
    cardIds: ['card1', 'card2'],
    isResend: false,
  });
  const keyResend = cardEmailService.buildCardEmailIdempotencyKey({
    email: 'guest@tourgo.vn',
    cardIds: ['card1', 'card2'],
    isResend: true,
    retryCount: 1,
  });

  assert.strictEqual(keyA, keyB, 'H3: initial idempotency key must be deterministic regardless of order/case/time');
  assert.notStrictEqual(keyA, keyResend, 'H3: resend idempotency key must differ from initial key');
  console.log('PASS [H2/H3]: card email escaping, brand hotline, and deterministic idempotencyKey verified');
}

function testH4AndH6() {
  assert.strictEqual(typeof otpUtil.generateOTP, 'function', 'H4: generateOTP must exist');
  assert.strictEqual(otpUtil.sendOtpEmail, undefined, 'H4: dead code sendOtpEmail must be removed');
  assert.match(otpUtil.generateOTP(), /^\d{6}$/, 'H4: generateOTP must produce 6 digits');

  // 2026-12-31T18:30:00Z = 2027-01-01 01:30 theo Asia/Ho_Chi_Minh (UTC+7)
  const vnDate = formatDate('2026-12-31T18:30:00.000Z');
  assert.ok(vnDate.includes('2027'), `H6: expected Asia/Ho_Chi_Minh year 2027, got "${vnDate}"`);
  assert.strictEqual(formatMoney(1500000), '1.500.000 đ', 'H6: formatMoney must use space + đ');
  assert.strictEqual(escapeHtml(`<&>"'`), '&lt;&amp;&gt;&quot;&#39;');
  console.log('PASS [H4/H6]: OTP util cleanup, Asia/Ho_Chi_Minh timezone, and money format verified');
}

function testPhase2AAnd2BTemplates() {
  // Subject sanitize: loại \r\n nhưng KHÔNG escapeHtml
  assert.strictEqual(sanitizeSubject('Đặt tour & Ưu đãi\r\nBCC: evil@x.com'), 'Đặt tour & Ưu đãi BCC: evil@x.com');
  assert.strictEqual(isValidEmailAddress('user@tourgo.vn'), true);
  assert.strictEqual(isValidEmailAddress('invalid-email'), false);

  // Phân loại lỗi Resend
  assert.strictEqual(classifyResendError({ statusCode: 429, message: 'rate limit' }), 'transient');
  assert.strictEqual(classifyResendError({ statusCode: 503, message: 'service unavailable' }), 'transient');
  assert.strictEqual(classifyResendError({ statusCode: 429, message: 'daily_quota_exceeded' }), 'permanent');
  assert.strictEqual(classifyResendError({ statusCode: 400, message: 'validation_error' }), 'permanent');

  // sanitizeHref chặn javascript:/data:, cho phép https:/mailto:/tel:
  assert.strictEqual(sanitizeHref('javascript:alert(1)'), '');
  assert.strictEqual(sanitizeHref('data:text/html,<h1>x</h1>'), '');
  assert.strictEqual(sanitizeHref('https://tourgo.vn/tours'), 'https://tourgo.vn/tours');
  assert.strictEqual(sanitizeHref('mailto:support@tourgo.vn'), 'mailto:support@tourgo.vn');

  // Auth OTP template: hiện đủ OTP 6 số, 2 phút, thương hiệu TourGo, có bản text & không còn Tour Booking Platform
  const otpMail = buildWelcomeOtpEmail('Minh <An>', '654321');
  assert.ok(otpMail.html.includes('654321'), 'OTP must appear in HTML');
  assert.ok(otpMail.html.includes('2 phút'), 'Expiry must appear in HTML');
  assert.ok(otpMail.html.includes('TourGo'), 'Brand must be TourGo');
  assert.ok(!otpMail.html.includes('Tour Booking Platform'), 'Old brand must be removed');
  assert.ok(!otpMail.html.includes('<An>'), 'Name must be escaped');
  assert.ok(!otpMail.html.includes('0867.208.239'), 'Must not render hardcoded phone when DB contact is missing');
  assert.ok(!otpMail.html.includes('support@tourgo.vn'), 'Must not render hardcoded email when DB contact is missing');
  assert.ok(!otpMail.html.includes('Nguyễn Văn Cừ'), 'Must not render hardcoded address when DB contact is missing');
  assert.ok(!otpMail.html.includes('Hotline:'), 'Must not render empty Hotline label when phone is missing');
  assert.ok(otpMail.text.includes('654321'), 'OTP must appear in plain text');

  const forgotMail = buildForgotPasswordEmail('112233');
  assert.ok(forgotMail.html.includes('112233') && forgotMail.text.includes('112233'));
  assert.ok(forgotMail.html.includes('2 phút'), 'Forgot password OTP expiry must appear in HTML');

  // Staff invite template: link 1 lần, không chứa mật khẩu
  const inviteMail = buildStaffInviteEmail({
    fullName: 'Lan',
    departmentName: 'Điều hành Tour',
    inviteUrl: 'https://tourgo.vn/admin/set-password?token=abc',
    expiryHours: 48,
  });
  assert.ok(inviteMail.html.includes('https://tourgo.vn/admin/set-password?token=abc'));
  assert.ok(inviteMail.html.includes('48 giờ'));

  // Meeting point compare template
  const mpMail = buildMeetingPointChangeEmail('Huy', {
    tourTitle: 'Hà Giang 3N2Đ',
    oldMeetingPoint: 'Cổng cũ',
    newMeetingPoint: 'Nhà Hát Lớn',
    reason: 'Đường cũ thi công',
  });
  assert.ok(mpMail.html.includes('Nhà Hát Lớn') && mpMail.text.includes('Nhà Hát Lớn'));
  assert.ok(!/quý khách/i.test(mpMail.html));

  // CANCEL_APPROVED sau D-16: cọc 30% nhưng phí hủy 50% -> hoàn 0 đ
  const cancelOverdueMail = customerNotificationTemplates.CANCEL_APPROVED(
    {
      orderId: 'ord1',
      orderCode: 'ORD-001',
      tourName: 'Phú Quốc',
      paidAmount: 3000000,
      refundAmount: 0,
      cancelFeePercent: 50,
      reason: 'Quá hạn thanh toán phần còn lại',
    },
    { full_name: 'Tuấn' }
  );
  assert.ok(cancelOverdueMail.html.includes('0 đ'), 'Must show 0 đ refund');
  assert.ok(cancelOverdueMail.html.includes('50%'), 'Must show 50% cancel fee');
  assert.ok(cancelOverdueMail.text.includes('0 đ'));

  // ORDER_CREATED (đặt cọc 30%), PAYMENT_SUCCESS (xác nhận cọc 30%) và PAYMENT_REMINDER: nêu rõ hạn D-16 và phí hủy quá hạn >= 50% -> hoàn 0 đ
  const depositOrderCreatedMail = customerNotificationTemplates.ORDER_CREATED(
    {
      orderId: 'ord_dep_1',
      orderCode: 'ORD-DEP-01',
      tourName: 'Đà Nẵng 3N2Đ',
      departureDate: '2026-07-25T01:00:00.000Z',
      totalAmount: 10000000,
      paymentType: 'DEPOSIT_30',
      depositAmount: 3000000,
      paymentDeadline: '2026-07-09T16:59:59.999Z',
    },
    { full_name: 'Lan' }
  );
  assert.ok(depositOrderCreatedMail.html.includes('30 phút'), 'ORDER_CREATED must state 30-min hold');
  assert.ok(depositOrderCreatedMail.html.includes('D-16'), 'ORDER_CREATED deposit must mention D-16');
  assert.ok(depositOrderCreatedMail.html.includes('50%') && depositOrderCreatedMail.html.includes('0 đ'));
  assert.ok(!/quý khách/i.test(depositOrderCreatedMail.html));

  const depositPaidMail = customerNotificationTemplates.PAYMENT_SUCCESS(
    {
      orderId: 'ord_dep_1',
      orderCode: 'ORD-DEP-01',
      tourName: 'Đà Nẵng 3N2Đ',
      paidAmount: 3000000,
      paymentType: 'deposit',
      remainingAmount: 7000000,
      paymentDeadline: '2026-07-09T16:59:59.999Z',
      paymentMethod: 'ZALOPAY',
      transactionId: 'zp_12345',
    },
    { full_name: 'Lan' }
  );
  assert.ok(depositPaidMail.html.includes('7.000.000 đ'), 'Deposit PAYMENT_SUCCESS must show remaining 70%');
  assert.ok(depositPaidMail.html.includes('D-16') && depositPaidMail.html.includes('50%') && depositPaidMail.html.includes('0 đ'));
  assert.ok(!/quý khách/i.test(depositPaidMail.html));

  const reminderMail = customerNotificationTemplates.PAYMENT_REMINDER(
    {
      orderId: 'ord_dep_1',
      orderCode: 'ORD-DEP-01',
      tourName: 'Đà Nẵng 3N2Đ',
      remainingAmount: 7000000,
      paymentDeadline: '2026-07-09T16:59:59.999Z',
    },
    { full_name: 'Lan' }
  );
  assert.ok(reminderMail.html.includes('D-16') && reminderMail.html.includes('50%') && reminderMail.html.includes('0 đ'));
  assert.ok(!/quý khách/i.test(reminderMail.html));
  console.log('PASS [2A/2B]: MailCore helpers, Resend error classification, and unified block templates verified');
}

async function run() {
  await testH1NotifyAdminsByPermission();
  testH2AndH3CardEmail();
  testH4AndH6();
  testPhase2AAnd2BTemplates();
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  console.log('✅ All Phase 0 + 2A/2B unit tests passed!');
}

run().catch((err) => {
  console.error('❌ Phase 0 hotfix unit tests failed:', err);
  process.exit(1);
});
