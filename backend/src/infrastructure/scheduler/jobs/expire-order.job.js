const mongoose = require('mongoose');
const {
  cancelExpiredUnpaidOrders,
  flagOverdueOrders,
} = require('../../../modules/bookings/services/booking.helper');

/**
 * Job định kỳ:
 * 1) Tự động hủy đơn chưa thanh toán (paid_amount = 0) quá hạn giữ chỗ & không còn QR hiệu lực (kèm dọn đơn treo cũ).
 * 2) Tự động chuyển các đơn đã cọc 30% quá hạn thanh toán 70% sang `AWAITING_STAFF` (MED-04).
 */
async function run() {
  if (mongoose.connection.readyState !== 1) return { skipped: true };
  try {
    const expiredResult = await cancelExpiredUnpaidOrders();
    const overdueResult = await flagOverdueOrders();
    if (expiredResult?.expiredCount > 0) {
      console.log(
        `[Scheduler][expire-order] Đã tự động hủy ${expiredResult.expiredCount} đơn chưa thanh toán hết hạn giữ chỗ.`
      );
    }
    if (overdueResult?.flaggedCount > 0) {
      console.log(
        `[Scheduler][expire-order] Đã chuyển ${overdueResult.flaggedCount} đơn quá hạn 70% sang AWAITING_STAFF.`
      );
    }
    return {
      expiredCount: expiredResult?.expiredCount || 0,
      flaggedCount: overdueResult?.flaggedCount || 0,
    };
  } catch (err) {
    console.error('[Scheduler][expire-order] Lỗi xử lý đơn quá hạn:', err.message);
    return { expiredCount: 0, flaggedCount: 0, error: err.message };
  }
}

module.exports = {
  name: 'expire-order',
  intervalMs: 5 * 60 * 1000,
  enabled: true,
  run,
};
