/**
 * Automated Integration Test — Tranh chấp chỗ đồng thời & Nhất quán slot (File 6)
 * Phủ các Test Case: TC-41.1, TC-41.2, TC-41.3
 * - Mock hoàn toàn Resend API
 * - Cleanup sạch toàn bộ dữ liệu test ở khối finally
 */
const path = require('path');
const assert = require('assert');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// 1. Mock Resend client
const resendClientPath = require.resolve('../src/infrastructure/mailer/resend.client');
require.cache[resendClientPath] = {
  id: resendClientPath,
  filename: resendClientPath,
  loaded: true,
  exports: {
    getResendClient: () => ({}),
    classifyResendError: () => 'permanent',
    sendRawEmail: async () => ({ messageId: 'mock_race_msg', id: 'mock_race_msg' }),
    sendBatchEmails: async (items = []) => ({ data: items.map((_, i) => ({ id: `mock_b_${i}` })), errors: [] }),
    sendMail: async () => ({ messageId: 'mock_race_m', id: 'mock_race_m' }),
  },
};

const { MONGO_URI } = require('../src/config/database.config');

const User = require('../src/modules/auth/models/user.model');
const Role = require('../src/modules/rbac/models/role.model');
const Category = require('../src/modules/tours/models/category.model');
const Tour = require('../src/modules/tours/models/tour.model');
const TourDeparture = require('../src/modules/departures/models/tourDeparture.model');
const Cart = require('../src/modules/cart/models/cart.model');
const Order = require('../src/modules/bookings/models/order.model');
const OrderLog = require('../src/modules/bookings/models/orderLog.model');
const Notification = require('../src/modules/notifications/models/notification.model');
const NotificationEmailLog = require('../src/infrastructure/mailer/notification-email-log.model');
const EmailDeliveryLog = require('../src/infrastructure/mailer/models/email-delivery-log.model');

const cartService = require('../src/modules/cart/services/cart.service');
const bookingService = require('../src/modules/bookings/services/booking.service');
const { cancelExpiredUnpaidOrders } = require('../src/modules/bookings/services/booking.helper');

const RUN_ID = Date.now().toString();
const createdUserIds = [];
const createdTourIds = [];
const createdDepartureIds = [];
const createdOrderIds = [];
const createdEmails = [];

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

