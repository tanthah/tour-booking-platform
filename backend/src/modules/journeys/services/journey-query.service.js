const TourJourney = require('../models/tourJourney.model');
const JourneyStop = require('../models/journeyStop.model');
const JourneyLog = require('../models/journeyLog.model');
const Tour = require('../../tours/models/tour.model');
const TourDeparture = require('../../departures/models/tourDeparture.model');
const Order = require('../../bookings/models/order.model');
const journeyNotificationService = require('./journey-notification.service');
const {
  VALID_CUSTOMER_ORDER_STATUSES,
  stripHtml,
  canUserViewJourney,
  buildJourneyStats,
  toLocalDateStr,
  getFallbackCoordsForTour,
  createHttpError,
} = require('./journey.helper');

class JourneyQueryService {
  /**
   * Xây dựng danh sách stops mặc định từ lịch trình mẫu của Tour (không sửa Tour.itinerary)
   */
  buildDefaultStopsFromTour(tour, departure) {
    const baseCoords = getFallbackCoordsForTour(tour);
    const depStart = new Date(departure.start_datetime);
    const itinerary = Array.isArray(tour?.itinerary)
      ? [...tour.itinerary].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];

    if (itinerary.length === 0) {
      const plannedStart = new Date(depStart);
      const plannedEnd = new Date(depStart.getTime() + 2 * 3600 * 1000);
      return [
        {
          name: tour?.destination_location || tour?.title || 'Điểm tham quan chính',
          description: `Điểm tập trung: ${departure.meeting_point}`,
          address: departure.meeting_point || tour?.destination_location || '',
          latitude: baseCoords.lat,
          longitude: baseCoords.lng,
          order: 0,
          day_number: 1,
          planned_start: plannedStart,
          planned_end: plannedEnd,
        },
      ];
    }

