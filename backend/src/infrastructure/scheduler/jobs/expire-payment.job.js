const { PAYMENT } = require('../../../config/business.config');
const { expirePendingPayments } = require('../../../modules/payments/services/payment-refund.service');
const { cancelExpiredUnpaidOrders } = require('../../../modules/bookings/services/booking.helper');

let isRunning = false;

/**
 * Job định kỳ:
 * 1) Quét và xử lý các giao dịch ZaloPay pending quá hạn 15 phút (giải phóng chỗ & hoàn coupon).
 * 2) Quét và hủy các đơn chưa thanh toán (paid_amount = 0) quá hạn giữ chỗ 30 phút và không còn QR hiệu lực (kèm dọn đơn treo).
 */
async function run() {
  if (isRunning) return;
  isRunning = true;
  try {
    await expirePendingPayments();
    await cancelExpiredUnpaidOrders();
  } catch (err) {
    console.error('[Scheduler][expire-payment] Error:', err.message);
  } finally {
    isRunning = false;
  }
}

module.exports = {
  name: 'expire-payment',
  intervalMs: PAYMENT.EXPIRE_JOB_INTERVAL_MS,
  enabled: true,
  run,
};
