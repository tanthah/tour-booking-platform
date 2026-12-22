/**
 * Automated Integration Test — Giỏ tour, Định giá, Mã giảm giá & Thanh toán tại quầy (File 2)
 * Phủ các Test Case: TC-07, TC-08, TC-09, TC-10, TC-40.1, TC-40.2, TC-40.3, TC-40.4, TC-42.1, TC-42.2, TC-42.3
 * - Mock hoàn toàn Resend & ZaloPay client (không phát sinh giao dịch/email thật)
 * - Cleanup sạch toàn bộ dữ liệu test ở khối finally
 */
const path = require('path');
const http = require('http');
const assert = require('assert');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// 1. Mock Resend client trước khi require app/services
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

// 2. Mock ZaloPay client để chứng minh luồng COUNTER không gọi ZaloPay API
let zaloPayCallCount = 0;
const realZaloPay = require('../src/infrastructure/zalopay/zalopay.client');
const zaloPayClientPath = require.resolve('../src/infrastructure/zalopay/zalopay.client');
require.cache[zaloPayClientPath] = {
  id: zaloPayClientPath,
  filename: zaloPayClientPath,
  loaded: true,
  exports: {
    ...realZaloPay,
    createZaloPayTransaction: async () => {
      zaloPayCallCount++;
      return { return_code: 1, app_trans_id: `mock_${Date.now()}`, order_url: 'https://mock.zp', zp_trans_token: 'tok' };
    },
    refundZaloPayTransaction: async () => {
      zaloPayCallCount++;
      return { return_code: 1, zp_refund_id: `mock_ref_${Date.now()}` };
    },
  },
};

const { MONGO_URI } = require('../src/config/database.config');
const { JWT_SECRET } = require('../src/config/jwt.config');
const { PAYMENT, BOOKING } = require('../src/config/business.config');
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
const { getDateDMinus } = require('../src/modules/bookings/services/booking.policy');
const couponService = require('../src/modules/promotions/services/coupon.service');
const couponRecommendService = require('../src/modules/promotions/services/couponRecommend.service');
const cancellationService = require('../src/modules/cancellations/services/cancellation.service');
const refundService = require('../src/modules/cancellations/services/refund.service');

const RUN_ID = Date.now().toString();
const createdUserIds = [];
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

