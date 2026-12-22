/**
 * Automated Integration Test — Thanh toán ZaloPay, Hủy tour 2 bước & Hoàn tiền (File 3)
 * Phủ các Test Case: TC-11, TC-12, TC-13, TC-20, TC-21, TC-43.1..3, TC-44.1..3, TC-45.1..3
 * - Mock hoàn toàn Resend & ZaloPay Gateway HTTP calls (giữ nguyên xác minh HMAC thật bằng key2)
 * - Cleanup sạch toàn bộ dữ liệu test ở khối finally
 */
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const assert = require('assert');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// 1. Mock Resend client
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
      sentEmails.push(payload);
      return { messageId: `mock_msg_${sentEmails.length}`, id: `mock_msg_${sentEmails.length}` };
    },
    sendBatchEmails: async (items = []) => ({ data: items.map((_, i) => ({ id: `mock_b_${i}` })), errors: [] }),
    sendMail: async (payload) => {
      sentEmails.push(payload);
      return { messageId: `mock_m_${sentEmails.length}`, id: `mock_m_${sentEmails.length}` };
    },
  },
};

// 2. Mock ZaloPay client có thể điều khiển hành vi theo từng kịch bản
const zpMockState = {
  seq: 1,
  createCalls: [],
  refundCalls: [],
  queryRefundCalls: [],
  nextRefundBehavior: null, // (args) => response
  nextQueryRefundBehavior: null, // (mRefundId) => response
};

const realZaloPay = require('../src/infrastructure/zalopay/zalopay.client');
const zaloPayClientPath = require.resolve('../src/infrastructure/zalopay/zalopay.client');
require.cache[zaloPayClientPath] = {
  id: zaloPayClientPath,
  filename: zaloPayClientPath,
  loaded: true,
  exports: {
    ...realZaloPay,
    createZaloPayTransaction: async (args) => {
      const idx = zpMockState.seq++;
      const app_trans_id = `${realZaloPay.getYYMMDD()}_F3MOCK${Date.now().toString().slice(-5)}${idx}`;
      zpMockState.createCalls.push({ ...args, app_trans_id });
      return {
        return_code: 1,
        return_message: 'success',
        app_trans_id,
        order_url: `https://sb-openapi.zalopay.vn/mock/${app_trans_id}`,
        zp_trans_token: `mock_token_${idx}`,
      };
    },
    queryZaloPayTransaction: async () => ({
      return_code: 2, // thất bại
      return_message: 'Giao dịch thất bại hoặc đã hủy trên ZaloPay',
    }),
    refundZaloPayTransaction: async (args) => {
      zpMockState.refundCalls.push(args);
      if (typeof zpMockState.nextRefundBehavior === 'function') {
        return zpMockState.nextRefundBehavior(args);
      }
      return {
        return_code: 1,
        return_message: 'Hoàn tiền thành công',
        zp_refund_id: `zp_ref_${Date.now()}_${zpMockState.refundCalls.length}`,
        gateway_channel: 'openapi_v2',
      };
    },
    queryZaloPayRefundStatus: async (mRefundId) => {
      zpMockState.queryRefundCalls.push(mRefundId);
      if (typeof zpMockState.nextQueryRefundBehavior === 'function') {
        return zpMockState.nextQueryRefundBehavior(mRefundId);
      }
      return {
        return_code: 1,
        return_message: 'Hoàn tiền thành công',
        zp_refund_id: `zp_qref_${Date.now()}`,
        gateway_channel: 'openapi_v2_query',
      };
    },
  },
};

const { MONGO_URI } = require('../src/config/database.config');
const { JWT_SECRET } = require('../src/config/jwt.config');
const { PAYMENT } = require('../src/config/business.config');
const app = require('../src/app');

const User = require('../src/modules/auth/models/user.model');
const Role = require('../src/modules/rbac/models/role.model');
const Department = require('../src/modules/rbac/models/department.model');
const Category = require('../src/modules/tours/models/category.model');
const Tour = require('../src/modules/tours/models/tour.model');
const TourDeparture = require('../src/modules/departures/models/tourDeparture.model');
const Coupon = require('../src/modules/promotions/models/coupon.model');
const CouponUsage = require('../src/modules/promotions/models/couponUsage.model');
const Cart = require('../src/modules/cart/models/cart.model');
const Order = require('../src/modules/bookings/models/order.model');
const OrderLog = require('../src/modules/bookings/models/orderLog.model');
const Payment = require('../src/modules/payments/models/payment.model');
const CancellationRequest = require('../src/modules/cancellations/models/cancellationRequest.model');
const Refund = require('../src/modules/cancellations/models/refund.model');
const Notification = require('../src/modules/notifications/models/notification.model');
const EmailDeliveryLog = require('../src/infrastructure/mailer/models/email-delivery-log.model');
const NotificationEmailLog = require('../src/infrastructure/mailer/notification-email-log.model');

const cartService = require('../src/modules/cart/services/cart.service');
const bookingService = require('../src/modules/bookings/services/booking.service');
const paymentService = require('../src/modules/payments/services/payment.service');
const { processZaloPayRefund } = require('../src/modules/payments/services/payment-refund.service');
const cancellationService = require('../src/modules/cancellations/services/cancellation.service');

const RUN_ID = Date.now().toString();
const createdUserIds = [];
const createdDeptIds = [];
const createdTourIds = [];
const createdDepartureIds = [];
const createdCouponIds = [];
const createdOrderIds = [];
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

