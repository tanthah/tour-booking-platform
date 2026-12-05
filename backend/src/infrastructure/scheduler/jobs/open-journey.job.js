const journeyQueryService = require('../../../modules/journeys/services/journey-query.service');

let isRunning = false;

/**
 * Job định kỳ (I.8 #2, MED-04): Tự động khởi tạo/mở bản ghi hành trình thực tế (TourJourney + JourneyStop)
 * cho các đợt khởi hành OPEN/FULL có ngày xuất phát rơi vào hôm nay theo múi giờ Asia/Ho_Chi_Minh.
 */
async function run() {
  if (isRunning) return { checkedCount: 0, openedCount: 0, skipped: true };
  isRunning = true;
  try {
    const result = await journeyQueryService.openTodayJourneys();
    if (result.openedCount > 0) {
      console.log(
        `[Scheduler][open-journey] Đã tự động mở ${result.openedCount}/${result.checkedCount} hành trình cho đợt khởi hành hôm nay.`
      );
    }
    return result;
  } catch (err) {
    console.error('[Scheduler][open-journey] Error:', err.message);
    return { checkedCount: 0, openedCount: 0, error: err.message };
  } finally {
    isRunning = false;
  }
}

module.exports = {
  name: 'open-journey',
  intervalMs: 15 * 60 * 1000,
  enabled: true,
  run,
};
