const mongoose = require('mongoose');
const TourDeparture = require('../../../modules/departures/models/tourDeparture.model');
const TourJourney = require('../../../modules/journeys/models/tourJourney.model');
const Tour = require('../../../modules/tours/models/tour.model');
const Notification = require('../../../modules/notifications/models/notification.model');
const notificationService = require('../../../modules/notifications/services/notification.service');
const EVENTS = require('../../../modules/notifications/events/notification.events');
const { DEPARTURE } = require('../../../config/business.config');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

const NO_GUIDE_WINDOW_MS = 48 * 60 * 60 * 1000; // Cảnh báo khi còn <= 48 giờ trước khởi hành
let isRunning = false;

/**
 * Job định kỳ: cảnh báo vận hành đợt khởi hành (`ADMIN_DEPARTURE_ALERT`, X11):
 * (a) Gần hết chỗ: available_slots <= LOW_SEAT_THRESHOLD_SLOTS (5) hoặc <= 20% tổng chỗ.
 * (b) Sắp khởi hành (trong 48 giờ tới) nhưng chưa có TourJourney hoặc chưa phân công HDV.
 * Dedupe không đổi schema TourDeparture: kiểm tra Notification theo eventType + departureId + alertType.
 */
async function run() {
  if (mongoose.connection.readyState !== 1) return { skipped: true };
  if (isRunning) return { skipped: true };
  isRunning = true;

  try {
    const now = new Date();
    const upcomingDepartures = await TourDeparture.find({
      deleted_at: null,
      status: { $in: ['OPEN', 'FULL'] },
      start_datetime: { $gt: now },
    })
      .select('_id product_id start_datetime total_slots booked_slots reserved_slots status')
      .lean();

    if (upcomingDepartures.length === 0) return { lowSeatAlerts: 0, noGuideAlerts: 0 };

    const tourIds = Array.from(new Set(upcomingDepartures.map((d) => String(d.product_id))));
    const depIds = upcomingDepartures.map((d) => d._id);

    const [tours, journeys] = await Promise.all([
      Tour.find({ _id: { $in: tourIds } }).select('_id title').lean(),
      TourJourney.find({ departure_id: { $in: depIds }, deleted_at: null })
        .select('_id departure_id guide_id assigned_guides')
        .lean(),
    ]);

    const tourMap = new Map(tours.map((t) => [String(t._id), t.title]));
    const journeyByDepId = new Map(journeys.map((j) => [String(j.departure_id), j]));

    let lowSeatAlerts = 0;
    let noGuideAlerts = 0;

    for (const dep of upcomingDepartures) {
      const depIdStr = String(dep._id);
      const tourIdStr = String(dep.product_id);
      const tourName = tourMap.get(tourIdStr) || 'Tour du lịch';
      const totalSlots = Number(dep.total_slots || 0);
      const availableSlots = Math.max(
        0,
        totalSlots - Number(dep.booked_slots || 0) - Number(dep.reserved_slots || 0)
      );

      // (a) Gần hết chỗ (chỉ cảnh báo khi đang OPEN và còn > 0 chỗ nhưng dưới ngưỡng)
      const isLowSeat =
        dep.status === 'OPEN' &&
        availableSlots > 0 &&
        (availableSlots <= DEPARTURE.LOW_SEAT_THRESHOLD_SLOTS ||
          (totalSlots > 0 && availableSlots / totalSlots <= DEPARTURE.LOW_SEAT_THRESHOLD_RATIO));

      if (isLowSeat) {
        const alreadySent = await Notification.exists({
          recipientType: 'admin',
          eventType: EVENTS.ADMIN_DEPARTURE_ALERT,
          'metadata.departureId': depIdStr,
          'metadata.alertType': 'LOW_SEAT',
        });
        if (!alreadySent) {
          await notificationService.notifyAdminsByPermission(
            [PERMISSIONS.SCHEDULE_VIEW, PERMISSIONS.SCHEDULE_UPDATE],
            {
              eventType: EVENTS.ADMIN_DEPARTURE_ALERT,
              title: 'Cảnh báo lịch khởi hành gần hết chỗ',
              body: `Đợt khởi hành tour "${tourName}" chỉ còn ${availableSlots}/${totalSlots} chỗ trống.`,
              link: `/admin/tours/edit/${tourIdStr}?tab=departures`,
              metadata: {
                departureId: depIdStr,
                tourId: tourIdStr,
                tourName,
                alertType: 'LOW_SEAT',
                availableSlots,
                totalSlots,
              },
            }
          );
          lowSeatAlerts += 1;
        }
      }

      // (b) Còn <= 48h trước khởi hành nhưng chưa có TourJourney hoặc chưa phân công HDV
      const msUntilStart = new Date(dep.start_datetime).getTime() - now.getTime();
      if (msUntilStart > 0 && msUntilStart <= NO_GUIDE_WINDOW_MS) {
        const journey = journeyByDepId.get(depIdStr);
        const hasGuide = Boolean(
          journey &&
            (journey.guide_id || (Array.isArray(journey.assigned_guides) && journey.assigned_guides.length > 0))
        );
        if (!hasGuide) {
          const alreadySent = await Notification.exists({
            recipientType: 'admin',
            eventType: EVENTS.ADMIN_DEPARTURE_ALERT,
            'metadata.departureId': depIdStr,
            'metadata.alertType': 'NO_GUIDE',
          });
          if (!alreadySent) {
            await notificationService.notifyAdminsByPermission(
              [PERMISSIONS.JOURNEY_ASSIGN_GUIDE, PERMISSIONS.JOURNEY_ADMIN, PERMISSIONS.SCHEDULE_VIEW],
              {
                eventType: EVENTS.ADMIN_DEPARTURE_ALERT,
                title: 'Cảnh báo đợt khởi hành chưa phân công HDV',
                body: `Đợt khởi hành tour "${tourName}" sắp diễn ra trong vòng 48 giờ nhưng chưa có Hướng dẫn viên phụ trách.`,
                link: journey?._id ? `/admin/journeys/${journey._id}` : '/admin/journeys',
                metadata: {
                  departureId: depIdStr,
                  tourId: tourIdStr,
                  tourName,
                  alertType: 'NO_GUIDE',
                },
              }
            );
            noGuideAlerts += 1;
          }
        }
      }
    }

    if (lowSeatAlerts > 0 || noGuideAlerts > 0) {
      console.log(
        `[Scheduler][departure-alert] Đã phát ${lowSeatAlerts} cảnh báo gần hết chỗ, ${noGuideAlerts} cảnh báo thiếu HDV.`
      );
    }
    return { lowSeatAlerts, noGuideAlerts };
  } catch (err) {
    console.error('[Scheduler][departure-alert] Lỗi quét cảnh báo khởi hành:', err.message);
    return { lowSeatAlerts: 0, noGuideAlerts: 0, error: err.message };
  } finally {
    isRunning = false;
  }
}

module.exports = {
  name: 'departure-alert',
  intervalMs: 60 * 60 * 1000,
  enabled: true,
  run,
};