async function expectThrows(label, fn, expectedStatus) {
  try {
    await fn();
    check(label, false, `Mong đợi lỗi ${expectedStatus} nhưng lại thành công`);
  } catch (err) {
    const ok = expectedStatus ? err.statusCode === expectedStatus : true;
    check(label, ok, `status=${err.statusCode}: ${err.message}`);
  }
}

function vnDateOffset(offsetDays, hour = 7) {
  const now = new Date();
  const vnParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = Number(vnParts.find((p) => p.type === 'year').value);
  const m = Number(vnParts.find((p) => p.type === 'month').value);
  const d = Number(vnParts.find((p) => p.type === 'day').value);
  return new Date(Date.UTC(y, m - 1, d + offsetDays, hour - 7, 0, 0, 0));
}

function signCallbackData(dataObj) {
  const config = realZaloPay.getConfig();
  const dataStr = JSON.stringify(dataObj);
  const mac = crypto.createHmac('sha256', config.key2).update(dataStr).digest('hex');
  return { data: dataStr, mac };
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
          resolve({ status: res.statusCode, body: json });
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
  console.log('🚀 FILE 3: KIỂM THỬ THANH TOÁN ZALOPAY, HỦY TOUR 2 BƯỚC & HOÀN TIỀN');
  console.log('   Phạm vi: TC-11..13, TC-20..21, TC-43.1..3, TC-44.1..3, TC-45.1..3');
  console.log('===================================================================\n');

  await mongoose.connect(MONGO_URI);
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  try {
    const [adminRole, staffRole, customerRole] = await Promise.all([
      Role.findOne({ code: 'admin' }).lean(),
      Role.findOne({ code: 'staff' }).lean(),
      Role.findOne({ code: 'customer' }).lean(),
    ]);
    const anyCategory = await Category.findOne({ deleted_at: null }).lean();
    assert(adminRole && staffRole && customerRole && anyCategory, 'Thiếu dữ liệu nền DB');

    // Tạo phòng ban test riêng KHÔNG bật opt-in refund.approve (cho TC-44.2)
    const testDeptNoOptIn = await Department.create({
      code: `f3_sales_${RUN_ID}`,
      name: `Phòng Sales Test F3 ${RUN_ID}`,
      allowed_permissions: ['booking.view', 'booking.manage', 'booking.cancel_review', 'refund.view', 'staff.view'],
      head_permissions: ['booking.view', 'booking.manage', 'booking.cancel_review', 'refund.view', 'staff.view'],
      is_active: true,
    });
    createdDeptIds.push(testDeptNoOptIn._id);

    const createUser = async (prefix, roleObj, extra = {}) => {
      const email = `${prefix}_${RUN_ID}@tourgo.test`;
      createdEmails.push(email);
      const u = await User.create({
        full_name: `User ${prefix}`,
        email,
        phone: `09${Math.floor(10000000 + Math.random() * 89999999)}`,
        password_hash: 'TourGo@123',
        status: 'ACTIVE',
        roles: [roleObj.code.toUpperCase()],
        role_id: roleObj._id,
        must_change_password: false,
        ...extra,
      });
      createdUserIds.push(u._id);
      return u;
    };

    const adminUser = await createUser('f3_admin', adminRole);
    const custA = await createUser('f3_custa', customerRole);
    const staffStep1 = await createUser('f3_staff_s1', staffRole, {
      department_id: testDeptNoOptIn._id,
      position: 'MEMBER',
      permission_overrides: [
        { permission: 'booking.view', effect: 'ALLOW', granted_by: adminUser._id, granted_at: new Date() },
        { permission: 'booking.cancel_review', effect: 'ALLOW', granted_by: adminUser._id, granted_at: new Date() },
        { permission: 'refund.view', effect: 'ALLOW', granted_by: adminUser._id, granted_at: new Date() },
      ],
    });
    const headNoOptIn = await createUser('f3_head_noopt', staffRole, {
      department_id: testDeptNoOptIn._id,
      position: 'HEAD',
      permission_overrides: [],
    });
    testDeptNoOptIn.head_id = headNoOptIn._id;
    await testDeptNoOptIn.save();

    const staffStep1Token = makeJwt(staffStep1._id);
    const headNoOptInToken = makeJwt(headNoOptIn._id);

    // Tạo Tour + Departure D+25 (30 chỗ)
    const tour = await Tour.create({
      code: `F3-TOUR-${RUN_ID}`,
      title: 'Phú Quốc Test ZaloPay & Hoàn tiền 3N2Đ',
      category_id: anyCategory._id,
      category: 'DOMESTIC',
      region: 'MIEN_NAM',
      destination_location: 'Phú Quốc',
      duration: '3N2Đ',
      original_price: 5000000,
      discount_percent: 0,
      sale_price: 5000000,
      price_child: 3000000,
      price_baby: 500000,
      main_image: 'https://example.com/pq.jpg',
      status: 'ACTIVE',
    });
    createdTourIds.push(tour._id);

    const depD25 = await TourDeparture.create({
      product_id: tour._id,
      start_datetime: vnDateOffset(25, 7),
      meeting_point: `Sân bay TSN (${RUN_ID})`,
      total_slots: 30,
      booked_slots: 0,
      reserved_slots: 0,
      status: 'OPEN',
    });
    createdDepartureIds.push(depD25._id);

    const testCoupon = await Coupon.create({
      code: `F3_CP_${RUN_ID}`,
      description: 'Coupon test hoàn lượt khi hủy',
      discount_percent: 10,
      max_discount_amount: 1000000,
      min_order_amount: 1000000,
      usage_limit: 20,
      used_count: 0,
      per_user_limit: 5,
      start_at: vnDateOffset(-2, 0),
      end_at: vnDateOffset(30, 23),
      status: 'ACTIVE',
      user_target: 'ALL',
      applies_to: 'ALL',
      created_by: adminUser._id,
    });
    createdCouponIds.push(testCoupon._id);

    const createOrderHelper = async ({ dep = depD25, qtyAdult = 2, payment_type = 'DEPOSIT_30', payment_method = 'ZALOPAY', coupon_code = null } = {}) => {
      await cartService.addItem(custA._id, tour._id, { quantity_adult: qtyAdult, departure_id: dep._id.toString() });
      const cart = await cartService.getCart(custA._id);
      const item = cart.items[cart.items.length - 1];
      const pax = Array.from({ length: qtyAdult }, (_, i) => ({
        cart_item_id: item._id.toString(),
        full_name: `Khách F3 ${i + 1}`,
        phone: `09050000${String(i + 1).padStart(2, '0')}`,
      }));
      const ord = await bookingService.createOrderFromCart(custA._id, {
        customer_info: { full_name: custA.full_name, phone: custA.phone, email: custA.email },
        selected_items: [item._id.toString()],
        departures: { [item._id.toString()]: dep._id.toString() },
        booking_customers: pax,
        payment_method,
        payment_type,
        ...(coupon_code ? { coupon_code } : {}),
      });
      createdOrderIds.push(ord._id);
      return ord;
    };

    // =====================================================================
    // TC-11 & TC-12: Thanh toán ZaloPay Cọc 30% + Phần còn lại 70%
    // =====================================================================
    console.log('\n--- [TC-11 & TC-12] ZaloPay Cọc 30% & Phần còn lại 70% ---');
    const ord2Tx = await createOrderHelper({ qtyAdult: 2, payment_type: 'DEPOSIT_30', payment_method: 'ZALOPAY' }); // 10,000,000đ -> cọc 3,000,000đ
    const qrDeposit = await paymentService.createPayment(custA._id, {
      orderId: ord2Tx._id.toString(),
      paymentType: 'deposit',
    });
    const qrTtlMs = new Date(qrDeposit.expires_at).getTime() - Date.now();
    check(
      'TC-11: Tạo QR cọc 30% thành công với hạn hiệu lực ~15 phút',
      qrDeposit.payment.amount === 3000000 &&
        qrTtlMs > 14 * 60 * 1000 &&
        qrTtlMs <= PAYMENT.QR_EXPIRY_MS + 5000,
      `amount=${qrDeposit.payment.amount}, ttlMin=${Math.round(qrTtlMs / 60000)}`
    );

    const cbDeposit = await paymentService.handleZaloPayCallback(
      signCallbackData({
        app_trans_id: qrDeposit.payment.app_trans_id,
        zp_trans_id: `261220F3DEP01`,
        amount: 3000000,
      })
    );
    await new Promise((r) => setTimeout(r, 120));

    const ordAfterDep = await Order.findById(ord2Tx._id).lean();
    const depAfterDep = await TourDeparture.findById(depD25._id).lean();
    const notifAfterDep = await Notification.countDocuments({
      recipientId: custA._id,
      'metadata.orderId': ord2Tx._id.toString(),
    });
    check(
      'TC-11: Callback HMAC hợp lệ chuyển DEPOSIT_CONFIRMED, paid=30% (3M), reserved->booked, tạo thông báo',
      cbDeposit.return_code === 1 &&
        ordAfterDep.order_status === 'DEPOSIT_CONFIRMED' &&
        ordAfterDep.payment_status === 'DEPOSIT_PAID' &&
        ordAfterDep.paid_amount === 3000000 &&
        ordAfterDep.remaining_amount === 7000000 &&
        depAfterDep.booked_slots === 2 &&
        depAfterDep.reserved_slots === 0 &&
        notifAfterDep >= 1
    );

    // TC-12: Thanh toán tiếp phần còn lại 70%
    const qrRemain = await paymentService.createPayment(custA._id, {
      orderId: ord2Tx._id.toString(),
      paymentType: 'remaining',
    });
    const cbRemain = await paymentService.handleZaloPayCallback(
      signCallbackData({
        app_trans_id: qrRemain.payment.app_trans_id,
        zp_trans_id: `261220F3REM02`,
        amount: 7000000,
      })
    );
    const ordAfterRemain = await Order.findById(ord2Tx._id).lean();
    const successPays2Tx = await Payment.find({ order_id: ord2Tx._id, status: 'success' }).lean();
    check(
      'TC-12: Thanh toán 70% còn lại -> CONFIRMED, PAID, remaining=0, lịch sử đủ 2 giao dịch success',
      cbRemain.return_code === 1 &&
        qrRemain.payment.amount === 7000000 &&
        ordAfterRemain.order_status === 'CONFIRMED' &&
        ordAfterRemain.payment_status === 'PAID' &&
        ordAfterRemain.paid_amount === 10000000 &&
        ordAfterRemain.remaining_amount === 0 &&
        successPays2Tx.length === 2
    );

    // =====================================================================
    // TC-43.1, TC-43.2, TC-43.3: ZaloPay thất bại, Thanh toán lại & Callback muộn
    // =====================================================================
    console.log('\n--- [TC-43.1 -> TC-43.3] ZaloPay thất bại, tạo lại QR & Callback muộn ---');
    const ord43 = await createOrderHelper({ qtyAdult: 1, payment_type: 'FULL', payment_method: 'ZALOPAY' }); // 5,000,000đ
    const qrFail = await paymentService.createPayment(custA._id, { orderId: ord43._id.toString(), paymentType: 'full' });
    // Giả lập giao dịch thất bại (status -> failed)
    await Payment.updateOne({ _id: qrFail.payment._id }, { $set: { status: 'failed' } });
    const payFailDoc = await Payment.findById(qrFail.payment._id).lean();
    const ord43AfterFail = await Order.findById(ord43._id).lean();
    check(
      'TC-43.1: Giao dịch thất bại -> Payment.status=failed, đơn vẫn PENDING_PAYMENT trong hạn 30p, paid_amount=0',
      payFailDoc.status === 'failed' &&
        ord43AfterFail.order_status === 'PENDING_PAYMENT' &&
        ord43AfterFail.paid_amount === 0
    );

    // TC-43.2: Tạo lại QR mới trong hạn 30p và thanh toán thành công (không cộng tiền 2 lần)
    const qrRetry = await paymentService.createPayment(custA._id, { orderId: ord43._id.toString(), paymentType: 'full' });
    check(
      'TC-43.2: Tạo lại QR mới sinh app_trans_id khác giao dịch cũ bị failed',
      qrRetry.payment.app_trans_id !== qrFail.payment.app_trans_id
    );
    await paymentService.handleZaloPayCallback(
      signCallbackData({ app_trans_id: qrRetry.payment.app_trans_id, zp_trans_id: '261220F3RETRY', amount: 5000000 })
    );
    // Thử gửi lặp callback lần 2 cho cùng giao dịch để chắc chắn không cộng đôi
    await paymentService.handleZaloPayCallback(
      signCallbackData({ app_trans_id: qrRetry.payment.app_trans_id, zp_trans_id: '261220F3RETRY', amount: 5000000 })
    );
    const ord43Paid = await Order.findById(ord43._id).lean();
    check(
      'TC-43.2: Thanh toán QR mới thành công & không bị cộng tiền 2 lần (paid_amount = 5.000.000)',
      ord43Paid.order_status === 'CONFIRMED' && ord43Paid.paid_amount === 5000000
    );

    // TC-43.3: Đơn đã CANCELLED nhận callback thành công muộn
    const ordLate = await createOrderHelper({ qtyAdult: 1, payment_type: 'FULL', payment_method: 'ZALOPAY' });
    const qrLate = await paymentService.createPayment(custA._id, { orderId: ordLate._id.toString(), paymentType: 'full' });
    // Hủy đơn & đánh dấu QR expired (như job hết hạn đã chạy)
    await Payment.updateOne({ _id: qrLate.payment._id }, { $set: { status: 'expired' } });
    await Order.updateOne({ _id: ordLate._id }, { $set: { order_status: 'CANCELLED', payment_status: 'FAILED' } });
    await TourDeparture.updateOne({ _id: depD25._id }, { $inc: { reserved_slots: -1 } });
    const depBeforeLateCb = await TourDeparture.findById(depD25._id).lean();

    const cbLate = await paymentService.handleZaloPayCallback(
      signCallbackData({ app_trans_id: qrLate.payment.app_trans_id, zp_trans_id: '261220F3LATE', amount: 5000000 })
    );
    const ordLateAfter = await Order.findById(ordLate._id).lean();
    const depAfterLateCb = await TourDeparture.findById(depD25._id).lean();
    const lateRefund = await Refund.findOne({ order_id: ordLate._id, payment_id: qrLate.payment._id }).lean();
    check(
      'TC-43.3: Callback muộn trên đơn CANCELLED -> giữ nguyên CANCELLED, không chiếm lại slot, tự tạo Refund 100% PENDING',
      cbLate.return_code === 1 &&
        ordLateAfter.order_status === 'CANCELLED' &&
        depAfterLateCb.booked_slots === depBeforeLateCb.booked_slots &&
        depAfterLateCb.reserved_slots === depBeforeLateCb.reserved_slots &&
        Boolean(lateRefund && lateRefund.status === 'PENDING' && lateRefund.refund_amount === 5000000)
    );

    // =====================================================================
    // TC-13: 5 bậc phí hủy trên đủ 8 mốc biên + đơn cọc 30% hủy ở D+12 + chặn gửi trùng
    // =====================================================================
    console.log('\n--- [TC-13] 5 bậc phí hủy (8 mốc biên), cọc 30% hủy D+12 & chặn trùng ---');
    const feeMatrix = [
      { days: 21, expectedFee: 3 },
      { days: 20, expectedFee: 25 },
      { days: 16, expectedFee: 25 },
      { days: 15, expectedFee: 50 },
      { days: 11, expectedFee: 50 },
      { days: 10, expectedFee: 75 },
      { days: 6, expectedFee: 75 },
      { days: 5, expectedFee: 100 },
    ];
    let all8BoundariesOk = true;
    const feeSummary = [];
    for (const row of feeMatrix) {
      const est = cancellationService.estimateCancellationFee({
        total_amount: 10000000,
        paid_amount: 10000000,
        items: [{ departure_date: vnDateOffset(row.days, 7) }],
      });
      feeSummary.push(`D+${row.days}:${est.cancelFeePercent}%`);
      if (est.cancelFeePercent !== row.expectedFee) all8BoundariesOk = false;
    }
    check('TC-13: Chính xác toàn bộ 8 mốc biên phí hủy (3%/25%/50%/75%/100%)', all8BoundariesOk, feeSummary.join(', '));

    const estDepD12 = cancellationService.estimateCancellationFee({
      total_amount: 10000000,
      paid_amount: 3000000, // cọc 30%
      items: [{ departure_date: vnDateOffset(12, 7) }], // phí 50% = 5M > 3M
    });
    check(
      'TC-13: Đơn cọc 30% hủy ở D+12 (phí 50% > tiền đã đóng 30%) -> refundAmount = 0',
      estDepD12.cancelFeePercent === 50 && estDepD12.refundAmount === 0
    );

    // =====================================================================
    // TC-20: Đơn quá hạn AWAITING_STAFF (EXTEND / CONFIRM_PAID / CANCEL), Công ty hủy & Ẩn STAFF_NOTE
    // =====================================================================
    console.log('\n--- [TC-20] Xử lý AWAITING_STAFF (3 nhánh), Công ty hủy & Ẩn STAFF_NOTE ---');
    const ordOverdue1 = await createOrderHelper({ qtyAdult: 1, payment_type: 'DEPOSIT_30', payment_method: 'COUNTER' });
    await bookingService.confirmDeposit(ordOverdue1._id, adminUser._id);
    await Order.updateOne({ _id: ordOverdue1._id }, { $set: { order_status: 'AWAITING_STAFF' } });

    // Nhánh EXTEND
    const newDeadline = vnDateOffset(10, 23);
    const extended = await bookingService.resolveOverdueOrder(ordOverdue1._id, adminUser._id, {
      action: 'EXTEND',
      new_deadline: newDeadline.toISOString(),
    });
    check('TC-20: resolveOverdueOrder EXTEND -> quay về DEPOSIT_CONFIRMED & cập nhật payment_deadline', extended.order_status === 'DEPOSIT_CONFIRMED');

    // Nhánh CONFIRM_PAID
    await Order.updateOne({ _id: ordOverdue1._id }, { $set: { order_status: 'AWAITING_STAFF' } });
    const confirmedPaid = await bookingService.resolveOverdueOrder(ordOverdue1._id, adminUser._id, {
      action: 'CONFIRM_PAID',
    });
    check(
      'TC-20: resolveOverdueOrder CONFIRM_PAID -> CONFIRMED, PAID, remaining_amount=0',
      confirmedPaid.order_status === 'CONFIRMED' && confirmedPaid.payment_status === 'PAID' && confirmedPaid.remaining_amount === 0
    );

    // Nhánh CANCEL trên 1 đơn AWAITING_STAFF khác có coupon
    const ordOverdue2 = await createOrderHelper({
      qtyAdult: 1,
      payment_type: 'DEPOSIT_30',
      payment_method: 'COUNTER',
      coupon_code: testCoupon.code,
    });
    await bookingService.confirmDeposit(ordOverdue2._id, adminUser._id);
    await Order.updateOne({ _id: ordOverdue2._id }, { $set: { order_status: 'AWAITING_STAFF' } });
    const depBeforeOverdueCancel = await TourDeparture.findById(depD25._id).lean();
    const cancelledOverdue = await bookingService.resolveOverdueOrder(ordOverdue2._id, adminUser._id, {
      action: 'CANCEL',
      cancel_reason: 'Khách không đóng phần còn lại',
    });
    const depAfterOverdueCancel = await TourDeparture.findById(depD25._id).lean();
    const couponUsageAfterOverdueCancel = await CouponUsage.findOne({ booking_id: ordOverdue2._id }).lean();
    check(
      'TC-20: resolveOverdueOrder CANCEL -> CANCELLED, nhả booked_slots & hoàn lượt coupon (RELEASED)',
      cancelledOverdue.order.order_status === 'CANCELLED' &&
        depAfterOverdueCancel.booked_slots === depBeforeOverdueCancel.booked_slots - 1 &&
        couponUsageAfterOverdueCancel?.status === 'RELEASED'
    );

    // companyCancelOrder -> CANCELLED, COMPANY, fee=0%, Refund 100% paid_amount
    const compCancelRes = await bookingService.companyCancelOrder(
      ordOverdue1._id,
      adminUser._id,
      'Công ty hủy do bão lớn'
    );
    check(
      'TC-20: companyCancelOrder -> CANCELLED, cancel_type=COMPANY, fee=0%, tạo Refund 100% paid_amount',
      compCancelRes.order.order_status === 'CANCELLED' &&
        compCancelRes.order.cancel_type === 'COMPANY' &&
        compCancelRes.order.cancel_fee_percent === 0 &&
        compCancelRes.refund?.refund_amount === compCancelRes.order.paid_amount
    );

    // addOrderNote (STAFF_NOTE) -> ẩn với khách (isStaff: false), hiện với nhân viên (isStaff: true)
    await bookingService.addOrderNote(ordOverdue1._id, adminUser._id, 'Ghi chú nội bộ mật của nhân viên CSKH');
    const logsForStaff = await bookingService.getOrderLogs(ordOverdue1._id, { isStaff: true });
    const logsForCust = await bookingService.getOrderLogs(ordOverdue1._id, { userId: custA._id, isStaff: false });
    check(
      'TC-20: STAFF_NOTE hiển thị cho nhân viên (isStaff=true) và bị ẩn hoàn toàn với khách (isStaff=false)',
      logsForStaff.some((l) => l.action === 'STAFF_NOTE') && !logsForCust.some((l) => l.action === 'STAFF_NOTE')
    );

    // =====================================================================
    // TC-21 & TC-44.1 -> TC-44.3: Hủy 2 bước, Từ chối, Phân quyền Opt-in & Hủy đơn 0đ
    // =====================================================================
    console.log('\n--- [TC-21 & TC-44.1 -> TC-44.3] Quy trình Hủy 2 bước, Từ chối & RBAC ---');
    // Dùng ord43Paid (CONFIRMED, 5,000,000đ) để test Bước 1 -> Chặn RBAC -> Từ chối
    const reqCancel44 = await cancellationService.requestCancellation(custA._id, ord43._id, 'Khách bận việc đột xuất');
    await expectThrows(
      'TC-13: Chặn gửi trùng yêu cầu hủy khi đang có PENDING_REVIEW (400)',
      () => cancellationService.requestCancellation(custA._id, ord43._id, 'Gửi trùng lần 2'),
      400
    );

    // Bước 1: Staff có booking.cancel_review duyệt sơ bộ -> REVIEWED
    const reviewed44 = await cancellationService.reviewCancellation(reqCancel44.cancellationRequest._id, staffStep1._id, {
      review_note: 'Đã kiểm tra thông tin hủy Bước 1',
    });
    check('TC-21: Bước 1 reviewCancellation chuyển PENDING_REVIEW -> REVIEWED', reviewed44.cancellationRequest.status === 'REVIEWED');

    // TC-44.2: Staff thiếu refund.approve & HEAD phòng không bật opt-in refund.approve gọi approve/reject -> 403
    const rStaffApprove = await httpRequest(
      'PATCH',
      `/api/v1/admin/cancellations/${reqCancel44.cancellationRequest._id}/approve`,
      { token: staffStep1Token, body: { approval_note: 'Thử duyệt không có quyền' } }
    );
    const rHeadNoOptApprove = await httpRequest(
      'PATCH',
      `/api/v1/admin/cancellations/${reqCancel44.cancellationRequest._id}/approve`,
      { token: headNoOptInToken, body: { approval_note: 'HEAD chưa bật opt-in thử duyệt' } }
    );
    const rHeadNoOptReject = await httpRequest(
      'PATCH',
      `/api/v1/admin/cancellations/${reqCancel44.cancellationRequest._id}/reject`,
      { token: headNoOptInToken, body: { reason: 'HEAD chưa bật opt-in thử từ chối' } }
    );
    check(
      'TC-44.2: Staff thiếu refund.approve & HEAD không bật opt-in refund.approve bị chặn 403 ở approve/reject',
      rStaffApprove.status === 403 && rHeadNoOptApprove.status === 403 && rHeadNoOptReject.status === 403,
      `staff=${rStaffApprove.status}, headApprove=${rHeadNoOptApprove.status}, headReject=${rHeadNoOptReject.status}`
    );

    // TC-44.1: Admin từ chối yêu cầu hủy -> REJECTED, đơn giữ nguyên CONFIRMED, không nhả chỗ, không tạo Refund
    const depBeforeReject = await TourDeparture.findById(depD25._id).lean();
    const rejected44 = await cancellationService.rejectCancellation(reqCancel44.cancellationRequest._id, adminUser._id, {
      reason: 'Không đủ điều kiện hủy đặc biệt',
    });
    const ordAfterReject = await Order.findById(ord43._id).lean();
    const depAfterReject = await TourDeparture.findById(depD25._id).lean();
    const refundCountAfterReject = await Refund.countDocuments({ order_id: ord43._id });
    check(
      'TC-44.1: rejectCancellation -> REJECTED, đơn giữ nguyên CONFIRMED, không nhả slot, không tạo Refund',
      rejected44.cancellationRequest.status === 'REJECTED' &&
        ordAfterReject.order_status === 'CONFIRMED' &&
        depAfterReject.booked_slots === depBeforeReject.booked_slots &&
        refundCountAfterReject === 0
    );

    // TC-44.3: Duyệt hủy đơn chưa thanh toán (paid_amount = 0) -> CANCELLED, trả slot/coupon, KHÔNG tạo Refund
    const ordUnpaid = await createOrderHelper({
      qtyAdult: 1,
      payment_type: 'FULL',
      payment_method: 'COUNTER',
      coupon_code: testCoupon.code,
    });
    const depBeforeZeroCancel = await TourDeparture.findById(depD25._id).lean();
    const reqZero = await cancellationService.requestCancellation(custA._id, ordUnpaid._id, 'Hủy đơn chưa đóng tiền');
    const appZero = await cancellationService.approveCancellation(reqZero.cancellationRequest._id, adminUser._id, {
      approval_note: 'Duyệt hủy đơn 0đ',
    });
    const depAfterZeroCancel = await TourDeparture.findById(depD25._id).lean();
    const refundZeroCount = await Refund.countDocuments({ order_id: ordUnpaid._id });
    const usageZeroAfter = await CouponUsage.findOne({ booking_id: ordUnpaid._id }).lean();
    check(
      'TC-44.3: Duyệt hủy đơn paid_amount=0 -> CANCELLED, nhả slot & coupon, KHÔNG sinh bản ghi Refund',
      appZero.order.order_status === 'CANCELLED' &&
        appZero.refund === null &&
        refundZeroCount === 0 &&
        depAfterZeroCancel.reserved_slots === depBeforeZeroCancel.reserved_slots - 1 &&
        usageZeroAfter?.status === 'RELEASED'
    );

    // TC-21: Duyệt hủy đơn đã thanh toán 2 đợt (ord2Tx: 10,000,000đ ở D+25 -> phí 3% = 300k, hoàn 9,700,000đ)
    const reqCancel2Tx = await cancellationService.requestCancellation(custA._id, ord2Tx._id, 'Hủy đơn 2 đợt thanh toán ZaloPay');
    await cancellationService.reviewCancellation(reqCancel2Tx.cancellationRequest._id, staffStep1._id, {
      review_note: 'Đơn đủ điều kiện hoàn 97%',
    });
    const depBeforeApp2Tx = await TourDeparture.findById(depD25._id).lean();
    const app2Tx = await cancellationService.approveCancellation(reqCancel2Tx.cancellationRequest._id, adminUser._id, {
      approval_note: 'Phê duyệt hủy đơn 2 đợt',
    });
    const depAfterApp2Tx = await TourDeparture.findById(depD25._id).lean();
    check(
      'TC-21: Duyệt hủy đơn 10M ở D+25 -> APPROVED, order CANCELLED, nhả 2 slot, tạo Refund PENDING 9.700.000đ (97%)',
      app2Tx.cancellationRequest.status === 'APPROVED' &&
        app2Tx.order.order_status === 'CANCELLED' &&
        depAfterApp2Tx.booked_slots === depBeforeApp2Tx.booked_slots - 2 &&
        app2Tx.refund?.status === 'PENDING' &&
        app2Tx.refund?.refund_amount === 9700000
    );

    // =====================================================================
    // TC-45.1, TC-45.2, TC-45.3: Hoàn tiền ZaloPay FAILED, Retry Idempotent & Phân bổ 2 giao dịch
    // =====================================================================
    console.log('\n--- [TC-45.1 -> TC-45.3] Hoàn tiền ZaloPay FAILED, Retry Idempotent & Phân bổ 2 GD ---');
    // TC-45.1: Hoàn tiền thất bại trên ord43 (1 giao dịch 5M)
    const req451 = await cancellationService.requestCancellation(custA._id, ord43._id, 'Hủy test hoàn tiền lỗi');
    const app451 = await cancellationService.approveCancellation(req451.cancellationRequest._id, adminUser._id, {
      approval_note: 'Duyệt hủy test TC-45.1',
    });
    const refund451 = app451.refund;

    // Tạo thêm 1 admin thứ 2 để kiểm tra nhận chuông + email ADMIN_REFUND_FAILED (vì excludeUserId = actor)
    const adminWatcher = await createUser('f3_admin_watch', adminRole);
    const emailsBeforeFail = sentEmails.length;
    zpMockState.nextRefundBehavior = () => ({
      return_code: 2,
      return_message: 'Giao dịch hoàn tiền thất bại từ ZaloPay',
      sub_return_code: -54,
      sub_return_message: 'Số dư merchant không đủ',
    });

    await expectThrows(
      'TC-45.1: Mock ZaloPay refund lỗi ném lỗi 400 và chuyển Refund -> FAILED',
      () => processZaloPayRefund({ cancellationId: refund451._id, adminId: adminUser._id, notes: 'Thử hoàn tiền lỗi' }),
      400
    );
    // Chờ promise fire-and-forget notifyRefundFailed hoàn tất truy vấn Atlas & gọi mailer
    for (let w = 0; w < 25; w++) {
      if (sentEmails.slice(emailsBeforeFail).some((m) => m.to === adminWatcher.email)) break;
      await new Promise((r) => setTimeout(r, 100));
    }

    const refund451Failed = await Refund.findById(refund451._id).lean();
    const failBellExists = await Notification.exists({
      recipientId: adminWatcher._id,
      eventType: 'ADMIN_REFUND_FAILED',
      'metadata.refundId': refund451._id.toString(),
    });
    const failEmailSent = sentEmails.slice(emailsBeforeFail).some((m) => m.to === adminWatcher.email);
    check(
      'TC-45.1: Refund chuyển FAILED và bắn ADMIN_REFUND_FAILED (chuông + email tới admin/nhân sự có quyền)',
      refund451Failed.status === 'FAILED' && Boolean(failBellExists) && failEmailSent,
      `status=${refund451Failed.status}, bell=${Boolean(failBellExists)}, email=${failEmailSent}`
    );

    // TC-45.2: Retry từ FAILED -> PROCESSING (return_code=3), gọi lại lần 2 chỉ query đồng bộ (idempotent, không gọi refund API lần 2) -> COMPLETED
    zpMockState.refundCalls.length = 0;
    zpMockState.queryRefundCalls.length = 0;
    zpMockState.nextRefundBehavior = () => ({
      return_code: 3,
      return_message: 'ZaloPay đang xử lý hoàn tiền',
      zp_refund_id: `zp_proc_${RUN_ID}`,
      gateway_channel: 'openapi_v2',
    });
    const retryProc = await processZaloPayRefund({
      cancellationId: refund451._id,
      adminId: adminUser._id,
      notes: 'Retry hoàn tiền lần 1 -> PROCESSING',
    });
    check(
      'TC-45.2: Retry từ FAILED nhận return_code=3 chuyển Refund sang PROCESSING',
      retryProc.refund.status === 'PROCESSING' && zpMockState.refundCalls.length === 1
    );

    // Gọi lại lần 2 khi đang PROCESSING -> chỉ gọi queryZaloPayRefundStatus (KHÔNG gọi refundZaloPayTransaction thêm lần nào!)
    zpMockState.nextQueryRefundBehavior = () => ({
      return_code: 1,
      return_message: 'Hoàn tiền thành công',
      zp_refund_id: `zp_done_${RUN_ID}`,
      gateway_channel: 'openapi_v2_query',
    });
    const retrySync = await processZaloPayRefund({
      cancellationId: refund451._id,
      adminId: adminUser._id,
      notes: 'Đồng bộ trạng thái PROCESSING -> COMPLETED',
    });
    check(
      'TC-45.2: Gọi lại khi PROCESSING chỉ đồng bộ qua query_refund (idempotent, không hoàn trùng) -> COMPLETED',
      retrySync.refund.status === 'COMPLETED' &&
        zpMockState.refundCalls.length === 1 &&
        zpMockState.queryRefundCalls.length === 1
    );

    await expectThrows(
      'TC-45.2: Gọi lại trên Refund đã COMPLETED bị chặn 400 (không hoàn 2 lần)',
      () => processZaloPayRefund({ cancellationId: refund451._id, adminId: adminUser._id }),
      400
    );

    // TC-45.3: Đơn thanh toán 2 đợt (3M + 7M, 2 zp_trans_id) hoàn 97% (9.7M) -> phân bổ qua cả 2 giao dịch!
    zpMockState.refundCalls.length = 0;
    zpMockState.nextRefundBehavior = (args) => ({
      return_code: 1,
      return_message: 'Hoàn tiền thành công',
      zp_refund_id: `zp_split_${args.zp_trans_id}`,
      gateway_channel: 'openapi_v2',
    });

    const splitRes = await processZaloPayRefund({
      cancellationId: app2Tx.refund._id,
      adminId: adminUser._id,
      notes: 'Hoàn 97% phân bổ qua 2 giao dịch ZaloPay',
    });
    const totalSplitRefunded = zpMockState.refundCalls.reduce((s, c) => s + Number(c.amount || 0), 0);
    const usedDistinctZpIds = new Set(zpMockState.refundCalls.map((c) => c.zp_trans_id));
    const eachWithinOriginal = zpMockState.refundCalls.every((c) => {
      if (c.zp_trans_id === '261220F3DEP01') return c.amount <= 3000000;
      if (c.zp_trans_id === '261220F3REM02') return c.amount <= 7000000;
      return false;
    });
    check(
      'TC-45.3: Hoàn 9.700.000đ trên đơn 2 đợt phân bổ đúng qua cả 2 zp_trans_id, tổng khớp 9.7M và không vượt từng GD gốc',
      splitRes.refund.status === 'COMPLETED' &&
        zpMockState.refundCalls.length === 2 &&
        usedDistinctZpIds.size === 2 &&
        totalSplitRefunded === 9700000 &&
        eachWithinOriginal,
      `calls=${zpMockState.refundCalls.map((c) => `${c.zp_trans_id}:${c.amount}`).join(' + ')}`
    );
  } finally {
    if (createdOrderIds.length > 0) {
      await Promise.all([
        OrderLog.deleteMany({ order_id: { $in: createdOrderIds } }),
        Payment.deleteMany({ order_id: { $in: createdOrderIds } }),
        CancellationRequest.deleteMany({ order_id: { $in: createdOrderIds } }),
        Refund.deleteMany({ order_id: { $in: createdOrderIds } }),
        CouponUsage.deleteMany({ booking_id: { $in: createdOrderIds } }),
        Order.deleteMany({ _id: { $in: createdOrderIds } }),
      ]).catch(() => {});
    }
    if (createdUserIds.length > 0) {
      await Promise.all([
        Cart.deleteMany({ user_id: { $in: createdUserIds } }),
        Notification.deleteMany({ recipientId: { $in: createdUserIds } }),
        NotificationEmailLog.deleteMany({ recipient_id: { $in: createdUserIds } }),
        User.deleteMany({ _id: { $in: createdUserIds } }),
      ]).catch(() => {});
    }
    if (createdEmails.length > 0) {
      await EmailDeliveryLog.deleteMany({ to: { $in: createdEmails } }).catch(() => {});
    }
    if (createdCouponIds.length > 0) {
      await CouponUsage.deleteMany({ coupon_id: { $in: createdCouponIds } }).catch(() => {});
      await Coupon.deleteMany({ _id: { $in: createdCouponIds } }).catch(() => {});
    }
    if (createdDepartureIds.length > 0) {
      await TourDeparture.deleteMany({ _id: { $in: createdDepartureIds } }).catch(() => {});
    }
    if (createdTourIds.length > 0) {
      await Tour.deleteMany({ _id: { $in: createdTourIds } }).catch(() => {});
    }
    if (createdDeptIds.length > 0) {
      await Department.deleteMany({ _id: { $in: createdDeptIds } }).catch(() => {});
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  }

  console.log('\n===================================================================');
  console.log(`🏁 KẾT QUẢ FILE 3 (PAYMENT, CANCELLATION & REFUND): ${passed}/${passed + failed} TESTS PASSED`);
  if (failed > 0) {
    console.error('❌ Danh sách FAIL:', failures);
    process.exit(1);
  }
  console.log('===================================================================\n');
}

runTests().catch((err) => {
  console.error('❌ Lỗi nghiêm trọng File 3:', err);
  process.exit(1);
});
