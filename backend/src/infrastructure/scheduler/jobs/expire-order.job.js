/**
 * Khung chờ Job định kỳ: tự động hết hạn đơn hàng chờ thanh toán quá hạn (thay cho side-effect trong GET).
 * Sẽ được kích hoạt đầy đủ khi tái cấu trúc module `bookings` ở Phase 22.
 */
async function run() {
  // TODO(Phase 22): Gọi bookingService.expirePendingOrders() thay vì xử lý trong HTTP GET
}

module.exports = {
  name: 'expire-order',
  intervalMs: 5 * 60 * 1000,
  enabled: false,
  run,
};