    return itinerary.map((item, idx) => {
      const dayStart = new Date(depStart.getTime() + idx * 24 * 3600 * 1000);
      const plannedStart = new Date(dayStart);
      if (idx > 0) plannedStart.setHours(8, 0, 0, 0);
      const plannedEnd = new Date(plannedStart.getTime() + 3 * 3600 * 1000);

      const latOffset = (idx % 3) * 0.012 - 0.006;
      const lngOffset = idx * 0.015;

      return {
        name: item.day_title || `Điểm tham quan ${idx + 1}`,
        description: stripHtml(item.description || '').slice(0, 950),
        address: idx === 0 ? departure.meeting_point || tour?.destination_location : tour?.destination_location || '',
        latitude: Number((baseCoords.lat + latOffset).toFixed(6)),
        longitude: Number((baseCoords.lng + lngOffset).toFixed(6)),
        order: idx,
        day_number: idx + 1,
        planned_start: plannedStart,
        planned_end: plannedEnd,
      };
    });
  }

  /**
   * Tự động chuẩn bị bản ghi TourJourney từ TourDeparture nếu chưa có
   * (Phục vụ xem lịch trình dự kiến trước ngày khởi hành và job open-journey)
   */
  async ensureJourneyForDeparture(departureId) {
    const existing = await TourJourney.findOne({ departure_id: departureId, deleted_at: null });
    if (existing) return existing;

    const departure = await TourDeparture.findOne({ _id: departureId, deleted_at: null }).lean();
    if (!departure) return null;

    const tour = await Tour.findOne({ _id: departure.product_id, deleted_at: null }).lean();
    if (!tour) return null;

    const initialStatus = departure.status === 'CANCELLED' ? 'CANCELLED' : 'NOT_STARTED';

    try {
      const journey = await TourJourney.create({
        departure_id: departure._id,
        tour_id: tour._id,
        guide_id: null,
        status: initialStatus,
        progress: 0,
        cancelled_at: initialStatus === 'CANCELLED' ? new Date() : null,
        cancel_reason: initialStatus === 'CANCELLED' ? 'Đợt khởi hành đã bị hủy' : '',
      });

      const defaultStops = this.buildDefaultStopsFromTour(tour, departure).map((s) => ({
        ...s,
        journey_id: journey._id,
      }));
      if (defaultStops.length > 0) {
        await JourneyStop.insertMany(defaultStops);
      }

      return journey;
    } catch (err) {
      if (err.code === 11000) {
        return await TourJourney.findOne({ departure_id: departureId, deleted_at: null });
      }
      throw err;
    }
  }

  /**
   * Tự động mở (khởi tạo bản ghi TourJourney + JourneyStop) cho tất cả đợt khởi hành
   * có ngày xuất phát rơi vào hôm nay theo múi giờ Asia/Ho_Chi_Minh (I.8 #2, MED-04).
   */
  async openTodayJourneys(now = new Date()) {
    const todayLocal = toLocalDateStr(now);
    const windowStart = new Date(now.getTime() - 36 * 3600 * 1000);
    const windowEnd = new Date(now.getTime() + 36 * 3600 * 1000);

    const candidateDepartures = await TourDeparture.find({
      deleted_at: null,
      status: { $in: ['OPEN', 'FULL'] },
      start_datetime: { $gte: windowStart, $lte: windowEnd },
    })
      .select('_id start_datetime')
      .lean();

    const todayDepartures = candidateDepartures.filter(
      (dep) => toLocalDateStr(dep.start_datetime) === todayLocal
    );

    if (todayDepartures.length === 0) {
      return { checkedCount: 0, openedCount: 0, journeyIds: [] };
    }

    const depIds = todayDepartures.map((d) => d._id);
    const existingJourneys = await TourJourney.find({
      departure_id: { $in: depIds },
      deleted_at: null,
    })
      .select('departure_id')
      .lean();

    const existingDepIdSet = new Set(existingJourneys.map((j) => j.departure_id.toString()));
    const missingDepIds = depIds.filter((id) => !existingDepIdSet.has(id.toString()));

    const openedJourneyIds = [];
    for (const depId of missingDepIds) {
      const journey = await this.ensureJourneyForDeparture(depId);
      if (journey) {
        openedJourneyIds.push(journey._id.toString());
      }
    }

    return {
      checkedCount: todayDepartures.length,
      openedCount: openedJourneyIds.length,
      journeyIds: openedJourneyIds,
    };
  }

  /**
   * Lấy danh sách hành trình của khách hàng dựa trên các đơn đặt tour hợp lệ
   */
  async getCustomerJourneys(userId) {
    const orders = await Order.find({
      user_id: userId,
      order_status: { $in: VALID_CUSTOMER_ORDER_STATUSES },
    })
      .sort({ created_at: -1 })
      .lean();

    const departureIdsSet = new Set();
    const orderByDeparture = new Map();

    for (const order of orders) {
      for (const item of order.items || []) {
        if (item.departure_id) {
          const depIdStr = item.departure_id.toString();
          departureIdsSet.add(depIdStr);
          if (!orderByDeparture.has(depIdStr)) {
            orderByDeparture.set(depIdStr, {
              order_id: order._id,
              order_code: order.order_code,
              order_status: order.order_status,
              quantity: item.quantity,
            });
          }
        }
      }
    }

    const departureIds = Array.from(departureIdsSet);
    if (departureIds.length === 0) return [];

    await Promise.all(departureIds.map((depId) => this.ensureJourneyForDeparture(depId)));

    const journeys = await TourJourney.find({
      departure_id: { $in: departureIds },
      deleted_at: null,
    })
      .populate('tour_id', 'code title duration destination_location main_image')
      .populate('departure_id', 'start_datetime meeting_point total_slots booked_slots status')
      .populate('guide_id', 'full_name phone email avatar_url')
      .sort({ created_at: -1 })
      .lean();

    const journeyIds = journeys.map((j) => j._id);
    const allStops = await JourneyStop.find({ journey_id: { $in: journeyIds } })
      .sort({ order: 1 })
      .lean();

    const stopsByJourney = new Map();
    for (const stop of allStops) {
      const jId = stop.journey_id.toString();
      if (!stopsByJourney.has(jId)) stopsByJourney.set(jId, []);
      stopsByJourney.get(jId).push(stop);
    }

    const todayLocal = toLocalDateStr(new Date());

    return journeys.map((j) => {
      const stops = stopsByJourney.get(j._id.toString()) || [];
      const depDateStr = j.departure_id?.start_datetime
        ? toLocalDateStr(j.departure_id.start_datetime)
        : '';
      const isDepartureDayReached = depDateStr ? todayLocal >= depDateStr : false;

      return {
        ...j,
        order_info: orderByDeparture.get(j.departure_id?._id?.toString() || '') || null,
        stats: buildJourneyStats(stops),
        is_departure_day_reached: isDepartureDayReached,
      };
    });
  }

  /**
   * Lấy danh sách hành trình được phân công cho nhân viên hướng dẫn
   */
  async getAssignedJourneys(staffUser, queryParams = {}) {
    const { status, date, from_date, to_date, search, page = 1, limit = 20 } = queryParams;

    const baseFilter = {
      deleted_at: null,
      $or: [{ guide_id: staffUser._id }, { 'assigned_guides.guide_id': staffUser._id }],
    };

    const journeys = await TourJourney.find(baseFilter)
      .populate('tour_id', 'code title duration destination_location main_image')
      .populate('departure_id', 'start_datetime meeting_point total_slots booked_slots status')
      .populate('guide_id', 'full_name phone email avatar_url')
      .sort({ created_at: -1 })
      .lean();

    const validJourneys = journeys.filter((j) => j.departure_id && j.tour_id);
    const summary = {
      total: validJourneys.length,
      not_started: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const j of validJourneys) {
      if (j.status === 'NOT_STARTED') summary.not_started += 1;
      else if (j.status === 'IN_PROGRESS') summary.in_progress += 1;
      else if (j.status === 'COMPLETED') summary.completed += 1;
      else if (j.status === 'CANCELLED') summary.cancelled += 1;
    }

    const todayLocal = toLocalDateStr(new Date());

    const filtered = validJourneys.filter((j) => {
      if (status && status !== 'ALL' && j.status !== status) return false;
      const depLocal = toLocalDateStr(j.departure_id.start_datetime);

      if (date && depLocal !== date) return false;
      if (from_date && depLocal < from_date) return false;
      if (to_date && depLocal > to_date) return false;

      if (search && search.trim()) {
        const kw = search.trim().toLowerCase();
        const matchTitle = j.tour_id.title?.toLowerCase().includes(kw);
        const matchCode = j.tour_id.code?.toLowerCase().includes(kw);
        const matchDest = j.tour_id.destination_location?.toLowerCase().includes(kw);
        if (!matchTitle && !matchCode && !matchDest) return false;
      }

      return true;
    });

    const total = filtered.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const paged = filtered.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    const journeyIds = paged.map((j) => j._id);
    const allStops = await JourneyStop.find({ journey_id: { $in: journeyIds } })
      .sort({ order: 1 })
      .lean();

    const stopsByJourney = new Map();
    for (const s of allStops) {
      const k = s.journey_id.toString();
      if (!stopsByJourney.has(k)) stopsByJourney.set(k, []);
      stopsByJourney.get(k).push(s);
    }

    const items = paged.map((j) => {
      const stops = stopsByJourney.get(j._id.toString()) || [];
      const depLocal = toLocalDateStr(j.departure_id.start_datetime);
      return {
        ...j,
        stats: buildJourneyStats(stops),
        is_departure_day_reached: depLocal ? todayLocal >= depLocal : false,
      };
    });

    return {
      items,
      summary,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        total_pages: Math.ceil(total / limitNum),
      },
    };
  }

  /**
   * Lấy chi tiết một hành trình (kiểm tra chặt quyền xem ở backend)
   */
  async getJourneyDetail(journeyId, user) {
    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null })
      .populate('tour_id', 'code title duration destination_location main_image')
      .populate('departure_id', 'start_datetime meeting_point total_slots booked_slots status')
      .populate('guide_id', 'full_name phone email avatar_url')
      .lean();

    if (!journey) {
      throw createHttpError(404, 'Hành trình không tồn tại');
    }

    const allowed = await canUserViewJourney(user, journey);
    if (!allowed) {
      throw createHttpError(403, 'Bạn không có quyền truy cập hành trình này');
    }

    const stops = await JourneyStop.find({ journey_id: journey._id })
      .populate('added_by', 'full_name')
      .sort({ order: 1 })
      .lean();

    const todayLocal = toLocalDateStr(new Date());
    const depDateStr = journey.departure_id?.start_datetime
      ? toLocalDateStr(journey.departure_id.start_datetime)
      : '';
    const isDepartureDayReached = depDateStr ? todayLocal >= depDateStr : false;

    const recentLogs = await JourneyLog.find({ journey_id: journey._id })
      .populate('performed_by', 'full_name roles')
      .populate('stop_id', 'name')
      .sort({ created_at: -1 })
      .limit(25)
      .lean();

    return {
      journey: {
        ...journey,
        is_departure_day_reached: isDepartureDayReached,
      },
      stops,
      stats: buildJourneyStats(stops),
      recent_logs: recentLogs,
    };
  }

  /**
   * Kiểm tra quyền xem hành trình và lấy thông báo của người dùng trong hành trình (khắc phục MED-01)
   */
  async getJourneyNotificationsForUser(journeyId, user, limit = 50) {
    const journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null }).lean();
    if (!journey) {
      throw createHttpError(404, 'Hành trình không tồn tại');
    }

    const allowed = await canUserViewJourney(user, journey);
    if (!allowed) {
      throw createHttpError(403, 'Bạn không có quyền truy cập hành trình này');
    }

    return journeyNotificationService.getUserJourneyNotifications(journeyId, user._id, limit);
  }
}

module.exports = new JourneyQueryService();