async function runTests() {
  console.log('===================================================================');
  console.log('🚀 FILE 6: KIỂM THỬ TRANH CHẤP CHỖ ĐỒNG THỜI (RACE CONDITION)');
  console.log('   Phạm vi: TC-41.1, TC-41.2, TC-41.3');
  console.log('===================================================================\n');

  await mongoose.connect(MONGO_URI);

  try {
    const [customerRole, anyCategory] = await Promise.all([
      Role.findOne({ code: 'customer' }).lean(),
      Category.findOne({ deleted_at: null }).lean(),
    ]);
    assert(customerRole && anyCategory, 'Thiếu dữ liệu nền DB');

    const tour = await Tour.create({
      code: `F6-RACE-${RUN_ID}`,
      title: 'Nha Trang Test Concurrency 3N2Đ',
      category_id: anyCategory._id,
      category: 'DOMESTIC',
      region: 'MIEN_TRUNG',
      destination_location: 'Nha Trang',
      duration: '3N2Đ',
      original_price: 3500000,
      discount_percent: 0,
      sale_price: 3500000,
      main_image: 'https://example.com/nt.jpg',
      status: 'ACTIVE',
    });
    createdTourIds.push(tour._id);

    // Tạo 20 khách hàng test bằng insertMany (nhanh, tránh hash lặp 20 lần)
    const userDocs = Array.from({ length: 20 }, (_, i) => {
      const num = String(i + 1).padStart(2, '0');
      const email = `f6_race_${num}_${RUN_ID}@tourgo.test`;
      createdEmails.push(email);
      return {
        full_name: `Khách Race ${num}`,
        email,
        phone: `094${RUN_ID.slice(-5)}${num}`,
        password_hash: '$2a$10$mockhashedpasswordforracetestingonly0000000000000000',
        status: 'ACTIVE',
        roles: ['CUSTOMER'],
        role_id: customerRole._id,
      };
    });
    const insertedUsers = await User.insertMany(userDocs);
    insertedUsers.forEach((u) => createdUserIds.push(u._id));

    const prepareCheckoutTask = async (user, dep) => {
      await cartService.addItem(user._id, tour._id, {
        quantity_adult: 1,
        departure_id: dep._id.toString(),
      });
      const cart = await cartService.getCart(user._id);
      const itemId = cart.items[cart.items.length - 1]._id.toString();
      return () =>
        bookingService.createOrderFromCart(user._id, {
          customer_info: { full_name: user.full_name, phone: user.phone, email: user.email },
          selected_items: [itemId],
          departures: { [itemId]: dep._id.toString() },
          booking_customers: [
            { cart_item_id: itemId, full_name: user.full_name, phone: user.phone },
          ],
          payment_method: 'COUNTER',
          payment_type: 'FULL',
        });
    };

    // =====================================================================
    // TC-41.1: 2 khách hàng đặt đồng thời vào 1 chỗ cuối cùng
    // =====================================================================
    console.log('\n--- [TC-41.1] Tranh chấp 1 chỗ cuối cùng (2 request đồng thời) ---');
    const depRace1 = await TourDeparture.create({
      product_id: tour._id,
      start_datetime: vnDateOffset(25, 7),
      meeting_point: `Race 1 slot (${RUN_ID})`,
      total_slots: 1,
      booked_slots: 0,
      reserved_slots: 0,
      status: 'OPEN',
    });
    createdDepartureIds.push(depRace1._id);

    const task1 = await prepareCheckoutTask(insertedUsers[0], depRace1);
    const task2 = await prepareCheckoutTask(insertedUsers[1], depRace1);

    const res411 = await Promise.allSettled([task1(), task2()]);
    const ok411 = res411.filter((r) => r.status === 'fulfilled');
    const fail411 = res411.filter((r) => r.status === 'rejected');
    ok411.forEach((r) => createdOrderIds.push(r.value._id));

    const depRace1After = await TourDeparture.findById(depRace1._id).lean();
    const avail1 = depRace1After.total_slots - depRace1After.booked_slots - depRace1After.reserved_slots;
    check(
      'TC-41.1: Đúng 1 đơn thành công, 1 đơn bị từ chối; booked+reserved=1, available=0, status=FULL',
      ok411.length === 1 &&
        fail411.length === 1 &&
        depRace1After.booked_slots + depRace1After.reserved_slots === 1 &&
        avail1 === 0 &&
        depRace1After.status === 'FULL',
      `ok=${ok411.length}, fail=${fail411.length}, reserved=${depRace1After.reserved_slots}, status=${depRace1After.status}`
    );

    // =====================================================================
    // TC-41.2: 20 khách hàng đặt đồng thời vào 5 chỗ trống
    // =====================================================================
    console.log('\n--- [TC-41.2] Tranh chấp 5 chỗ trống (20 request đồng thời) ---');
    const depRace5 = await TourDeparture.create({
      product_id: tour._id,
      start_datetime: vnDateOffset(26, 7),
      meeting_point: `Race 5 slots (${RUN_ID})`,
      total_slots: 5,
      booked_slots: 0,
      reserved_slots: 0,
      status: 'OPEN',
    });
    createdDepartureIds.push(depRace5._id);

    // Dọn cart của 2 user đầu trước khi chuẩn bị 20 giỏ hàng
    await Cart.deleteMany({ user_id: { $in: createdUserIds } });
    const tasks20 = [];
    for (const u of insertedUsers) {
      tasks20.push(await prepareCheckoutTask(u, depRace5));
    }

    const res412 = await Promise.allSettled(tasks20.map((fn) => fn()));
    const ok412 = res412.filter((r) => r.status === 'fulfilled');
    const fail412 = res412.filter((r) => r.status === 'rejected');
    const winningOrders = ok412.map((r) => r.value);
    winningOrders.forEach((o) => createdOrderIds.push(o._id));

    const depRace5After = await TourDeparture.findById(depRace5._id).lean();
    const dbOrderCount5 = await Order.countDocuments({ 'items.departure_id': depRace5._id });
    const avail5 = depRace5After.total_slots - depRace5After.booked_slots - depRace5After.reserved_slots;
    const writeConflictCount = fail412.filter((r) => /Write\s*conflict|TransientTransactionError/i.test(String(r.reason?.message || ''))).length;
    const outOfSlotCount = fail412.length - writeConflictCount;
    const sampleFailReason = fail412[0]?.reason?.message || 'none';

    check(
      'TC-41.2 (An toàn không overbooking): Không vượt 5 chỗ, available_slots >= 0, Order DB === reserved_slots',
      ok412.length <= 5 && dbOrderCount5 === ok412.length && depRace5After.reserved_slots === ok412.length && avail5 >= 0,
      `ok=${ok412.length}, dbOrders=${dbOrderCount5}, reserved=${depRace5After.reserved_slots}, avail=${avail5}`
    );
    check(
      'TC-41.2 (Đủ 5/5 chỗ khi 20 request đồng thời — kiểm tra retry WriteConflict trên ReplicaSet)',
      ok412.length === 5 && fail412.length === 15 && avail5 === 0,
      `ok=${ok412.length}/5, fail=${fail412.length} (WriteConflict=${writeConflictCount}, Other=${outOfSlotCount}), avail=${avail5}, sampleErr="${sampleFailReason}"`
    );

    // =====================================================================
    // TC-41.3: Nhất quán nhả chỗ (3 đơn quá hạn) & chốt chỗ (2 đơn PAID) đồng thời
    // =====================================================================
    console.log('\n--- [TC-41.3] Nhả chỗ 3 đơn hết hạn song song chốt chỗ 2 đơn PAID ---');
    const depRace5C = await TourDeparture.create({
      product_id: tour._id,
      start_datetime: vnDateOffset(27, 7),
      meeting_point: `Race 5C release-confirm (${RUN_ID})`,
      total_slots: 5,
      booked_slots: 0,
      reserved_slots: 0,
      status: 'OPEN',
    });
    createdDepartureIds.push(depRace5C._id);

    await Cart.deleteMany({ user_id: { $in: createdUserIds } });
    const seqOrders = [];
    for (let i = 0; i < 5; i++) {
      const fn = await prepareCheckoutTask(insertedUsers[i], depRace5C);
      const ord = await fn();
      seqOrders.push(ord);
      createdOrderIds.push(ord._id);
    }

    const expiredIds = seqOrders.slice(0, 3).map((o) => o._id);
    const paidIds = seqOrders.slice(3, 5).map((o) => o._id);

    await Order.updateMany(
      { _id: { $in: expiredIds } },
      { $set: { payment_expires_at: new Date(Date.now() - 60 * 1000) } }
    );

    await Promise.all([
      cancelExpiredUnpaidOrders(),
      bookingService.updateOrderStatus(paidIds[0], { payment_status: 'PAID' }),
      bookingService.updateOrderStatus(paidIds[1], { payment_status: 'PAID' }),
    ]);

    const depRace5Final = await TourDeparture.findById(depRace5C._id).lean();
    const availFinal = depRace5Final.total_slots - depRace5Final.booked_slots - depRace5Final.reserved_slots;
    const cancelledCount = await Order.countDocuments({ _id: { $in: expiredIds }, order_status: 'CANCELLED' });
    const confirmedCount = await Order.countDocuments({ _id: { $in: paidIds }, order_status: 'CONFIRMED' });
    check(
      'TC-41.3: Nhất quán sau nhả 3 & chốt 2 -> booked=2, reserved=0, available=3, status=OPEN',
      cancelledCount === 3 &&
        confirmedCount === 2 &&
        depRace5Final.booked_slots === 2 &&
        depRace5Final.reserved_slots === 0 &&
        availFinal === 3 &&
        depRace5Final.status === 'OPEN',
      `booked=${depRace5Final.booked_slots}, reserved=${depRace5Final.reserved_slots}, avail=${availFinal}, status=${depRace5Final.status}`
    );
  } finally {
    if (createdOrderIds.length > 0) {
      await Promise.all([
        OrderLog.deleteMany({ order_id: { $in: createdOrderIds } }),
        Notification.deleteMany({ 'metadata.orderId': { $in: createdOrderIds.map((id) => id.toString()) } }),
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
    if (createdDepartureIds.length > 0) {
      await TourDeparture.deleteMany({ _id: { $in: createdDepartureIds } }).catch(() => {});
    }
    if (createdTourIds.length > 0) {
      await Tour.deleteMany({ _id: { $in: createdTourIds } }).catch(() => {});
    }

    await mongoose.disconnect();
  }

  console.log('\n===================================================================');
  console.log(`🏁 KẾT QUẢ FILE 6 (CONCURRENCY & RACE CONDITION): ${passed}/${passed + failed} TESTS PASSED`);
  if (failed > 0) {
    console.error('❌ Danh sách FAIL:', failures);
    process.exit(1);
  }
  console.log('===================================================================\n');
}

runTests().catch((err) => {
  console.error('❌ Lỗi nghiêm trọng File 6:', err);
  process.exit(1);
});
