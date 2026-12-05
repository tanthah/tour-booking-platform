/**
 * Departure Events — Kênh phát sự kiện nội bộ của module departures.
 * Giúp phá vòng lặp phụ thuộc `departures ↔ journey` (module journey tự đăng ký listener khi khởi tạo).
 */
const cancelledHandlers = new Set();

function onDepartureCancelled(handler) {
  if (typeof handler === 'function') {
    cancelledHandlers.add(handler);
  }
  return () => cancelledHandlers.delete(handler);
}

async function emitDepartureCancelled(payload) {
  for (const handler of cancelledHandlers) {
    try {
      await handler(payload);
    } catch (err) {
      console.error('[DepartureEvents] Lỗi xử lý sự kiện DEPARTURE_CANCELLED:', err?.message);
    }
  }
}

module.exports = {
  onDepartureCancelled,
  emitDepartureCancelled,
};