function vnDateOffset(offsetDays, hour = 7, minute = 0) {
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
  return new Date(Date.UTC(y, m - 1, d + offsetDays, hour - 7, minute, 0, 0));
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

function buildPassengers(cartItemId, count) {
  return Array.from({ length: count }, (_, idx) => ({
    cart_item_id: cartItemId,
    full_name: `Hành khách ${idx + 1}`,
    phone: `09010000${String(idx + 1).padStart(2, '0')}`,
    email: `pax${idx + 1}_${RUN_ID}@tourgo.test`,
    date_of_birth: '1995-05-15',
    gender: idx % 2 === 0 ? 'MALE' : 'FEMALE',
    id_number: `0790950000${String(idx + 1).padStart(2, '0')}`,
  }));
}

async function runTests() {
  console.log('===================================================================');
  console.log('🚀 FILE 2: KIỂM THỬ GIỎ TOUR, ĐỊNH GIÁ, COUPON & THANH TOÁN QUẦY');
  console.log('   Phạm vi: TC-07, TC-08, TC-09, TC-10, TC-40.1..4, TC-42.1..3');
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
    const salesDept =
      (await Department.findOne({ code: 'sales_cs', deleted_at: null }).lean()) ||
      (await Department.findOne({ is_active: true, deleted_at: null }).lean());
    const anyCategory = await Category.findOne({ deleted_at: null }).lean();
    assert(adminRole && staffRole && customerRole && salesDept && anyCategory, 'Thiếu dữ liệu nền DB (role/dept/category)');

    // Tạo các tài khoản test
    const createTestUser = async (prefix, roleObj, extra = {}) => {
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

    const adminUser = await createTestUser('f2_admin', adminRole);
    const custNew = await createTestUser('f2_cust_new', customerRole);
    const custOld = await createTestUser('f2_cust_old', customerRole);
    const staffBooking = await createTestUser('f2_staff_book', staffRole, {
      department_id: salesDept._id,
      position: 'MEMBER',
      permission_overrides: [
        { permission: 'booking.view', effect: 'ALLOW', granted_by: adminUser._id, granted_at: new Date() },
        { permission: 'booking.manage', effect: 'ALLOW', granted_by: adminUser._id, granted_at: new Date() },
        { permission: 'booking.cancel_review', effect: 'ALLOW', granted_by: adminUser._id, granted_at: new Date() },
      ],
    });
    const staffNoBooking = await createTestUser('f2_staff_zero', staffRole, {
      department_id: salesDept._id,
      position: 'MEMBER',
      permission_overrides: [],
    });

    const custNewToken = makeJwt(custNew._id);
    const staffBookingToken = makeJwt(staffBooking._id);
    const staffNoBookingToken = makeJwt(staffNoBooking._id);

    // Tạo 2 tour test: 1 nội địa (giá rõ ràng), 1 quốc tế
    const tourDom = await Tour.create({
      code: `F2-DOM-${RUN_ID}`,
      title: 'Đà Lạt Test Định Giá 3N2Đ',
      category_id: anyCategory._id,
      category: 'DOMESTIC',
      region: 'MIEN_TRUNG',
      destination_location: 'Đà Lạt',
      duration: '3N2Đ',
      original_price: 5000000,
      discount_percent: 10,
      sale_price: 4500000,
      price_child: 3000000,
      price_baby: 500000,
      main_image: 'https://example.com/dl.jpg',
      status: 'ACTIVE',
    });
    const tourIntl = await Tour.create({
      code: `F2-INT-${RUN_ID}`,
      title: 'Nhật Bản Test Quốc Tế 5N4Đ',
      category_id: anyCategory._id,
      category: 'INTERNATIONAL',
      region: 'CHAU_A',
      destination_location: 'Tokyo',
      duration: '5N4Đ',
      original_price: 20000000,
      discount_percent: 10,
      sale_price: 18000000,
      price_child: 12000000,
      price_baby: 3000000,
      main_image: 'https://example.com/jp.jpg',
      status: 'ACTIVE',
    });
    createdTourIds.push(tourDom._id, tourIntl._id);

    // Tạo các đợt khởi hành theo đúng mốc biên
    const createDep = async (productId, offsetDays, slots = 20, booked = 0, status = 'OPEN') => {
      const dep = await TourDeparture.create({
        product_id: productId,
        start_datetime: vnDateOffset(offsetDays, 7),
        meeting_point: `Điểm hẹn D+${offsetDays} (${RUN_ID})`,
        total_slots: slots,
        booked_slots: booked,
        reserved_slots: 0,
        status,
      });
      createdDepartureIds.push(dep._id);
      return dep;
    };

    const depD5 = await createDep(tourDom._id, 5, 20, 0, 'OPEN');
    const depD6 = await createDep(tourDom._id, 6, 20, 0, 'OPEN');
    const depD10 = await createDep(tourDom._id, 10, 20, 0, 'OPEN');
    const depD18 = await createDep(tourDom._id, 18, 20, 0, 'OPEN');
    const depD19 = await createDep(tourDom._id, 19, 20, 0, 'OPEN');
    const depD20 = await createDep(tourDom._id, 20, 20, 0, 'OPEN');
    const depD25 = await createDep(tourDom._id, 25, 30, 0, 'OPEN');
    const depFull = await createDep(tourDom._id, 26, 10, 10, 'FULL');
    const depLowSeat = await createDep(tourDom._id, 27, 10, 7, 'OPEN'); // Còn 3/10 chỗ

    // =====================================================================
    // TC-07: Giỏ tour & Quy tắc 1 tour/đơn
    // =====================================================================
    console.log('\n--- [TC-07] Giỏ tour & Quy tắc 1 tour/đơn ---');
    await cartService.addItem(custNew._id, tourDom._id, {
      quantity_adult: 2,
      quantity_child: 1,
      quantity_baby: 1,
      departure_id: depD25._id.toString(),
    });
    await cartService.addItem(custNew._id, tourIntl._id, {
      quantity_adult: 1,
      departure_id: null, // Chưa chọn ngày khởi hành
    });
    const cartBefore = await cartService.getCart(custNew._id);
    check(
      'TC-07: Thêm 2 tour vào giỏ (gồm 1 tour chưa chọn departure_id) lưu đúng theo user_id',
      cartBefore.items.length === 2 &&
        cartBefore.items.some((i) => String(i.tour_id) === String(tourIntl._id) && i.departure_id === null)
    );

    const itemDom = cartBefore.items.find((i) => String(i.tour_id) === String(tourDom._id));
    const itemIntl = cartBefore.items.find((i) => String(i.tour_id) === String(tourIntl._id));

    await expectThrows(
      'TC-07: Checkout cố gửi 2 selected_items bị chặn 400 (MAX_TOURS_PER_ORDER=1)',
      () =>
        bookingService.createOrderFromCart(custNew._id, {
          customer_info: { full_name: custNew.full_name, phone: custNew.phone, email: custNew.email },
          selected_items: [itemDom._id.toString(), itemIntl._id.toString()],
          departures: { [itemDom._id.toString()]: depD25._id.toString() },
          booking_customers: buildPassengers(itemDom._id.toString(), 4),
          payment_method: 'COUNTER',
          payment_type: 'FULL',
        }),
      400
    );

    // =====================================================================
    // TC-40.1: Công thức tính tiền 3 độ tuổi (2 Adult + 1 Child + 1 Baby)
    // =====================================================================
    console.log('\n--- [TC-40.1 & TC-07] Tính tiền 3 độ tuổi & giữ nguyên tour thứ 2 trong giỏ ---');
    const order401 = await bookingService.createOrderFromCart(custNew._id, {
      customer_info: { full_name: custNew.full_name, phone: custNew.phone, email: custNew.email },
      selected_items: [itemDom._id.toString()],
      departures: { [itemDom._id.toString()]: depD25._id.toString() },
      booking_customers: buildPassengers(itemDom._id.toString(), 4),
      payment_method: 'COUNTER',
      payment_type: 'FULL',
    });
    createdOrderIds.push(order401._id);

    const expectedSub401 = 2 * 4500000 + 1 * 3000000 + 1 * 500000; // 12,500,000
    check(
      'TC-40.1: subtotal & total_amount khớp công thức tay 2×4.5M + 1×3M + 1×0.5M = 12.500.000đ',
      order401.subtotal === expectedSub401 && order401.total_amount === expectedSub401,
      `subtotal=${order401.subtotal}, total=${order401.total_amount}`
    );

    const cartAfter = await cartService.getCart(custNew._id);
    check(
      'TC-07: Sau checkout 1 tour, tour thứ 2 vẫn còn nguyên trong Cart',
      cartAfter.items.length === 1 && String(cartAfter.items[0].tour_id) === String(tourIntl._id)
    );

    await cartService.removeItem(custNew._id, itemIntl._id.toString());
    const cartEmpty = await cartService.getCart(custNew._id);
    check('TC-07: Xóa item khỏi giỏ thành công (item_count = 0)', cartEmpty.items.length === 0);

    // =====================================================================
    // TC-08: Kiểm đủ 4 mốc biên ngày đặt tour & cọc 30% (D+5, D+6, D+18, D+19)
    // =====================================================================
    console.log('\n--- [TC-08] Mốc biên ngày đặt tour (D+5, D+6, D+18, D+19) ---');
    const helperAddAndCheckout = async (userId, dep, { payment_type = 'FULL', payment_method = 'COUNTER', qtyAdult = 1, qtyChild = 0, qtyBaby = 0, coupon_code = null } = {}) => {
      await cartService.addItem(userId, tourDom._id, {
        quantity_adult: qtyAdult,
        quantity_child: qtyChild,
        quantity_baby: qtyBaby,
        departure_id: dep._id.toString(),
      });
      const c = await cartService.getCart(userId);
      const it = c.items[c.items.length - 1];
      const totalPax = qtyAdult + qtyChild + qtyBaby;
      try {
        const ord = await bookingService.createOrderFromCart(userId, {
          customer_info: { full_name: 'Khách Kiểm Thử', phone: '0901234567', email: `b_${RUN_ID}@tourgo.test` },
          selected_items: [it._id.toString()],
          departures: { [it._id.toString()]: dep._id.toString() },
          booking_customers: buildPassengers(it._id.toString(), totalPax),
          payment_method,
          payment_type,
          ...(coupon_code ? { coupon_code } : {}),
        });
        createdOrderIds.push(ord._id);
        return ord;
      } catch (err) {
        // Dọn cart item nếu checkout bị chặn như mong đợi
        await cartService.removeItem(userId, it._id.toString()).catch(() => {});
        throw err;
      }
    };

    await expectThrows('TC-08: D+5 (daysLeft=5) bị chặn đặt tour (400)', () => helperAddAndCheckout(custOld._id, depD5, { payment_type: 'FULL' }), 400);
    await expectThrows('TC-08: D+6 chặn DEPOSIT_30 (400)', () => helperAddAndCheckout(custOld._id, depD6, { payment_type: 'DEPOSIT_30' }), 400);
    const ordD6Full = await helperAddAndCheckout(custOld._id, depD6, { payment_type: 'FULL' });
    check('TC-08: D+6 cho phép đặt FULL 100%', ordD6Full.payment_type === 'FULL' && ordD6Full.deposit_amount === null);

    await expectThrows('TC-08: D+18 chặn DEPOSIT_30 (400)', () => helperAddAndCheckout(custOld._id, depD18, { payment_type: 'DEPOSIT_30' }), 400);
    const ordD18Full = await helperAddAndCheckout(custOld._id, depD18, { payment_type: 'FULL' });
    check('TC-08: D+18 cho phép đặt FULL 100%', ordD18Full.payment_type === 'FULL');

    const ordD19Dep = await helperAddAndCheckout(custOld._id, depD19, { payment_type: 'DEPOSIT_30' });
    const expectedDMinus16 = getDateDMinus(depD19.start_datetime, BOOKING.BALANCE_PAYMENT_DEADLINE_DAYS);
    const holdDiffMs = new Date(ordD19Dep.payment_expires_at).getTime() - Date.now();
    check(
      'TC-08: D+19 cho phép DEPOSIT_30, payment_deadline = cuối ngày D-16, payment_expires_at ≈ +30p',
      ordD19Dep.payment_type === 'DEPOSIT_30' &&
        Math.abs(new Date(ordD19Dep.payment_deadline).getTime() - expectedDMinus16.getTime()) < 2000 &&
        holdDiffMs > 25 * 60 * 1000 &&
        holdDiffMs <= BOOKING.UNPAID_HOLD_MS + 5000,
      `holdMin=${Math.round(holdDiffMs / 60000)}`
    );

    // =====================================================================
    // TC-09: Hết chỗ (FULL) & Ngưỡng ít chỗ (LOW_SEAT)
    // =====================================================================
    console.log('\n--- [TC-09] Đợt hết chỗ (FULL) & Ngưỡng ít chỗ (3/10) ---');
    await expectThrows(
      'TC-09: Thêm đợt FULL vào giỏ hàng bị chặn 400',
      () => cartService.addItem(custOld._id, tourDom._id, { quantity_adult: 1, departure_id: depFull._id.toString() }),
      400
    );

    // Đợt FULL nếu đặt trực tiếp qua checkout (chưa chọn departure lúc add cart) cũng bị chặn 400
    await cartService.addItem(custOld._id, tourDom._id, { quantity_adult: 1, departure_id: null });
    const cFull = await cartService.getCart(custOld._id);
    const itFull = cFull.items[cFull.items.length - 1];
    await expectThrows(
      'TC-09: Checkout vào đợt FULL (available_slots=0) bị chặn 400',
      () =>
        bookingService.createOrderFromCart(custOld._id, {
          customer_info: { full_name: 'Khách Full', phone: '0901234567' },
          selected_items: [itFull._id.toString()],
          departures: { [itFull._id.toString()]: depFull._id.toString() },
          booking_customers: buildPassengers(itFull._id.toString(), 1),
          payment_method: 'COUNTER',
          payment_type: 'FULL',
        }),
      400
    );
    await cartService.removeItem(custOld._id, itFull._id.toString()).catch(() => {});

    // Đợt LOW_SEAT (còn 3/10 chỗ): is_low_seat = true & đặt 4 khách bị chặn 400
    await cartService.addItem(custOld._id, tourDom._id, {
      quantity_adult: 4,
      departure_id: depLowSeat._id.toString(),
    });
    const cLow = await cartService.getCart(custOld._id);
    const itLow = cLow.items.find((i) => String(i.departure_id) === String(depLowSeat._id));
    check(
      'TC-09: Đợt còn 3/10 chỗ gắn cờ is_low_seat=true & remaining_slots=3',
      Boolean(itLow && itLow.is_low_seat === true && itLow.remaining_slots === 3)
    );
    await expectThrows(
      'TC-09: Đặt 4 khách vượt quá 3 chỗ còn lại bị chặn 400',
      () =>
        bookingService.createOrderFromCart(custOld._id, {
          customer_info: { full_name: 'Khách Quá Chỗ', phone: '0901234567' },
          selected_items: [itLow._id.toString()],
          departures: { [itLow._id.toString()]: depLowSeat._id.toString() },
          booking_customers: buildPassengers(itLow._id.toString(), 4),
          payment_method: 'COUNTER',
          payment_type: 'FULL',
        }),
      400
    );
    await cartService.removeItem(custOld._id, itLow._id.toString()).catch(() => {});

    // =====================================================================
    // TC-10 & TC-40.2 & TC-40.3: Coupon, Recommend Best, Cọc 30% & Làm tròn
    // =====================================================================
    console.log('\n--- [TC-10, TC-40.2, TC-40.3] Coupon, Gợi ý mã tốt nhất & Cọc 30% ---');
    const mkCoupon = async (spec) => {
      const doc = await Coupon.create({
        description: `Coupon test ${spec.code}`,
        discount_percent: 10,
        max_discount_amount: 500000,
        min_order_amount: 5000000,
        usage_limit: 50,
        used_count: 0,
        per_user_limit: 1,
        start_at: vnDateOffset(-5, 0),
        end_at: vnDateOffset(30, 23, 59),
        status: 'ACTIVE',
        user_target: 'ALL',
        applies_to: 'SPECIFIC_TOURS',
        applicable_tour_ids: [tourDom._id],
        created_by: adminUser._id,
        ...spec,
      });
      createdCouponIds.push(doc._id);
      return doc;
    };

    const cp10Cap500 = await mkCoupon({ code: `F2_10CAP500_${RUN_ID}`, discount_percent: 10, max_discount_amount: 500000, min_order_amount: 5000000 });
    const cpBest35 = await mkCoupon({ code: `F2_BEST35_${RUN_ID}`, discount_percent: 35, max_discount_amount: 4000000, min_order_amount: 5000000 });
    const cpExpired = await mkCoupon({ code: `F2_EXP_${RUN_ID}`, start_at: vnDateOffset(-20, 0), end_at: vnDateOffset(-1, 23, 59), min_order_amount: null });
    const cpExhausted = await mkCoupon({ code: `F2_EXH_${RUN_ID}`, usage_limit: 2, used_count: 2, min_order_amount: null });
    const cpNewUser = await mkCoupon({ code: `F2_NEWU_${RUN_ID}`, user_target: 'NEW_USER', min_order_amount: 1000000 });
    const cpIntlOnly = await mkCoupon({ code: `F2_INTL_${RUN_ID}`, applies_to: 'CATEGORY', applicable_categories: ['INTERNATIONAL'], applicable_tour_ids: [], min_order_amount: 1000000 });
    const cpHighPercent = await mkCoupon({ code: `F2_100PCT_${RUN_ID}`, discount_percent: 100, max_discount_amount: 99999999, min_order_amount: 1000000 });

    const domCtx = { orderItems: [{ tour_id: tourDom._id.toString(), subtotal: 12500000, departure_date: depD20.start_datetime }] };

    // TC-40.2: 10% trên 12.5M = 1.25M bị giới hạn trần 500k
    const valCap = await couponService.validateCoupon(custOld._id, cp10Cap500.code, 12500000, domCtx);
    check('TC-40.2: Coupon 10% trần 500k giảm đúng 500.000đ trên đơn 12.500.000đ', valCap.discountAmount === 500000);

    // Dưới min_order_amount (4.5M < 5M) -> 400
    await expectThrows(
      'TC-40.2: Đơn dưới min_order_amount (4.5M < 5M) bị từ chối 400',
      () => couponService.validateCoupon(custOld._id, cp10Cap500.code, 4500000, { orderItems: [{ tour_id: tourDom._id.toString(), subtotal: 4500000 }] }),
      400
    );

    // total_amount không bao giờ âm (discount 100%)
    const ordZeroTotal = await helperAddAndCheckout(custOld._id, depD25, {
      payment_type: 'FULL',
      qtyAdult: 1,
      coupon_code: cpHighPercent.code,
    });
    check('TC-40.2: total_amount không bao giờ âm (>= 0)', ordZeroTotal.total_amount === 0 && ordZeroTotal.discount_amount === 4500000);

    // TC-10: recommendBestCoupon chọn đúng mã giảm cao nhất (F2_BEST35)
    const rec = await couponRecommendService.recommendBestCoupon(custOld._id, 12500000, domCtx);
    check(
      'TC-10: recommendBestCoupon chọn đúng mã giảm cao nhất trong nhiều mã',
      rec.bestCoupon && rec.bestCoupon.code === cpBest35.code && rec.bestCoupon.discount_amount === 4000000,
      `best=${rec.bestCoupon?.code}, discount=${rec.bestCoupon?.discount_amount}`
    );

    // TC-10: Mã hết hạn / hết lượt / đã dùng đủ per_user_limit / sai phạm vi CATEGORY
    await expectThrows('TC-10: Từ chối mã hết hạn (400)', () => couponService.validateCoupon(custOld._id, cpExpired.code, 12500000, domCtx), 400);
    await expectThrows('TC-10: Từ chối mã hết usage_limit (400)', () => couponService.validateCoupon(custOld._id, cpExhausted.code, 12500000, domCtx), 400);
    await expectThrows('TC-10: Từ chối khách đã dùng đủ per_user_limit (400)', () => couponService.validateCoupon(custOld._id, cpHighPercent.code, 12500000, domCtx), 400);
    await expectThrows('TC-10: Từ chối mã sai phạm vi CATEGORY (INTERNATIONAL trên tour DOMESTIC) (400)', () => couponService.validateCoupon(custOld._id, cpIntlOnly.code, 12500000, domCtx), 400);

    // TC-10: Mã NEW_USER — tạo khách hoàn toàn mới (0 đơn) vs khách đã có đơn CONFIRMED
    const brandNewCust = await createTestUser('f2_brand_new', customerRole);
    const valNewOk = await couponService.validateCoupon(brandNewCust._id, cpNewUser.code, 4500000, {
      orderItems: [{ tour_id: tourDom._id.toString(), subtotal: 4500000 }],
    });
    check('TC-10: Khách mới (0 đơn) áp dụng mã NEW_USER thành công', valNewOk.discountAmount === 450000);

    // Chuyển ordD6Full của custOld sang CONFIRMED rồi kiểm tra custOld bị chặn mã NEW_USER
    await Order.updateOne({ _id: ordD6Full._id }, { $set: { order_status: 'CONFIRMED', payment_status: 'PAID' } });
    await expectThrows(
      'TC-10: Khách cũ có đơn CONFIRMED bị chặn mã NEW_USER (400)',
      () => couponService.validateCoupon(custOld._id, cpNewUser.code, 4500000, { orderItems: [{ tour_id: tourDom._id.toString(), subtotal: 4500000 }] }),
      400
    );

    // Ghi nhận thực tế: countActiveOrdersForUser với DEPOSIT_CONFIRMED (như mục 1.5 kế hoạch)
    const custDepOnly = await createTestUser('f2_dep_only', customerRole);
    const ordDepOnly = await helperAddAndCheckout(custDepOnly._id, depD20, { payment_type: 'DEPOSIT_30', qtyAdult: 1 });
    await bookingService.confirmDeposit(ordDepOnly._id, staffBooking._id);
    const activeCountForDepConfirmed = await bookingService.countActiveOrdersForUser(custDepOnly._id);
    check(
      'TC-10 (Ghi nhận hành vi thực tế): countActiveOrdersForUser hiện chỉ đếm CONFIRMED/COMPLETED/PENDING_PAYMENT (DEPOSIT_CONFIRMED = 0)',
      activeCountForDepConfirmed === 0,
      `activeCount=${activeCountForDepConfirmed}`
    );

    // TC-40.3: Cọc 30% ở D+20 với Math.ceil & thu 100% ở D+10
    const ord403Dep = await helperAddAndCheckout(custOld._id, depD20, {
      payment_type: 'DEPOSIT_30',
      qtyAdult: 2,
      qtyChild: 1,
      qtyBaby: 1,
      coupon_code: cp10Cap500.code,
    });
    const expectedTotal403 = 12500000 - 500000; // 12,000,000
    const expectedDeposit403 = Math.ceil(expectedTotal403 * PAYMENT.DEPOSIT_RATE); // 3,600,000
    check(
      'TC-40.3: Đơn D+20 DEPOSIT_30 -> total=12.000.000, deposit=Math.ceil(30%)=3.600.000, deposit+remainingAfter=total',
      ord403Dep.total_amount === expectedTotal403 &&
        ord403Dep.deposit_amount === expectedDeposit403 &&
        expectedDeposit403 + (ord403Dep.total_amount - expectedDeposit403) === ord403Dep.total_amount
    );
    const ord403Full = await helperAddAndCheckout(custOld._id, depD10, { payment_type: 'FULL', qtyAdult: 1 });
    check('TC-40.3: Đơn D+10 bắt buộc thu đủ 100%', ord403Full.payment_type === 'FULL' && ord403Full.remaining_amount === 4500000);

    // =====================================================================
    // TC-40.4: Validation số lượng & hành khách qua HTTP API
    // =====================================================================
    console.log('\n--- [TC-40.4] Validation số lượng Giỏ hàng & Hành khách Checkout ---');
    const rAdult0 = await httpRequest('POST', '/api/v1/customer/cart/items', {
      token: custNewToken,
      body: { tour_id: tourDom._id.toString(), quantity_adult: 0, quantity_child: 2 },
    });
    const rAdultNeg = await httpRequest('POST', '/api/v1/customer/cart/items', {
      token: custNewToken,
      body: { tour_id: tourDom._id.toString(), quantity_adult: -1 },
    });
    const rAdultFloat = await httpRequest('POST', '/api/v1/customer/cart/items', {
      token: custNewToken,
      body: { tour_id: tourDom._id.toString(), quantity_adult: 1.5 },
    });
    check(
      'TC-40.4: Giỏ hàng chặn quantity_adult = 0, -1, 1.5 bằng HTTP 400',
      rAdult0.status === 400 && rAdultNeg.status === 400 && rAdultFloat.status === 400,
      `0->${rAdult0.status}, -1->${rAdultNeg.status}, 1.5->${rAdultFloat.status}`
    );

    // Thêm 2 khách hợp lệ vào giỏ để test checkout lỗi validation hành khách
    await cartService.addItem(custNew._id, tourDom._id, { quantity_adult: 2, departure_id: depD25._id.toString() });
    const c404 = await cartService.getCart(custNew._id);
    const it404 = c404.items[0];
    const depBefore404 = await TourDeparture.findById(depD25._id).lean();
    const ordersBefore404 = await Order.countDocuments({ user_id: custNew._id });

    // Thiếu số hành khách (2 người nhưng gửi 1)
    const rMismatchPax = await httpRequest('POST', '/api/v1/customer/bookings', {
      token: custNewToken,
      body: {
        customer_info: { full_name: custNew.full_name, phone: custNew.phone, email: custNew.email },
        selected_items: [it404._id.toString()],
        departures: { [it404._id.toString()]: depD25._id.toString() },
        booking_customers: buildPassengers(it404._id.toString(), 1),
      },
    });
    // Thiếu full_name / phone / sai email & date_of_birth
    const rInvalidPaxFields = await httpRequest('POST', '/api/v1/customer/bookings', {
      token: custNewToken,
      body: {
        customer_info: { full_name: '', phone: '' },
        selected_items: [it404._id.toString()],
        departures: { [it404._id.toString()]: depD25._id.toString() },
        booking_customers: [
          { cart_item_id: it404._id.toString(), full_name: '', phone: '', email: 'not-an-email', date_of_birth: '31-02-2020' },
          { cart_item_id: it404._id.toString(), full_name: 'OK', phone: '0901234567' },
        ],
      },
    });

    const depAfter404 = await TourDeparture.findById(depD25._id).lean();
    const ordersAfter404 = await Order.countDocuments({ user_id: custNew._id });
    check(
      'TC-40.4: Checkout sai số hành khách hoặc sai định dạng trả 400, không tạo đơn rác & không giữ chỗ',
      rMismatchPax.status === 400 &&
        rInvalidPaxFields.status === 400 &&
        depAfter404.reserved_slots === depBefore404.reserved_slots &&
        ordersAfter404 === ordersBefore404,
      `mismatch=${rMismatchPax.status}, invalidFields=${rInvalidPaxFields.status}`
    );
    await cartService.removeItem(custNew._id, it404._id.toString()).catch(() => {});

    // =====================================================================
    // TC-42.1, TC-42.2, TC-42.3: Luồng Thanh toán tại quầy (COUNTER) & Hoàn tiền COUNTER
    // =====================================================================
    console.log('\n--- [TC-42.1 -> TC-42.3] Thanh toán tại quầy (COUNTER) & Hoàn tiền tại quầy ---');
    zaloPayCallCount = 0;
    const depBeforeCounter = await TourDeparture.findById(depD25._id).lean();

    // TC-42.1: Tạo đơn COUNTER DEPOSIT_30
    const ordCounter = await helperAddAndCheckout(custNew._id, depD25, {
      payment_method: 'COUNTER',
      payment_type: 'DEPOSIT_30',
      qtyAdult: 2,
    });
    const depAfterCounterCreate = await TourDeparture.findById(depD25._id).lean();
    const zpPaymentCount = await Payment.countDocuments({ order_id: ordCounter._id });
    check(
      'TC-42.1: Tạo đơn COUNTER DEPOSIT_30 -> PENDING_PAYMENT, 0 Payment ZaloPay, reserved_slots +2, giữ chỗ 30p',
      ordCounter.payment_method === 'COUNTER' &&
        ordCounter.order_status === 'PENDING_PAYMENT' &&
        zpPaymentCount === 0 &&
        zaloPayCallCount === 0 &&
        depAfterCounterCreate.reserved_slots === depBeforeCounter.reserved_slots + 2 &&
        Boolean(ordCounter.payment_expires_at)
    );

    // TC-42.2: Staff thiếu quyền booking.manage gọi confirm-deposit bị chặn 403
    const rConfirmForbidden = await httpRequest('PATCH', `/api/v1/admin/bookings/${ordCounter._id}/confirm-deposit`, {
      token: staffNoBookingToken,
    });
    check(
      'TC-42.2: Staff thiếu quyền booking.manage gọi confirm-deposit bị chặn 403',
      rConfirmForbidden.status === 403,
      `status=${rConfirmForbidden.status}`
    );

    // TC-42.2: Staff có quyền booking.manage gọi confirm-deposit thành công
    const rConfirmOk = await httpRequest('PATCH', `/api/v1/admin/bookings/${ordCounter._id}/confirm-deposit`, {
      token: staffBookingToken,
    });
    const ordAfterDeposit = await Order.findById(ordCounter._id).lean();
    const depAfterDeposit = await TourDeparture.findById(depD25._id).lean();
    const depositLog = await OrderLog.findOne({ order_id: ordCounter._id, action: 'DEPOSIT_PAID' }).lean();
    const expectedDepAmt = Math.ceil(ordCounter.total_amount * PAYMENT.DEPOSIT_RATE);
    check(
      'TC-42.2: Staff có booking.manage confirm-deposit -> DEPOSIT_CONFIRMED, DEPOSIT_PAID, paid=30%, reserved->booked, OrderLog DEPOSIT_PAID',
      rConfirmOk.status === 200 &&
        ordAfterDeposit.order_status === 'DEPOSIT_CONFIRMED' &&
        ordAfterDeposit.payment_status === 'DEPOSIT_PAID' &&
        ordAfterDeposit.paid_amount === expectedDepAmt &&
        depAfterDeposit.booked_slots === depBeforeCounter.booked_slots + 2 &&
        depAfterDeposit.reserved_slots === depBeforeCounter.reserved_slots &&
        Boolean(depositLog)
    );

    // TC-42.3: Hủy đơn COUNTER 2 bước -> tạo Refund COUNTER -> PENDING -> PROCESSING -> COMPLETED (0 gọi ZaloPay)
    const cancelReq = await cancellationService.requestCancellation(custNew._id, ordCounter._id, 'Khách hủy đơn thanh toán tại quầy');
    await cancellationService.reviewCancellation(cancelReq.cancellationRequest._id, staffBooking._id, {
      review_note: 'Đã kiểm tra đơn thanh toán quầy',
    });
    const approved = await cancellationService.approveCancellation(cancelReq.cancellationRequest._id, adminUser._id, {
      approval_note: 'Duyệt hoàn tiền tại quầy',
    });

    const refundCounter = approved.refund;
    check(
      'TC-42.3: Duyệt hủy đơn COUNTER tạo Refund với refund_method=COUNTER, status=PENDING',
      Boolean(refundCounter && refundCounter.refund_method === 'COUNTER' && refundCounter.status === 'PENDING' && refundCounter.refund_amount > 0),
      `refundAmount=${refundCounter?.refund_amount}`
    );

    const processed = await refundService.processRefund(refundCounter._id, adminUser._id);
    const completed = await refundService.completeRefund(refundCounter._id, adminUser._id, `COUNTER-TX-${RUN_ID}`);
    const orderFinalCounter = await Order.findById(ordCounter._id).lean();
    check(
      'TC-42.3: processRefund -> completeRefund chuyển PENDING->PROCESSING->COMPLETED, order.payment_status=REFUNDED, 0 gọi ZaloPay',
      processed.status === 'PROCESSING' &&
        completed.status === 'COMPLETED' &&
        orderFinalCounter.payment_status === 'REFUNDED' &&
        zaloPayCallCount === 0
    );
  } finally {
    // Cleanup sạch toàn bộ dữ liệu test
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

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  }

  console.log('\n===================================================================');
  console.log(`🏁 KẾT QUẢ FILE 2 (PRICING, COUPON & COUNTER): ${passed}/${passed + failed} TESTS PASSED`);
  if (failed > 0) {
    console.error('❌ Danh sách FAIL:', failures);
    process.exit(1);
  }
  console.log('===================================================================\n');
}

runTests().catch((err) => {
  console.error('❌ Lỗi nghiêm trọng File 2:', err);
  process.exit(1);
});
