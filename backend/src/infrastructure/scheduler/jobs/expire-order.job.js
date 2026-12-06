const mongoose = require('mongoose');
const { flagOverdueOrders } = require('../../../modules/bookings/services/booking.helper');

/**
 * Job định kỳ: tự động chuyển các đơn hàng quá hạn thanh toán sang `AWAITING_STAFF`
 * (thay cho side-effect trong HTTP GET — MED-04).
 */
async function run() {
  if (mongoose.connection.readyState !== 1) return { skipped: true };
  try {
    const result = await flagOverdueOrders();
    if (result?.flaggedCount > 0) {
      console.log(`[Scheduler][expire-order] Đã chuyển ${result.flaggedCount} đơn quá hạn sang AWAITING_STAFF.`);
    }
    return result;
  } catch (err) {
    console.error('[Scheduler][expire-order] Lỗi xử lý đơn quá hạn:', err.message);
    return { flaggedCount: 0, error: err.message };
  }
}

module.exports = {
  name: 'expire-order',
  intervalMs: 5 * 60 * 1000,
  enabled: true,
  run,
};
