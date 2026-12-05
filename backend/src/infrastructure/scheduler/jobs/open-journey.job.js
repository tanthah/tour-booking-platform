/**
 * Khung chờ Job định kỳ: tự động mở trang hành trình thực tế vào ngày khởi hành.
 * Sẽ được kích hoạt đầy đủ khi tái cấu trúc module `journeys` ở Phase 16.
 */
async function run() {
  // TODO(Phase 16): Khởi tạo/mở trạng thái trang hành trình cho các đợt khởi hành trong ngày
}

module.exports = {
  name: 'open-journey',
  intervalMs: 15 * 60 * 1000,
  enabled: false,
  run,
};
