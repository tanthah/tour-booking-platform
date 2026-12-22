/**
 * Kiểm thử tự động (không phụ thuộc DB) cho Phase 25:
 * - Xác minh Express app khởi động sạch sau khi gỡ toàn bộ 34 file re-export tạm
 * - Xác minh song song toàn bộ nhóm route /api/* và alias /api/v1/* (MED-05 / Q6)
 * - Xác minh Webhook ZaloPay HMAC trên cả /api/payments/zalopay/callback & /api/v1/webhooks/zalopay
 * - Xác minh các policy & utility cốt lõi (booking.policy, payments, cancellations, RBAC permission-keys)
 */
const assert = require('assert');
const crypto = require('crypto');
const http = require('http');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'tourgo-unit-test-secret';
process.env.ZALOPAY_APP_ID = process.env.ZALOPAY_APP_ID || '2553';
process.env.ZALOPAY_KEY1 = process.env.ZALOPAY_KEY1 || 'PcY4iZIKFCIdgZvA6ueMcMHHUbRLYjPL';
process.env.ZALOPAY_KEY2 = process.env.ZALOPAY_KEY2 || 'kLtgPl8HHhfvMuDHPwKfgfsY4Ydm9eIz';

const app = require('../src/app');
const {
  getBookingPolicy,
  getCancelFeePercent,
  calculateRefundAmount,
} = require('../src/modules/bookings/services/booking.policy');
const paymentService = require('../src/modules/payments/services/payment.service');
const cancellationService = require('../src/modules/cancellations/services/cancellation.service');
const {
  verifyCallbackMac,
  generateRefundMac,
  generateQueryRefundMac,
} = require('../src/infrastructure/zalopay/zalopay-signature.util');
const {
  refundZaloPayTransaction,
  queryZaloPayRefundStatus,
  normalizeRefundResponse,
} = require('../src/infrastructure/zalopay/zalopay.client');
const { allocateRefundAcrossPayments } = require('../src/modules/payments/services/payment-refund.service');
const { PERMISSIONS, ALL_PERMISSIONS, PERMISSION_META } = require('../src/common/constants/permission-keys');

