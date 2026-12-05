const departureService = require('../../../modules/departures/services/departure.service');

let isRunning = false;

/**
 * Job định kỳ: tự động đóng (CLOSED) các lịch khởi hành đang OPEN/FULL nhưng đã qua thời gian xuất phát.
 */
async function run() {
  if (isRunning) return;
  isRunning = true;
  try {
    const { closedCount } = await departureService.hidePastDepartures();
    if (closedCount > 0) {
      console.log(`[Scheduler][hide-past-departures] Đã tự động đóng ${closedCount} đợt khởi hành quá hạn.`);
    }
  } catch (err) {
    console.error('[Scheduler][hide-past-departures] Error:', err.message);
  } finally {
    isRunning = false;
  }
}

module.exports = {
  name: 'hide-past-departures',
  intervalMs: 15 * 60 * 1000,
  enabled: true,
  run,
};
