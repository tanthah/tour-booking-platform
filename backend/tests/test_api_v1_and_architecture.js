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
