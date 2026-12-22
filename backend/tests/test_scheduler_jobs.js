/**
 * Automated Integration Test — 7 Tác vụ nền Scheduler (File 4)
 * Phủ các Test Case: TC-29 (a, b, c, d)
 * Ghi chú: TC-28 (chuỗi 55 email bulk & Quota Guard) được BỎ QUA theo chỉ định trong docs/testing/chuan-bi.md.
 * - Mock hoàn toàn Resend API
 * - Cleanup sạch toàn bộ dữ liệu test ở khối finally
 */
const path = require('path');
const assert = require('assert');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// 1. Mock Resend client trước khi require jobs/services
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
      return { messageId: `mock_sched_${sentEmails.length}`, id: `mock_sched_${sentEmails.length}` };
    },
    sendBatchEmails: async (items = []) => ({ data: items.map((_, i) => ({ id: `mock_b_${i}` })), errors: [] }),
    sendMail: async (payload) => {
      sentEmails.push(payload);
      return { messageId: `mock_m_${sentEmails.length}`, id: `mock_m_${sentEmails.length}` };
    },
  },
};

const { MONGO_URI } = require('../src/config/database.config');

const User = require('../src/modules/auth/models/user.model');
const Role = require('../src/modules/rbac/models/role.model');
const Category = require('../src/modules/tours/models/category.model');
const Tour = require('../src/modules/tours/models/tour.model');
const TourDeparture = require('../src/modules/departures/models/tourDeparture.model');
const Coupon = require('../src/modules/promotions/models/coupon.model');
const CouponUsage = require('../src/modules/promotions/models/couponUsage.model');
const Order = require('../src/modules/bookings/models/order.model');
const OrderLog = require('../src/modules/bookings/models/orderLog.model');
const Payment = require('../src/modules/payments/models/payment.model');
const TourJourney = require('../src/modules/journeys/models/tourJourney.model');
const JourneyStop = require('../src/modules/journeys/models/journeyStop.model');
const Notification = require('../src/modules/notifications/models/notification.model');
const NotificationEmailLog = require('../src/infrastructure/mailer/notification-email-log.model');
const EmailDeliveryLog = require('../src/infrastructure/mailer/models/email-delivery-log.model');

const expirePaymentJob = require('../src/infrastructure/scheduler/jobs/expire-payment.job');
const expireOrderJob = require('../src/infrastructure/scheduler/jobs/expire-order.job');
const remindBalanceJob = require('../src/infrastructure/scheduler/jobs/remind-balance-payment.job');
const remindDepartureJob = require('../src/infrastructure/scheduler/jobs/remind-departure.job');
const departureAlertJob = require('../src/infrastructure/scheduler/jobs/departure-alert.job');
const hidePastDeparturesJob = require('../src/infrastructure/scheduler/jobs/hide-past-departures.job');
const openJourneyJob = require('../src/infrastructure/scheduler/jobs/open-journey.job');

const RUN_ID = Date.now().toString();
const createdUserIds = [];
const createdTourIds = [];
const createdDepartureIds = [];
const createdCouponIds = [];
const createdOrderIds = [];
const createdEmails = [];

let passed = 0;
let failed = 0;
let skipped = 0;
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

function skip(label, reason) {
  skipped++;
  console.log(`  ⏭️ [SKIP] ${label} — ${reason}`);
}

