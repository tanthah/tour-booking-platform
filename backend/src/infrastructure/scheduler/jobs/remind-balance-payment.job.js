/**
 * Khung chờ Job định kỳ: nhắc khách thanh toán phần còn lại trước mốc hạn D-16.
 * Sẽ được kích hoạt đầy đủ khi tái cấu trúc module `bookings`/`payments` ở Phase 22–23.
 */
async function run() {
  // TODO(Phase 22/23): Quét đơn DEPOSIT_CONFIRMED gần đến hạn thanh toán phần còn lại và gửi thông báo
}

module.exports = {
  name: 'remind-balance-payment',
  intervalMs: 60 * 60 * 1000,
  enabled: false,
  run,
};
