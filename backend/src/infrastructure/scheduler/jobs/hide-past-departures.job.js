/**
 * Khung chờ Job định kỳ: tự động đóng/ẩn các lịch khởi hành đã qua thời gian xuất phát.
 * Sẽ được kích hoạt đầy đủ khi tái cấu trúc module `departures` ở Phase 13.
 */
async function run() {
  // TODO(Phase 13): Cập nhật trạng thái các lịch khởi hành đã qua ngày bắt đầu
}

module.exports = {
  name: 'hide-past-departures',
  intervalMs: 15 * 60 * 1000,
  enabled: false,
  run,
};