function vnDateOffset(offsetDays, hour = 8) {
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

async function runTests() {
  console.log('===================================================================');
  console.log('🚀 FILE 4: KIỂM THỬ CÁC TÁC VỤ NỀN SCHEDULER (TC-29)');
  console.log('   Phạm vi: 7 Scheduler Jobs (TC-29a/b/c/d) | Bỏ qua TC-28 theo chuan-bi.md');
  console.log('===================================================================\n');

  await mongoose.connect(MONGO_URI);

  try {
    const [adminRole, customerRole] = await Promise.all([
      Role.findOne({ code: 'admin' }).lean(),
      Role.findOne({ code: 'customer' }).lean(),
    ]);
    const anyCategory = await Category.findOne({ deleted_at: null }).lean();
    assert(adminRole && customerRole && anyCategory, 'Thiếu dữ liệu nền DB');

    const adminEmail = `f4_admin_${RUN_ID}@tourgo.test`;
    const custEmail = `f4_cust_${RUN_ID}@tourgo.test`;
    const paxEmail = `f4_pax_${RUN_ID}@tourgo.test`;
    createdEmails.push(adminEmail, custEmail, paxEmail);

    const adminUser = await User.create({
      full_name: 'Admin Scheduler Test',
      email: adminEmail,
      phone: `097${RUN_ID.slice(-7)}`,
      password_hash: 'TourGo@123',
      status: 'ACTIVE',
      roles: ['ADMIN'],
      role_id: adminRole._id,
    });
    const custUser = await User.create({
      full_name: 'Khách Scheduler Test',
      email: custEmail,
      phone: `096${RUN_ID.slice(-7)}`,
      password_hash: 'TourGo@123',
      status: 'ACTIVE',
      roles: ['CUSTOMER'],
      role_id: customerRole._id,
    });
    createdUserIds.push(adminUser._id, custUser._id);

    const tour = await Tour.create({
      code: `F4-TOUR-${RUN_ID}`,
      title: 'Hạ Long Test Scheduler 2N1Đ',
      category_id: anyCategory._id,
      category: 'DOMESTIC',
      region: 'MIEN_BAC',
      destination_location: 'Hạ Long',
      duration: '2N1Đ',
      original_price: 4000000,
      discount_percent: 0,
      sale_price: 4000000,
      main_image: 'https://example.com/hl.jpg',
      itinerary: [
        { day_title: 'Ngày 1: Bến tàu Tuần Châu', description: 'Lên du thuyền tham quan vịnh', order: 0 },
        { day_title: 'Ngày 2: Hang Sửng Sốt', description: 'Khám phá hang động và về bến', order: 1 },
      ],
      status: 'ACTIVE',
    });
    createdTourIds.push(tour._id);

    const depFuture = await TourDeparture.create({
      product_id: tour._id,
      start_datetime: vnDateOffset(25, 7),
      meeting_point: `Tuần Châu (${RUN_ID})`,
      total_slots: 20,
      booked_slots: 0,
      reserved_slots: 3, // 2 cho ordExpUnpaid + 1 cho ordWithActiveQr
      status: 'OPEN',
    });
    const depLowSeat = await TourDeparture.create({
      product_id: tour._id,
      start_datetime: vnDateOffset(22, 7),
      meeting_point: `LowSeat (${RUN_ID})`,
      total_slots: 10,
      booked_slots: 7, // Còn 3/10 chỗ -> LOW_SEAT
      reserved_slots: 0,
      status: 'OPEN',
    });
    const depT36hNoGuide = await TourDeparture.create({
      product_id: tour._id,
      start_datetime: new Date(Date.now() + 36 * 3600 * 1000), // Trong cửa sổ T-48h..T-24h & <= 48h thiếu HDV
      meeting_point: `T36h (${RUN_ID})`,
      total_slots: 15,
      booked_slots: 2,
      reserved_slots: 0,
      status: 'OPEN',
    });
    const depPast = await TourDeparture.create({
      product_id: tour._id,
      start_datetime: new Date(Date.now() - 2 * 3600 * 1000), // Đã qua 2 tiếng
      meeting_point: `Past (${RUN_ID})`,
      total_slots: 15,
      booked_slots: 0,
      reserved_slots: 0,
      status: 'OPEN',
    });
    const depToday = await TourDeparture.create({
      product_id: tour._id,
      start_datetime: vnDateOffset(0, 9), // Hôm nay giờ VN
      meeting_point: `Today (${RUN_ID})`,
      total_slots: 15,
      booked_slots: 2,
      reserved_slots: 0,
      status: 'OPEN',
    });
    createdDepartureIds.push(depFuture._id, depLowSeat._id, depT36hNoGuide._id, depPast._id, depToday._id);

    const cp = await Coupon.create({
      code: `F4_CP_${RUN_ID}`,
      description: 'Coupon test hoàn lượt khi hủy tự động',
      discount_percent: 10,
      max_discount_amount: 500000,
      usage_limit: 10,
      used_count: 1,
      per_user_limit: 1,
      start_at: vnDateOffset(-5, 0),
      end_at: vnDateOffset(30, 23),
      status: 'ACTIVE',
      created_by: adminUser._id,
    });
    createdCouponIds.push(cp._id);

    const makeItem = (dep, qty = 2) => ({
      tour_id: tour._id,
      departure_id: dep._id,
      tour_name: tour.title,
      tour_code: tour.code,
      departure_date: dep.start_datetime,
      departure_location: dep.meeting_point,
      meeting_point: dep.meeting_point,
      price_adult: 4000000,
      quantity_adult: qty,
      quantity_child: 0,
      quantity_baby: 0,
      quantity: qty,
      subtotal: qty * 4000000,
    });

    // =====================================================================
    // 1. TC-29a & TC-29b: expire-payment.job.js
    // =====================================================================
    console.log('\n--- [TC-29a & TC-29b] expire-payment.job.js ---');
    const ordExpQr = await Order.create({
      order_code: `ORD-F4-EXP-${RUN_ID}`,
      user_id: custUser._id,
      customer_info: { full_name: custUser.full_name, phone: custUser.phone, email: custEmail },
      items: [makeItem(depFuture, 2)],
      subtotal: 8000000,
      discount_amount: 500000,
      total_amount: 7500000,
      coupon_id: cp._id,
      coupon_code: cp.code,
      payment_method: 'ZALOPAY',
      payment_type: 'FULL',
      paid_amount: 0,
      remaining_amount: 7500000,
      payment_status: 'PENDING',
      order_status: 'PENDING_PAYMENT',
      payment_expires_at: new Date(Date.now() - 120 * 1000),
    });
    createdOrderIds.push(ordExpQr._id);

    const payExpired = await Payment.create({
      order_id: ordExpQr._id,
      customer_id: custUser._id,
      provider: 'zalopay',
      payment_type: 'full',
      amount: 7500000,
      status: 'pending',
      app_trans_id: `261220_F4EXP_${RUN_ID.slice(-6)}`,
      expires_at: new Date(Date.now() - 60 * 1000),
    });
    await CouponUsage.create({
      coupon_id: cp._id,
      user_id: custUser._id,
      booking_id: ordExpQr._id,
      discount_amount: 500000,
      status: 'RESERVED',
      usage_slot: 1,
    });

    // Đơn quá 30p nhưng ĐANG CÓ QR pending còn hạn -> KHÔNG được hủy nhầm!
    const ordProtectedByQr = await Order.create({
      order_code: `ORD-F4-KEEP-${RUN_ID}`,
      user_id: custUser._id,
      customer_info: { full_name: custUser.full_name, phone: custUser.phone, email: custEmail },
      items: [makeItem(depFuture, 1)],
      subtotal: 4000000,
      total_amount: 4000000,
      payment_method: 'ZALOPAY',
      payment_type: 'FULL',
      paid_amount: 0,
      remaining_amount: 4000000,
      payment_status: 'PENDING',
      order_status: 'PENDING_PAYMENT',
      payment_expires_at: new Date(Date.now() - 120 * 1000),
    });
    createdOrderIds.push(ordProtectedByQr._id);

    await Payment.create({
      order_id: ordProtectedByQr._id,
      customer_id: custUser._id,
      provider: 'zalopay',
      payment_type: 'full',
      amount: 4000000,
      status: 'pending',
      app_trans_id: `261220_F4KEEP_${RUN_ID.slice(-6)}`,
      expires_at: new Date(Date.now() + 10 * 60 * 1000), // QR vẫn còn hạn 10 phút
    });

    const emailsBeforeExpire = sentEmails.length;
    await expirePaymentJob.run();
    await new Promise((r) => setTimeout(r, 150));

    const payExpiredAfter = await Payment.findById(payExpired._id).lean();
    const ordExpQrAfter = await Order.findById(ordExpQr._id).lean();
    const depFutureAfter = await TourDeparture.findById(depFuture._id).lean();
    const usageAfter = await CouponUsage.findOne({ booking_id: ordExpQr._id }).lean();
    const autoCancelBell = await Notification.exists({
      recipientId: custUser._id,
      eventType: 'ORDER_AUTO_CANCELLED',
      'metadata.orderId': ordExpQr._id.toString(),
    });
    const autoCancelEmailSent = sentEmails.slice(emailsBeforeExpire).some((m) => m.to === custEmail);
    const ordProtectedAfter = await Order.findById(ordProtectedByQr._id).lean();

    check(
      'TC-29a: Payment pending quá 15p chuyển sang expired',
      payExpiredAfter.status === 'expired'
    );
    check(
      'TC-29b: Đơn PENDING_PAYMENT quá hạn tự hủy CANCELLED, nhả reserved_slots (-2), hoàn CouponUsage -> RELEASED',
      ordExpQrAfter.order_status === 'CANCELLED' &&
        depFutureAfter.reserved_slots === 1 &&
        usageAfter?.status === 'RELEASED'
    );
    check(
      'TC-29b: Gửi chuông ORDER_AUTO_CANCELLED và KHÔNG gửi email (skipEmail=true)',
      Boolean(autoCancelBell) && !autoCancelEmailSent,
      `bell=${Boolean(autoCancelBell)}, emailSent=${autoCancelEmailSent}`
    );
    check(
      'TC-29b: Đơn quá 30p nhưng còn QR pending hiệu lực KHÔNG bị hủy nhầm',
      ordProtectedAfter.order_status === 'PENDING_PAYMENT'
    );

    // =====================================================================
    // 2. TC-29c: expire-order.job.js & remind-balance-payment.job.js
    // =====================================================================
    console.log('\n--- [TC-29c] expire-order.job.js & remind-balance-payment.job.js ---');
    const ordOverdue = await Order.create({
      order_code: `ORD-F4-OVD-${RUN_ID}`,
      user_id: custUser._id,
      customer_info: { full_name: custUser.full_name, phone: custUser.phone, email: custEmail },
      items: [makeItem(depFuture, 1)],
      subtotal: 4000000,
      total_amount: 4000000,
      payment_method: 'ZALOPAY',
      payment_type: 'DEPOSIT_30',
      deposit_amount: 1200000,
      paid_amount: 1200000,
      remaining_amount: 2800000,
      payment_deadline: new Date(Date.now() - 60 * 1000), // Đã quá hạn D-16
      payment_status: 'DEPOSIT_PAID',
      order_status: 'DEPOSIT_CONFIRMED',
    });
    createdOrderIds.push(ordOverdue._id);

    await expireOrderJob.run();
    let overdueAdminBell = null;
    for (let w = 0; w < 25; w++) {
      overdueAdminBell = await Notification.exists({
        recipientId: adminUser._id,
        eventType: 'ADMIN_ORDER_OVERDUE',
        'metadata.orderId': ordOverdue._id.toString(),
      });
      if (overdueAdminBell) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    const ordOverdueAfter = await Order.findById(ordOverdue._id).lean();
    const overdueLog = await OrderLog.findOne({ order_id: ordOverdue._id, action: 'OVERDUE_FLAGGED' }).lean();
    check(
      'TC-29c: expire-order chuyển DEPOSIT_CONFIRMED quá hạn sang AWAITING_STAFF, ghi OVERDUE_FLAGGED & bắn ADMIN_ORDER_OVERDUE',
      ordOverdueAfter.order_status === 'AWAITING_STAFF' && Boolean(overdueLog) && Boolean(overdueAdminBell),
      `status=${ordOverdueAfter.order_status}, log=${Boolean(overdueLog)}, bell=${Boolean(overdueAdminBell)}`
    );

    // remind-balance-payment.job.js (cửa sổ 0 < t <= 72h, dedupe không gửi trùng)
    const ordRemindBal = await Order.create({
      order_code: `ORD-F4-RMB-${RUN_ID}`,
      user_id: custUser._id,
      customer_info: { full_name: custUser.full_name, phone: custUser.phone, email: custEmail },
      items: [makeItem(depFuture, 1)],
      subtotal: 4000000,
      total_amount: 4000000,
      payment_method: 'ZALOPAY',
      payment_type: 'DEPOSIT_30',
      deposit_amount: 1200000,
      paid_amount: 1200000,
      remaining_amount: 2800000,
      payment_deadline: new Date(Date.now() + 24 * 3600 * 1000), // Còn 24h (<= 72h)
      payment_status: 'DEPOSIT_PAID',
      order_status: 'DEPOSIT_CONFIRMED',
    });
    createdOrderIds.push(ordRemindBal._id);

    await remindBalanceJob.run();
    const balCount1 = await Notification.countDocuments({
      recipientId: custUser._id,
      eventType: 'PAYMENT_REMINDER',
      'metadata.orderId': ordRemindBal._id.toString(),
    });
    await remindBalanceJob.run(); // Chạy lại lần 2 -> không được gửi trùng
    const balCount2 = await Notification.countDocuments({
      recipientId: custUser._id,
      eventType: 'PAYMENT_REMINDER',
      'metadata.orderId': ordRemindBal._id.toString(),
    });
    check(
      'TC-29c: remind-balance-payment gửi đúng 1 lần PAYMENT_REMINDER & dedupe khi chạy lại lần 2',
      balCount1 === 1 && balCount2 === 1,
      `run1=${balCount1}, run2=${balCount2}`
    );

    // =====================================================================
    // 3. TC-29d: remind-departure, departure-alert, hide-past-departures, open-journey
    // =====================================================================
    console.log('\n--- [TC-29d] remind-departure, departure-alert, hide-past-departures, open-journey ---');
    const itemT36hId = new mongoose.Types.ObjectId();
    const ordT36h = await Order.create({
      order_code: `ORD-F4-T36H-${RUN_ID}`,
      user_id: custUser._id,
      customer_info: { full_name: custUser.full_name, phone: custUser.phone, email: custEmail },
      items: [{ _id: itemT36hId, ...makeItem(depT36hNoGuide, 2) }],
      booking_customers: [
        { order_item_id: itemT36hId, full_name: 'Người đặt 1', phone: custUser.phone, email: custEmail },
        { order_item_id: itemT36hId, full_name: 'Hành khách đi cùng 2', phone: '0909888777', email: paxEmail },
      ],
      subtotal: 8000000,
      total_amount: 8000000,
      payment_method: 'ZALOPAY',
      payment_type: 'FULL',
      paid_amount: 8000000,
      remaining_amount: 0,
      payment_status: 'PAID',
      order_status: 'CONFIRMED',
    });
    createdOrderIds.push(ordT36h._id);

    await remindDepartureJob.run();
    const depMailLogs1 = await NotificationEmailLog.find({
      event_type: 'DEPARTURE_REMINDER',
      event_key: { $regex: `^DEPARTURE_REMINDER:${ordT36h._id.toString()}:` },
      status: 'SENT',
    }).lean();
    const depBell1 = await Notification.countDocuments({
      recipientId: custUser._id,
      eventType: 'DEPARTURE_REMINDER',
      'metadata.orderId': ordT36h._id.toString(),
    });

    const emailsBeforeSecondDepRemind = sentEmails.length;
    await remindDepartureJob.run(); // Chạy lại lần 2 -> không gửi trùng cho ordT36h
    const dupSent = sentEmails
      .slice(emailsBeforeSecondDepRemind)
      .filter((m) => m.to === custEmail || m.to === paxEmail);
    check(
      'TC-29d: remind-departure gửi email cho cả người đặt & hành khách có email + chuông, dedupe bằng NotificationEmailLog',
      depMailLogs1.length === 2 && depBell1 === 1 && dupSent.length === 0,
      `emailLogs=${depMailLogs1.length}, bell=${depBell1}, dupOnRun2=${dupSent.length}`
    );

    // departure-alert.job.js (LOW_SEAT & NO_GUIDE — chạy 2 lần kiểm tra dedupe)
    await departureAlertJob.run();
    await departureAlertJob.run();
    const lowSeatNotifs = await Notification.countDocuments({
      recipientId: adminUser._id,
      eventType: 'ADMIN_DEPARTURE_ALERT',
      'metadata.departureId': depLowSeat._id.toString(),
      'metadata.alertType': 'LOW_SEAT',
    });
    const noGuideNotifs = await Notification.countDocuments({
      recipientId: adminUser._id,
      eventType: 'ADMIN_DEPARTURE_ALERT',
      'metadata.departureId': depT36hNoGuide._id.toString(),
      'metadata.alertType': 'NO_GUIDE',
    });
    check(
      'TC-29d: departure-alert bắn đúng 1 cảnh báo LOW_SEAT (3/10 chỗ) & 1 cảnh báo NO_GUIDE (<=48h chưa gán HDV)',
      lowSeatNotifs === 1 && noGuideNotifs === 1,
      `lowSeat=${lowSeatNotifs}, noGuide=${noGuideNotifs}`
    );

    // hide-past-departures.job.js
    await hidePastDeparturesJob.run();
    const depPastAfter = await TourDeparture.findById(depPast._id).lean();
    check('TC-29d: hide-past-departures tự đóng đợt quá khứ OPEN -> CLOSED', depPastAfter.status === 'CLOSED');

    // open-journey.job.js
    await openJourneyJob.run();
    const openedJourney = await TourJourney.findOne({ departure_id: depToday._id, deleted_at: null }).lean();
    const openedStops = openedJourney
      ? await JourneyStop.find({ journey_id: openedJourney._id }).lean()
      : [];
    check(
      'TC-29d: open-journey tự khởi tạo TourJourney & sao chép đủ 2 JourneyStop từ lịch trình tour hôm nay',
      Boolean(openedJourney) && openedStops.length === 2,
      `journey=${Boolean(openedJourney)}, stops=${openedStops.length}`
    );

    // =====================================================================
    // 4. TC-28 (Bỏ qua theo docs/testing/chuan-bi.md)
    // =====================================================================
    console.log('\n--- [TC-28] Chiến dịch Email 55 người nhận & Quota Guard ---');
    skip(
      'TC-28: email-campaign-worker.job.js & chuỗi 55 email bulk / PAUSED_QUOTA',
      'Bỏ qua theo yêu cầu trong docs/testing/chuan-bi.md ("bỏ qua chuỗi 55 email test — bỏ test case 28")'
    );
  } finally {
    if (createdDepartureIds.length > 0) {
      const journeys = await TourJourney.find({ departure_id: { $in: createdDepartureIds } }).select('_id').lean();
      const jIds = journeys.map((j) => j._id);
      if (jIds.length > 0) {
        await JourneyStop.deleteMany({ journey_id: { $in: jIds } }).catch(() => {});
        await TourJourney.deleteMany({ _id: { $in: jIds } }).catch(() => {});
      }
      await Notification.deleteMany({
        'metadata.departureId': { $in: createdDepartureIds.map((id) => id.toString()) },
      }).catch(() => {});
      await TourDeparture.deleteMany({ _id: { $in: createdDepartureIds } }).catch(() => {});
    }
    if (createdOrderIds.length > 0) {
      await Promise.all([
        OrderLog.deleteMany({ order_id: { $in: createdOrderIds } }),
        Payment.deleteMany({ order_id: { $in: createdOrderIds } }),
        CouponUsage.deleteMany({ booking_id: { $in: createdOrderIds } }),
        Notification.deleteMany({ 'metadata.orderId': { $in: createdOrderIds.map((id) => id.toString()) } }),
        Order.deleteMany({ _id: { $in: createdOrderIds } }),
      ]).catch(() => {});
    }
    if (createdUserIds.length > 0) {
      await Promise.all([
        Notification.deleteMany({ recipientId: { $in: createdUserIds } }),
        NotificationEmailLog.deleteMany({ recipient_id: { $in: createdUserIds } }),
        User.deleteMany({ _id: { $in: createdUserIds } }),
      ]).catch(() => {});
    }
    if (createdEmails.length > 0) {
      await Promise.all([
        EmailDeliveryLog.deleteMany({ to: { $in: createdEmails } }),
        NotificationEmailLog.deleteMany({ recipient_email: { $in: createdEmails } }),
      ]).catch(() => {});
    }
    if (createdCouponIds.length > 0) {
      await CouponUsage.deleteMany({ coupon_id: { $in: createdCouponIds } }).catch(() => {});
      await Coupon.deleteMany({ _id: { $in: createdCouponIds } }).catch(() => {});
    }
    if (createdTourIds.length > 0) {
      await Tour.deleteMany({ _id: { $in: createdTourIds } }).catch(() => {});
    }

    await mongoose.disconnect();
  }

  console.log('\n===================================================================');
  console.log(`🏁 KẾT QUẢ FILE 4 (SCHEDULER JOBS): ${passed}/${passed + failed} TESTS PASSED (${skipped} SKIPPED)`);
  if (failed > 0) {
    console.error('❌ Danh sách FAIL:', failures);
    process.exit(1);
  }
  console.log('===================================================================\n');
}

runTests().catch((err) => {
  console.error('❌ Lỗi nghiêm trọng File 4:', err);
  process.exit(1);
});
