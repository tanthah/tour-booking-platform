/**
 * Kiểm thử tự động (không phụ thuộc DB) cho Phase 25:
 * - Xác minh Express app khởi động sạch sau khi gỡ toàn bộ 34 file re-export tạm
 * - Xác minh song song toàn bộ nhóm route /api/* và alias /api/v1/* (MED-05 / Q6)
 * - Xác minh Webhook ZaloPay HMAC trên cả /api/payments/zalopay/callback & /api/v1/webhooks/zalopay
 * - Xác minh các policy & utility cốt lõi (booking.policy, payments, cancellations, RBAC permission-keys)
 */
const assert = require('assert');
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
const { verifyCallbackMac } = require('../src/infrastructure/zalopay/zalopay-signature.util');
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

  // 2. Booking & cancellation policy checks
  const d25 = new Date(Date.now() + 25 * 86400000);
  const d10 = new Date(Date.now() + 10 * 86400000);
  const d3 = new Date(Date.now() + 3 * 86400000);

  assert.strictEqual(getBookingPolicy(d25).allowDeposit, true);
  assert.strictEqual(getBookingPolicy(d10).allowDeposit, false);
  assert.strictEqual(getBookingPolicy(d10).canBook, true);
  assert.strictEqual(getBookingPolicy(d3).canBook, false);
  assert.strictEqual(getCancelFeePercent(d25), 3);
  assert.strictEqual(getCancelFeePercent(d10), 75);
  assert.strictEqual(getCancelFeePercent(d3), 100);
  assert.strictEqual(calculateRefundAmount(10000000, 10000000, 25).refundAmount, 7500000);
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
  assertions += 11;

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

    // Webhooks: both /api and /api/v1 must be public and strictly verify HMAC
    for (const whPath of ['/api/payments/zalopay/callback', '/api/v1/webhooks/zalopay']) {
      const res = await requestJson(port, 'POST', whPath, {
        data: JSON.stringify({ app_trans_id: '261206_000001' }),
        mac: 'invalid_hmac_signature',
      });
      assert.strictEqual(res.status, 200, `${whPath} must return HTTP 200`);
      assert.strictEqual(res.json?.return_code, -1, `${whPath} must reject invalid HMAC`);
      assertions += 2;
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
      ['GET', '/api/admin/articles'],
      ['GET', '/api/v1/admin/news'],
      ['GET', '/api/coupons/admin'],
      ['GET', '/api/v1/admin/promotions'],
      ['GET', '/api/v1/admin/tours'],
      ['GET', '/api/v1/admin/reviews'],
      ['GET', '/api/v1/admin/support/contacts'],
      ['POST', '/api/upload/image'],
      ['POST', '/api/v1/upload/image'],
      // Emails Composer & Delivery Logs (Phase 3)
      ['GET', '/api/admin/emails/quota'],
      ['GET', '/api/v1/admin/emails/quota'],
      ['GET', '/api/admin/emails/campaigns'],
      ['GET', '/api/v1/admin/emails/campaigns'],
      ['GET', '/api/admin/emails/logs'],
      ['GET', '/api/v1/admin/emails/logs'],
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