function requestJson(port, method, urlPath, bodyObj = null) {
  return new Promise((resolve, reject) => {
    const payload = bodyObj ? JSON.stringify(bodyObj) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: urlPath,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(data);
          } catch {
            // non-JSON response
          }
          resolve({ status: res.statusCode, json, raw: data });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  let assertions = 0;

  // 1. Permission catalog integrity
  assert.ok(ALL_PERMISSIONS.length >= 60, 'Expected >= 60 permission keys');
  for (const code of ALL_PERMISSIONS) {
    assert.ok(PERMISSION_META[code], `Missing PERMISSION_META for ${code}`);
  }
  assert.strictEqual(PERMISSIONS.PAYMENT_VIEW, 'payment.view');
  assert.strictEqual(PERMISSIONS.BOOKING_CANCEL_REVIEW, 'booking.cancel_review');
  assert.strictEqual(PERMISSIONS.REFUND_APPROVE, 'refund.approve');
  assert.strictEqual(PERMISSIONS.REFUND_PROCESS, 'refund.process');
  assertions += 4;

  // 2. Booking & cancellation policy checks (cutoff <=5, full-only 6-18, deposit >=19 with D-16 deadline)
  const d25 = new Date(Date.now() + 25 * 86400000);
  const d19 = new Date(Date.now() + 19 * 86400000);
  const d18 = new Date(Date.now() + 18 * 86400000);
  const d16 = new Date(Date.now() + 16 * 86400000);
  const d10 = new Date(Date.now() + 10 * 86400000);
  const d6 = new Date(Date.now() + 6 * 86400000);
  const d5 = new Date(Date.now() + 5 * 86400000);
  const d3 = new Date(Date.now() + 3 * 86400000);

  assert.strictEqual(getBookingPolicy(d25).allowDeposit, true);
  assert.strictEqual(getBookingPolicy(d19).allowDeposit, true);
  assert.ok(getBookingPolicy(d19).paymentDeadline instanceof Date);
  assert.strictEqual(getBookingPolicy(d18).canBook, true);
  assert.strictEqual(getBookingPolicy(d18).allowDeposit, false);
  assert.strictEqual(getBookingPolicy(d16).canBook, true);
  assert.strictEqual(getBookingPolicy(d16).allowDeposit, false);
  assert.strictEqual(getBookingPolicy(d10).allowDeposit, false);
  assert.strictEqual(getBookingPolicy(d10).canBook, true);
  assert.strictEqual(getBookingPolicy(d6).canBook, true);
  assert.strictEqual(getBookingPolicy(d6).allowDeposit, false);
  assert.strictEqual(getBookingPolicy(d5).canBook, false);
  assert.strictEqual(getBookingPolicy(d3).canBook, false);
  assert.strictEqual(getCancelFeePercent(d25), 3);
  assert.strictEqual(getCancelFeePercent(d16), 25);
  assert.strictEqual(getCancelFeePercent(d10), 75);
  assert.strictEqual(getCancelFeePercent(d3), 100);
  assert.strictEqual(calculateRefundAmount(10000000, 10000000, 25).refundAmount, 7500000);
  assert.strictEqual(calculateRefundAmount(3000000, 10000000, 50).refundAmount, 0);
  assert.strictEqual(
    paymentService.resolvePaymentAmount(
      { payment_status: 'PENDING', total_amount: 10000000, deposit_amount: 3000000, remaining_amount: 10000000 },
      'deposit'
    ),
    3000000
  );
  assert.strictEqual(
    cancellationService.estimateCancellationFee({
      total_amount: 10000000,
      paid_amount: 10000000,
      items: [{ departure_date: d25 }],
    }).refundAmount,
    9700000
  );
  assert.strictEqual(verifyCallbackMac('{"test":1}', 'wrong_mac'), false);
  assertions += 22;

  // 2a. Offline unit tests: unpaid hold auto-cancel, late ZaloPay callback on CANCELLED order,
  //     and auto-complete / manual complete guard (Items 1 & 3)
  {
    const Order = require('../src/modules/bookings/models/order.model');
    const OrderLog = require('../src/modules/bookings/models/orderLog.model');
    const Payment = require('../src/modules/payments/models/payment.model');
    const Refund = require('../src/modules/cancellations/models/refund.model');
    const CancellationRequest = require('../src/modules/cancellations/models/cancellationRequest.model');
    const TourDeparture = require('../src/modules/departures/models/tourDeparture.model');
    const TourJourney = require('../src/modules/journeys/models/tourJourney.model');
    const departureSlotService = require('../src/modules/departures/services/departure-slot.service');
    const couponService = require('../src/modules/promotions/services/coupon.service');
    const notificationService = require('../src/modules/notifications/services/notification.service');
    const bookingHelper = require('../src/modules/bookings/services/booking.helper');
    const bookingAdminService = require('../src/modules/bookings/services/booking-admin.service');

    // --- Test A: cancelExpiredUnpaidOrders (skips active QR, cancels expired & legacy hanging) ---
    const origOrderFind = Order.find;
    const origOrderFindOneAndUpdate = Order.findOneAndUpdate;
    const origPaymentExists = Payment.exists;
    const origReleaseSlots = departureSlotService.releaseSlotsForItems;
    const origReleaseCoupon = couponService.releaseCouponReservation;
    const origOrderLogCreate = OrderLog.create;
    const origSendCustNotif = notificationService.sendCustomerNotification;

    const cancelledIds = [];
    const releasedSlotOrders = [];
    const releasedCouponOrderIds = [];
    try {
      const mockCandidates = [
        {
          _id: 'ord_expired_no_qr',
          order_code: 'ORD-EXP-1',
          user_id: 'u1',
          items: [{ departure_id: 'dep1', quantity: 2, tour_name: 'Đà Nẵng' }],
          payment_expires_at: new Date(Date.now() - 60000),
          created_at: new Date(Date.now() - 40 * 60000),
        },
        {
          _id: 'ord_expired_has_qr',
          order_code: 'ORD-QR-2',
          user_id: 'u1',
          items: [{ departure_id: 'dep1', quantity: 1, tour_name: 'Đà Nẵng' }],
          payment_expires_at: new Date(Date.now() - 60000),
          created_at: new Date(Date.now() - 40 * 60000),
        },
        {
          _id: 'ord_legacy_hanging',
          order_code: 'ORD-OLD-3',
          user_id: 'u2',
          items: [{ departure_id: 'dep1', quantity: 3, tour_name: 'Phú Quốc' }],
          payment_expires_at: null,
          created_at: new Date(Date.now() - 120 * 60000),
        },
      ];

      Order.find = () => ({
        select() { return this; },
        async lean() { return mockCandidates; },
      });
      Payment.exists = async (q) => (q.order_id === 'ord_expired_has_qr' ? { _id: 'pay_live' } : null);
      Order.findOneAndUpdate = async (filter, update) => {
        const found = mockCandidates.find((c) => c._id === filter._id);
        if (!found) return null;
        cancelledIds.push(found._id);
        return { ...found, ...update.$set, payment_status: 'PENDING' };
      };
      departureSlotService.releaseSlotsForItems = async (items) => {
        releasedSlotOrders.push(items[0].quantity);
      };
      couponService.releaseCouponReservation = async (orderId) => {
        releasedCouponOrderIds.push(orderId);
      };
      OrderLog.create = async () => ({ _id: 'log1' });
      notificationService.sendCustomerNotification = async () => null;

      const res = await bookingHelper.cancelExpiredUnpaidOrders();
      assert.strictEqual(res.expiredCount, 2, 'Must cancel expired + legacy hanging, skip active QR');
      assert.deepStrictEqual(cancelledIds, ['ord_expired_no_qr', 'ord_legacy_hanging']);
      assert.deepStrictEqual(releasedSlotOrders, [2, 3]);
      assert.deepStrictEqual(releasedCouponOrderIds, ['ord_expired_no_qr', 'ord_legacy_hanging']);
      assertions += 4;
    } finally {
      Order.find = origOrderFind;
      Order.findOneAndUpdate = origOrderFindOneAndUpdate;
      Payment.exists = origPaymentExists;
      departureSlotService.releaseSlotsForItems = origReleaseSlots;
      couponService.releaseCouponReservation = origReleaseCoupon;
      OrderLog.create = origOrderLogCreate;
      notificationService.sendCustomerNotification = origSendCustNotif;
    }

    // --- Test B: Late ZaloPay callback on CANCELLED order creates 100% Refund and does NOT revive order ---
    const origPayFindOneAndUpdate = Payment.findOneAndUpdate;
    const origOrderFindById = Order.findById;
    const origRefundFindOne = Refund.findOne;
    const origRefundCreate = Refund.create;
    const origLogCreate2 = OrderLog.create;
    const origNotifyAdmins = notificationService.notifyAdminsByPermission;
    const origConfirmSlots = departureSlotService.confirmSlotsForItems;

    let slotsConfirmedOnCancelled = false;
    let createdRefundPayload = null;
    let adminNotified = false;
    try {
      Payment.findOneAndUpdate = async (filter, update) => {
        assert.ok(Array.isArray(filter.status?.$in) && filter.status.$in.includes('expired'));
        return {
          _id: 'pay_late_1',
          order_id: 'ord_cancelled_1',
          customer_id: 'u1',
          amount: 3000000,
          payment_type: 'deposit',
          app_trans_id: '261217_late1',
          ...update.$set,
        };
      };
      const cancelledOrderDoc = {
        _id: 'ord_cancelled_1',
        order_code: 'ORD-LATE-1',
        user_id: 'u1',
        order_status: 'CANCELLED',
        payment_status: 'FAILED',
        paid_amount: 0,
        total_amount: 10000000,
        items: [{ departure_id: 'dep1', quantity: 2, tour_name: 'Đà Nẵng' }],
        async save() { return this; },
      };
      Order.findById = async () => cancelledOrderDoc;
      Refund.findOne = async () => null;
      Refund.create = async (doc) => {
        createdRefundPayload = doc;
        return { _id: 'ref_late_1', ...doc };
      };
      OrderLog.create = async () => ({ _id: 'log_late' });
      notificationService.notifyAdminsByPermission = async () => {
        adminNotified = true;
        return [];
      };
      departureSlotService.confirmSlotsForItems = async () => {
        slotsConfirmedOnCancelled = true;
      };

      const lateRes = await paymentService.updateOrderOnPaymentSuccess(
        { _id: 'pay_late_1', status: 'expired' },
        'zp_999',
        { return_code: 1 }
      );
      assert.strictEqual(lateRes.status, 'success');
      assert.strictEqual(cancelledOrderDoc.order_status, 'CANCELLED', 'Cancelled order must NOT be revived');
      assert.strictEqual(cancelledOrderDoc.paid_amount, 3000000);
      assert.strictEqual(slotsConfirmedOnCancelled, false, 'Must NOT confirm slots for cancelled order');
      assert.ok(createdRefundPayload && createdRefundPayload.refund_amount === 3000000 && createdRefundPayload.status === 'PENDING');
      assert.strictEqual(adminNotified, true);
      assertions += 7;
    } finally {
      Payment.findOneAndUpdate = origPayFindOneAndUpdate;
      Order.findById = origOrderFindById;
      Refund.findOne = origRefundFindOne;
      Refund.create = origRefundCreate;
      OrderLog.create = origLogCreate2;
      notificationService.notifyAdminsByPermission = origNotifyAdmins;
      departureSlotService.confirmSlotsForItems = origConfirmSlots;
    }

    // --- Test C: Auto-complete CONFIRMED orders on journey completion & manual COMPLETED guard ---
    const origOrderFindC = Order.find;
    const origOrderUpdateMany = Order.updateMany;
    const origOrderLogInsertMany = OrderLog.insertMany;
    const origCancelDistinct = CancellationRequest.distinct;
    const origCancelExists = CancellationRequest.exists;
    const origJourneyFindOne = TourJourney.findOne;
    const origDepFindById = TourDeparture.findById;

    let updatedOrderIds = [];
    try {
      Order.find = (q) => {
        assert.strictEqual(q.order_status, 'CONFIRMED', 'Auto-complete must query only CONFIRMED orders');
        return {
          select() { return this; },
          async lean() { return [{ _id: 'ord_conf_ok' }, { _id: 'ord_conf_cancelling' }]; },
        };
      };
      CancellationRequest.distinct = async () => ['ord_conf_cancelling'];
      Order.updateMany = async (filter) => {
        updatedOrderIds = filter._id.$in;
        return { modifiedCount: updatedOrderIds.length };
      };
      OrderLog.insertMany = async () => [];

      const autoRes = await bookingAdminService.completeEligibleOrdersForDeparture({
        departureId: 'dep_done_1',
        journeyId: 'j_done_1',
        actorId: 'guide_1',
      });
      assert.strictEqual(autoRes.completedCount, 1);
      assert.deepStrictEqual(updatedOrderIds, ['ord_conf_ok']);

      // Manual guard: block non-CONFIRMED, block pending cancel, block unfinished journey, allow COMPLETED journey
      await assert.rejects(
        () => bookingAdminService.assertOrderCanBeMarkedCompleted({ _id: 'o1', order_status: 'AWAITING_STAFF' }),
        (err) => err.statusCode === 400
      );

      CancellationRequest.exists = async () => ({ _id: 'cr1' });
      await assert.rejects(
        () => bookingAdminService.assertOrderCanBeMarkedCompleted({ _id: 'o2', order_status: 'CONFIRMED', items: [] }),
        (err) => err.statusCode === 400
      );

      CancellationRequest.exists = async () => null;
      TourJourney.findOne = () => ({ select() { return this; }, async lean() { return { status: 'IN_PROGRESS' }; } });
      TourDeparture.findById = () => ({ select() { return this; }, async lean() { return { status: 'OPEN' }; } });
      await assert.rejects(
        () =>
          bookingAdminService.assertOrderCanBeMarkedCompleted({
            _id: 'o3',
            order_status: 'CONFIRMED',
            items: [{ departure_id: 'dep_running' }],
          }),
        (err) => err.statusCode === 400
      );

      TourJourney.findOne = () => ({ select() { return this; }, async lean() { return { status: 'COMPLETED', completed_at: new Date() }; } });
      await bookingAdminService.assertOrderCanBeMarkedCompleted({
        _id: 'o4',
        order_status: 'CONFIRMED',
        items: [{ departure_id: 'dep_finished' }],
      });
      assertions += 7;
    } finally {
      Order.find = origOrderFindC;
      Order.updateMany = origOrderUpdateMany;
      OrderLog.insertMany = origOrderLogInsertMany;
      CancellationRequest.distinct = origCancelDistinct;
      CancellationRequest.exists = origCancelExists;
      TourJourney.findOne = origJourneyFindOne;
      TourDeparture.findById = origDepFindById;
    }
  }

  // 2b. ZaloPay Refund MAC, safe HTML handling, Sandbox TPE 403 fallback & multi-payment allocation
  {
    const key1 = process.env.ZALOPAY_KEY1;
    const sampleRefund = {
      app_id: 2554,
      m_refund_id: '261214_2554_123456',
      zp_trans_id: '261214000000111',
      amount: 500000,
      description: 'Hoàn tiền tour #ORD-01',
      timestamp: 1797264000000,
    };
    const expectedMac = crypto
      .createHmac('sha256', key1)
      .update('2554|261214000000111|500000|Hoàn tiền tour #ORD-01|1797264000000')
      .digest('hex');
    assert.strictEqual(generateRefundMac(sampleRefund, key1), expectedMac);

    const expectedMacWithFee = crypto
      .createHmac('sha256', key1)
      .update('2554|261214000000111|500000|10000|Hoàn tiền tour #ORD-01|1797264000000')
      .digest('hex');
    assert.strictEqual(
      generateRefundMac({ ...sampleRefund, refund_fee_amount: 10000 }, key1),
      expectedMacWithFee
    );

    const expectedQueryMac = crypto
      .createHmac('sha256', key1)
      .update('2554|261214_2554_123456|1797264000000')
      .digest('hex');
    assert.strictEqual(
      generateQueryRefundMac(
        { app_id: 2554, m_refund_id: '261214_2554_123456', timestamp: 1797264000000 },
        key1
      ),
      expectedQueryMac
    );
    assertions += 3;

    // Multi-payment allocation (deposit 3M + remaining 7M, refund 8M -> 7M + 1M)
    const allocSplit = allocateRefundAcrossPayments(
      [
        { _id: 'p2', zp_trans_id: 'zp_rem', amount: 7000000 },
        { _id: 'p1', zp_trans_id: 'zp_dep', amount: 3000000 },
      ],
      8000000
    );
    assert.strictEqual(allocSplit.length, 2);
    assert.strictEqual(allocSplit[0].amount, 7000000);
    assert.strictEqual(allocSplit[1].amount, 1000000);

    // Single payment match preferred when one payment covers full refund
    const allocSingle = allocateRefundAcrossPayments(
      [
        { _id: 'p2', zp_trans_id: 'zp_rem', amount: 7000000 },
        { _id: 'p1', zp_trans_id: 'zp_dep', amount: 3000000 },
      ],
      5000000
    );
    assert.strictEqual(allocSingle.length, 1);
    assert.strictEqual(allocSingle[0].payment._id, 'p2');
    assert.strictEqual(allocSingle[0].amount, 5000000);

    assert.throws(
      () =>
        allocateRefundAcrossPayments([{ _id: 'p1', zp_trans_id: '', amount: 5000000 }], 1000000),
      /zp_trans_id/
    );
    assertions += 7;

    // Mock fetch: Sandbox /v2/refund HTTP 403 HTML -> automatic fallback to Sandbox TPE partialrefund
    const origFetch = global.fetch;
    const origRefundEndpoint = process.env.ZALOPAY_REFUND_ENDPOINT;
    try {
      const calls = [];
      process.env.ZALOPAY_REFUND_ENDPOINT = 'https://sb-openapi.zalopay.vn/v2/refund';
      global.fetch = async (url, opts) => {
        calls.push({ url: String(url), opts });
        if (String(url).includes('/v2/refund')) {
          return {
            ok: false,
            status: 403,
            text: async () =>
              '<html><head><title> 403 Error - Permission Denied</title></head><body>403</body></html>',
          };
        }
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              returncode: 1,
              returnmessage: 'Giao dịch thành công',
              refundid: 99887766,
            }),
        };
      };

      const fallbackRes = await refundZaloPayTransaction({
        m_refund_id: '261214_2553_112233',
        zp_trans_id: '261214000000222',
        amount: 250000,
        description: 'Hoàn tiền test fallback',
      });
      assert.strictEqual(calls.length, 2);
      assert.ok(calls[1].url.includes('sandbox.zalopay.com.vn/v001/tpe/partialrefund'));
      assert.strictEqual(fallbackRes.return_code, 1);
      assert.strictEqual(fallbackRes.zp_refund_id, '99887766');
      assert.strictEqual(fallbackRes.gateway_channel, 'sandbox_tpe_v1');

      // Sandbox TPE v1 returncode=2 ("Giao dịch đang refund!") -> normalized to v2 return_code=3 (PROCESSING)
      global.fetch = async (url) => {
        if (String(url).includes('/v2/refund')) {
          return {
            ok: false,
            status: 403,
            text: async () => '<html><title>403 Forbidden</title></html>',
          };
        }
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              returncode: 2,
              returnmessage: 'Giao dịch đang refund!',
              refundid: 261215000000119,
            }),
        };
      };
      const tpeProcessingRes = await refundZaloPayTransaction({
        m_refund_id: '261215_2554_112233',
        zp_trans_id: '261215000000118',
        amount: 743750,
        description: 'Hoàn tiền TPE v1 đang xử lý',
      });
      assert.strictEqual(tpeProcessingRes.return_code, 3);
      assert.strictEqual(tpeProcessingRes.raw_return_code, 2);
      assert.strictEqual(tpeProcessingRes.zp_refund_id, '261215000000119');
      assert.strictEqual(tpeProcessingRes.gateway_channel, 'sandbox_tpe_v1');

      // Sandbox TPE v1 query_refund returncode=2 -> normalized to v2 return_code=3 (PROCESSING)
      global.fetch = async (url) => {
        if (String(url).includes('/v2/query_refund')) {
          return {
            ok: false,
            status: 403,
            text: async () => '<html><title>403 Forbidden</title></html>',
          };
        }
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              returncode: 2,
              returnmessage: 'Giao dịch đang refund!',
            }),
        };
      };
      const tpeQueryProcessingRes = await queryZaloPayRefundStatus('261215_2554_112233');
      assert.strictEqual(tpeQueryProcessingRes.return_code, 3);
      assert.strictEqual(tpeQueryProcessingRes.raw_return_code, 2);
      assert.strictEqual(tpeQueryProcessingRes.gateway_channel, 'sandbox_tpe_v1_query');

      // Ensure TPE v1 negative codes stay FAIL and OpenAPI v2 return_code=2 stays FAIL (not mapped to 3)
      const tpeFailedRes = normalizeRefundResponse(
        { returncode: -13, returnmessage: 'Quá thời hạn cho phép refund.' },
        { gateway_channel: 'sandbox_tpe_v1' }
      );
      assert.strictEqual(tpeFailedRes.return_code, -13);
      assert.strictEqual(tpeFailedRes.raw_return_code, -13);

      const v2FailedRes = normalizeRefundResponse(
        { return_code: 2, return_message: 'Giao dịch thất bại', sub_return_code: -14 },
        { gateway_channel: 'openapi_v2' }
      );
      assert.strictEqual(v2FailedRes.return_code, 2);
      assert.strictEqual(v2FailedRes.raw_return_code, 2);

      const v2QueryFailedRes = normalizeRefundResponse(
        { return_code: 2, return_message: 'Hoàn tiền thất bại' },
        { gateway_channel: 'openapi_v2_query' }
      );
      assert.strictEqual(v2QueryFailedRes.return_code, 2);
      assertions += 12;

      // Production endpoint must NEVER fall back to Sandbox TPE on HTTP 403 HTML
      process.env.ZALOPAY_REFUND_ENDPOINT = 'https://openapi.zalopay.vn/v2/refund';
      const prodCalls = [];
      global.fetch = async (url) => {
        prodCalls.push(String(url));
        return {
          ok: false,
          status: 403,
          text: async () =>
            '<html><head><title>403 Error - Permission Denied</title></head><body>403</body></html>',
        };
      };
      await assert.rejects(
        () =>
          refundZaloPayTransaction({
            m_refund_id: '261214_2553_445566',
            zp_trans_id: '261214000000333',
            amount: 250000,
            description: 'Hoàn tiền prod test',
          }),
        (err) =>
          err.statusCode === 502 &&
          err.message.includes('HTTP 403') &&
          !err.message.includes("Unexpected token '<'")
      );
      assert.strictEqual(prodCalls.length, 1);
      assertions += 7;
    } finally {
      global.fetch = origFetch;
      if (origRefundEndpoint === undefined) {
        delete process.env.ZALOPAY_REFUND_ENDPOINT;
      } else {
        process.env.ZALOPAY_REFUND_ENDPOINT = origRefundEndpoint;
      }
    }
  }

  // 3. Parallel /api/* + /api/v1/* routing smoke tests
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();

  try {
    const health = await requestJson(port, 'GET', '/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.json?.status, 'OK');
    assertions += 2;

    // Webhooks & public Newsletter routes: both /api and /api/v1 must respond as mounted
    for (const whPath of ['/api/payments/zalopay/callback', '/api/v1/webhooks/zalopay']) {
      const res = await requestJson(port, 'POST', whPath, {
        data: JSON.stringify({ app_trans_id: '261206_000001' }),
        mac: 'invalid_hmac_signature',
      });
      assert.strictEqual(res.status, 200, `${whPath} must return HTTP 200`);
      assert.strictEqual(res.json?.return_code, -1, `${whPath} must reject invalid HMAC`);
      assertions += 2;
    }

    for (const nlPath of ['/api/newsletter/subscribe', '/api/v1/customer/newsletter/subscribe']) {
      const res = await requestJson(port, 'POST', nlPath, { email: 'invalid@x.c' });
      assert.strictEqual(res.status, 400, `${nlPath} must validate invalid email with HTTP 400`);
      assertions += 1;
    }

    for (const invalidBannerPath of [
      '/api/page-banners/public/invalid-page',
      '/api/v1/page-banners/public/invalid-page',
    ]) {
      const res = await requestJson(port, 'GET', invalidBannerPath);
      assert.strictEqual(res.status, 400, `${invalidBannerPath} must validate pageKey with HTTP 400`);
      assertions += 1;
    }

    // Protected route pairs (/api/* and /api/v1/*) must both return 401 when unauthenticated (never 404)
    const oid = '507f1f77bcf86cd799439011';
    const protectedEndpoints = [
      // Auth & Profile
      ['GET', '/api/auth/me'],
      ['GET', '/api/v1/customer/profile'],
      // Dashboard
      ['GET', '/api/admin/dashboard/overview'],
      ['GET', '/api/v1/admin/dashboard/overview'],
      // RBAC, Staff, Customers, Audit
      ['GET', '/api/admin/departments'],
      ['GET', '/api/v1/admin/departments'],
      ['GET', '/api/admin/permissions'],
      ['GET', '/api/v1/admin/permissions'],
      ['GET', '/api/admin/staff'],
      ['GET', '/api/v1/admin/staff'],
      ['GET', '/api/manage/team'],
      ['GET', '/api/v1/admin/manage/team'],
      ['GET', '/api/admin/customers'],
      ['GET', '/api/v1/admin/customers'],
      ['GET', '/api/admin/audit-logs'],
      ['GET', '/api/v1/admin/audit-logs'],
      // Bookings & Cart & Wishlist
      ['GET', '/api/cart'],
      ['GET', '/api/v1/customer/cart'],
      ['GET', '/api/wishlist'],
      ['GET', '/api/v1/customer/wishlist'],
      ['GET', '/api/orders'],
      ['GET', '/api/v1/customer/bookings'],
      ['GET', '/api/orders/admin/list'],
      ['GET', '/api/v1/admin/bookings/list'],
      // Payments
      ['POST', '/api/payments/zalopay/create'],
      ['POST', '/api/v1/customer/payments/zalopay/create'],
      ['GET', '/api/admin/payments'],
      ['GET', '/api/v1/admin/payments'],
      // Cancellations & Refunds
      ['PATCH', `/api/orders/${oid}/cancel`],
      ['POST', `/api/v1/customer/cancellations/orders/${oid}`],
      ['GET', '/api/admin/cancellations'],
      ['GET', '/api/v1/admin/cancellations'],
      ['GET', '/api/orders/admin/refunds'],
      ['GET', '/api/v1/admin/cancellations/refunds'],
      // Notifications
      ['GET', '/api/notifications'],
      ['GET', '/api/v1/customer/notifications'],
      ['GET', '/api/notifications/admin'],
      ['GET', '/api/v1/admin/notifications'],
      // Journeys & Albums
      ['GET', '/api/journeys/my'],
      ['GET', '/api/v1/customer/journeys/my'],
      ['GET', '/api/admin/journeys'],
      ['GET', '/api/v1/admin/journeys'],
      ['GET', '/api/souvenirs/my-cards'],
      ['GET', '/api/v1/customer/albums/my-cards'],
      // News, Promotions, Tours, Reviews, Support, Upload
      ['GET', '/api/categories/active'],
      ['GET', '/api/v1/categories/active'],
      ['GET', '/api/admin/article-categories/active'],
      ['GET', '/api/v1/admin/news-categories/active'],
      ['GET', '/api/admin/articles'],
      ['GET', '/api/v1/admin/news'],
      ['GET', '/api/coupons/admin'],
      ['GET', '/api/v1/admin/promotions'],
      ['GET', '/api/v1/admin/tours'],
      ['GET', `/api/v1/admin/tours/${oid}/departures`],
      ['GET', '/api/v1/admin/reviews'],
      ['GET', '/api/v1/admin/support/contacts'],
      ['GET', '/api/home-banners'],
      ['GET', '/api/v1/home-banners'],
      ['GET', '/api/page-banners'],
      ['GET', '/api/v1/page-banners'],
      ['PUT', '/api/page-banners/promotions'],
      ['PUT', '/api/v1/page-banners/promotions'],
      ['POST', '/api/upload/image'],
      ['POST', '/api/v1/upload/image'],
      ['POST', '/api/upload/audio'],
      ['POST', '/api/v1/upload/audio'],
      // Emails Composer & Delivery Logs (Phase 3)
      ['GET', '/api/admin/emails/quota'],
      ['GET', '/api/v1/admin/emails/quota'],
      ['GET', '/api/admin/emails/campaigns'],
      ['GET', '/api/v1/admin/emails/campaigns'],
      ['GET', '/api/admin/emails/logs'],
      ['GET', '/api/v1/admin/emails/logs'],
      ['GET', '/api/admin/emails/subscribers'],
      ['GET', '/api/v1/admin/emails/subscribers'],
      ['POST', '/api/admin/emails/preview-recipients'],
      ['POST', '/api/v1/admin/emails/preview-recipients'],
    ];

    for (const [method, urlPath] of protectedEndpoints) {
      const res = await requestJson(
        port,
        method,
        urlPath,
        ['POST', 'PATCH', 'PUT'].includes(method) ? {} : null
      );
      assert.strictEqual(
        res.status,
        401,
        `Expected 401 (unauthenticated) for ${method} ${urlPath}, got ${res.status}`
      );
      assertions += 1;
    }

    // 4. Regression check: GET /active on tour & news category routers allows view/edit staff while keeping CRUD under *.manage
    const categoryRouter = require('../src/modules/tours/routes/category.routes');
    const newsCategoryRouter = require('../src/modules/news/routes/admin-news-category.routes');

    async function runRoutePermissionCheck(router, method, routePath, permissions) {
      const routeLayer = router.stack.find(
        (layer) => layer.route && layer.route.path === routePath && layer.route.methods[method]
      );
      assert.ok(routeLayer, `Missing route ${method.toUpperCase()} ${routePath}`);
      const permMiddleware = routeLayer.route.stack[0].handle;
      let passedNext = false;
      let statusCode = 200;
      let responseBody = null;
      const req = {
        user: {
          status: 'ACTIVE',
          deleted_at: null,
          _permissionsComputed: true,
          permissions,
        },
      };
      const res = {
        status(code) {
          statusCode = code;
          return this;
        },
        json(body) {
          responseBody = body;
          return this;
        },
      };
      await permMiddleware(req, res, (err) => {
        if (err) throw err;
        passedNext = true;
      });
      return { passedNext, statusCode, responseBody };
    }

    // Tour categories: Nhân viên 2 (chỉ có tour.view) được đọc /active nhưng bị chặn 403 trên CRUD danh mục
    const nv2TourCatActive = await runRoutePermissionCheck(categoryRouter, 'get', '/active', [PERMISSIONS.TOUR_VIEW]);
    assert.strictEqual(nv2TourCatActive.passedNext, true, 'tour.view must be allowed on GET /categories/active');

    const nv2TourCatList = await runRoutePermissionCheck(categoryRouter, 'get', '/', [PERMISSIONS.TOUR_VIEW]);
    assert.strictEqual(nv2TourCatList.passedNext, false);
    assert.strictEqual(nv2TourCatList.statusCode, 403);
    assert.strictEqual(nv2TourCatList.responseBody?.code, 'PERMISSION_DENIED');

    const nv2TourCatCreate = await runRoutePermissionCheck(categoryRouter, 'post', '/', [PERMISSIONS.TOUR_VIEW]);
    assert.strictEqual(nv2TourCatCreate.passedNext, false);
    assert.strictEqual(nv2TourCatCreate.statusCode, 403);

    const zeroPermCatActive = await runRoutePermissionCheck(categoryRouter, 'get', '/active', []);
    assert.strictEqual(zeroPermCatActive.passedNext, false);
    assert.strictEqual(zeroPermCatActive.statusCode, 403);

    const nv1TourCatManage = await runRoutePermissionCheck(categoryRouter, 'post', '/', [PERMISSIONS.CATEGORY_MANAGE]);
    assert.strictEqual(nv1TourCatManage.passedNext, true);

    // News categories: Tác giả (chỉ có article.view) được đọc /active nhưng bị chặn 403 trên CRUD danh mục tin tức
    const authorNewsCatActive = await runRoutePermissionCheck(newsCategoryRouter, 'get', '/active', [PERMISSIONS.ARTICLE_VIEW]);
    assert.strictEqual(authorNewsCatActive.passedNext, true, 'article.view must be allowed on GET /article-categories/active');

    const authorNewsCatList = await runRoutePermissionCheck(newsCategoryRouter, 'get', '/', [PERMISSIONS.ARTICLE_VIEW]);
    assert.strictEqual(authorNewsCatList.passedNext, false);
    assert.strictEqual(authorNewsCatList.statusCode, 403);

    const zeroPermNewsCatActive = await runRoutePermissionCheck(newsCategoryRouter, 'get', '/active', []);
    assert.strictEqual(zeroPermNewsCatActive.passedNext, false);
    assert.strictEqual(zeroPermNewsCatActive.statusCode, 403);

    assertions += 13;

    console.log(
      `✅ [PASS] test_api_v1_and_architecture: ${assertions} assertions passed (${protectedEndpoints.length} /api & /api/v1 parallel endpoints verified)`
    );
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('❌ [FAIL] test_api_v1_and_architecture:', err);
  process.exit(1);
});
