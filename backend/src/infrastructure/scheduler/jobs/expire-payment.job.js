const { PAYMENT } = require('../../../config/business.config');
const { expirePendingPayments } = require('../../../modules/payments/services/payment-refund.service');

let isRunning = false;

/**
 * Job định kỳ: quét và xử lý các giao dịch ZaloPay pending quá hạn 15 phút,
 * đồng thời giải phóng chỗ ngồi giữ tạm và hoàn lượt coupon (CRIT-06 / MED-04).
 */
async function run() {
  if (isRunning) return;
  isRunning = true;
  try {
    await expirePendingPayments();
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
