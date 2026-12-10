const expirePaymentJob = require('./jobs/expire-payment.job');
const expireOrderJob = require('./jobs/expire-order.job');
const remindBalancePaymentJob = require('./jobs/remind-balance-payment.job');
const remindDepartureJob = require('./jobs/remind-departure.job');
const departureAlertJob = require('./jobs/departure-alert.job');
const hidePastDeparturesJob = require('./jobs/hide-past-departures.job');
const openJourneyJob = require('./jobs/open-journey.job');
const emailCampaignWorkerJob = require('./jobs/email-campaign-worker.job');

const registeredJobs = [
  expirePaymentJob,
  expireOrderJob,
  remindBalancePaymentJob,
  remindDepartureJob,
  departureAlertJob,
  hidePastDeparturesJob,
  openJourneyJob,
  emailCampaignWorkerJob,
];

const activeTimers = new Map();

/**
 * Khởi động toàn bộ tác vụ định kỳ đang được bật (`enabled: true`).
 * Tránh tạo trùng timer nếu được gọi nhiều lần.
 */
function startScheduler() {
  const started = [];

  for (const job of registeredJobs) {
    if (!job.enabled) continue;
    if (activeTimers.has(job.name)) continue;

    const timer = setInterval(() => {
      Promise.resolve(job.run()).catch((err) => {
        console.error(`[Scheduler][${job.name}] Unhandled error:`, err.message);
      });
    }, job.intervalMs);

    activeTimers.set(job.name, timer);
    started.push(`${job.name} (${job.intervalMs}ms)`);
  }

  if (started.length > 0) {
    console.log(`[Scheduler] Started ${started.length} job(s): ${started.join(', ')}`);
  }

  return started;
}

/**
 * Dừng toàn bộ tác vụ định kỳ đang chạy (dùng cho graceful shutdown hoặc test).
 */
function stopScheduler() {
  for (const timer of activeTimers.values()) {
    clearInterval(timer);
  }
  activeTimers.clear();
}

/**
 * Trả về danh sách metadata các job đã đăng ký trong Scheduler.
 */
function getRegisteredJobs() {
  return registeredJobs.map(({ name, intervalMs, enabled }) => ({
    name,
    intervalMs,
    enabled,
    active: activeTimers.has(name),
  }));
}

module.exports = {
  startScheduler,
  stopScheduler,
  getRegisteredJobs,
};
