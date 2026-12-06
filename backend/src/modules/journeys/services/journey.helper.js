const Order = require('../../bookings/models/order.model');
const TourJourney = require('../models/tourJourney.model');
const JourneyStop = require('../models/journeyStop.model');
const permissionService = require('../../rbac/services/permission.service');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

const VALID_CUSTOMER_ORDER_STATUSES = ['DEPOSIT_CONFIRMED', 'CONFIRMED', 'COMPLETED'];

const STOP_STATUS_LABELS = {
  PENDING: 'Chưa đến',
  TRAVELLING: 'Đang di chuyển',
  VISITING: 'Đang tham quan',
  COMPLETED: 'Hoàn thành',
  SKIPPED: 'Đã bỏ qua',
};

function stripHtml(html = '') {
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tạo đối tượng Error kèm HTTP statusCode
 */
function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Kiểm tra user có quyền Admin hoặc journey.admin không
 */
async function isJourneyAdmin(user) {
  if (!user) return false;
  const roleCode = user.role_id?.code?.toLowerCase() || '';
  if (roleCode === 'admin') return true;
  if (Array.isArray(user.roles) && user.roles.includes('ADMIN')) return true;
  return await permissionService.hasPermission(user, PERMISSIONS.JOURNEY_ADMIN);
}

/**
 * Kiểm tra user có phải hướng dẫn viên được phân công của hành trình không (hỗ trợ cả guide_id cũ và assigned_guides[] GĐ10)
 */
function isAssignedGuide(user, journey) {
  if (!user || !journey) return false;
  const userIdStr = user._id.toString();

  if (Array.isArray(journey.assigned_guides) && journey.assigned_guides.length > 0) {
    const found = journey.assigned_guides.some((g) => {
      const gId = g.guide_id?._id ? g.guide_id._id.toString() : g.guide_id?.toString();
      return gId === userIdStr;
    });
    if (found) return true;
  }

  if (journey.guide_id) {
    const guideId = journey.guide_id._id ? journey.guide_id._id.toString() : journey.guide_id.toString();
    if (guideId === userIdStr) return true;
  }

  return false;
}

/**
 * Kiểm tra user có phải Trưởng đoàn tạm thời (LEAD) của đúng hành trình này không (GĐ10, BR-16)
 */
function isTourLead(user, journey) {
  if (!user || !journey) return false;
  const userIdStr = user._id.toString();

  if (Array.isArray(journey.assigned_guides) && journey.assigned_guides.length > 0) {
    return journey.assigned_guides.some((g) => {
      const gId = g.guide_id?._id ? g.guide_id._id.toString() : g.guide_id?.toString();
      return gId === userIdStr && g.tour_role === 'LEAD';
    });
  }

  if (journey.guide_id) {
    const guideId = journey.guide_id._id ? journey.guide_id._id.toString() : journey.guide_id.toString();
    return guideId === userIdStr;
  }

  return false;
}

/**
 * Kiểm tra quyền thao tác hành trình: phải là hướng dẫn viên được phân công hoặc Admin
 */
async function assertCanOperate(user, journey) {
  const admin = await isJourneyAdmin(user);
  const guide = isAssignedGuide(user, journey);
  if (!admin && !guide) {
    throw createHttpError(403, 'Bạn không được phân công phụ trách hành trình này.');
  }
  return { isAdmin: admin, isGuide: guide };
}

/**
 * Kiểm tra khách hàng có đơn đặt tour hợp lệ cho đợt khởi hành này không
 */
async function hasValidOrderForDeparture(userId, departureId) {
  if (!userId || !departureId) return false;
  const order = await Order.findOne({
    user_id: userId,
    'items.departure_id': departureId,
    order_status: { $in: VALID_CUSTOMER_ORDER_STATUSES },
  })
    .select('_id')
    .lean();
  return !!order;
}

/**
 * Kiểm tra quyền xem hành trình (Admin, Guide được phân công, hoặc Khách hàng có đơn hợp lệ)
 */
async function canUserViewJourney(user, journey) {
  if (!user || !journey) return false;
  if (await isJourneyAdmin(user)) return true;
  if (isAssignedGuide(user, journey)) return true;
  const depId = journey.departure_id?._id || journey.departure_id;
  return await hasValidOrderForDeparture(user._id, depId);
}

/**
 * Lấy danh sách user_id khách hàng có đơn hợp lệ cho đợt khởi hành
 */
async function getJourneyRecipientIds(departureId) {
  const orders = await Order.find({
    'items.departure_id': departureId,
    order_status: { $in: VALID_CUSTOMER_ORDER_STATUSES },
  })
    .select('user_id')
    .lean();

  const uniqueIds = new Set();
  for (const order of orders) {
    if (order.user_id) {
      uniqueIds.add(order.user_id.toString());
    }
  }
  return Array.from(uniqueIds);
}

/**
 * Tính các chỉ số thống kê của hành trình từ danh sách stops
 */
function buildJourneyStats(stops) {
  const totalStops = stops.length;
  const skippedStops = stops.filter((s) => s.status === 'SKIPPED').length;
  const completedStops = stops.filter((s) => s.status === 'COMPLETED').length;
  const activeTotal = totalStops - skippedStops;
  const currentStop =
    stops.find((s) => s.status === 'VISITING') ||
    stops.find((s) => s.status === 'TRAVELLING') ||
    stops.find((s) => s.status === 'PENDING') ||
    null;

  return {
    total_stops: totalStops,
    active_stops: activeTotal,
    completed_stops: completedStops,
    skipped_stops: skippedStops,
    current_stop_id: currentStop ? currentStop._id : null,
  };
}

/**
 * Tính toán và cập nhật tiến độ hành trình:
 * completed / (total - skipped) * 100%
 */
async function recalculateJourneyProgress(journeyId) {
  const stops = await JourneyStop.find({ journey_id: journeyId }).sort({ order: 1 }).lean();
  const totalStops = stops.length;
  const skippedCount = stops.filter((s) => s.status === 'SKIPPED').length;
  const completedCount = stops.filter((s) => s.status === 'COMPLETED').length;
  const activeTotal = totalStops - skippedCount;

  const progress = activeTotal > 0 ? Math.round((completedCount / activeTotal) * 100) : 0;

  await TourJourney.updateOne({ _id: journeyId }, { $set: { progress } });

  return {
    progress,
    stats: {
      total_stops: totalStops,
      active_stops: activeTotal,
      completed_stops: completedCount,
      skipped_stops: skippedCount,
    },
  };
}

/**
 * Chuyển đổi Date sang chuỗi ngày địa phương YYYY-MM-DD (mặc định Asia/Ho_Chi_Minh)
 */
function toLocalDateStr(dateInput, timeZone = 'Asia/Ho_Chi_Minh') {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/**
 * Lấy tọa độ mặc định theo điểm đến của tour (khi tạo stop từ itinerary chưa có tọa độ)
 */
function getFallbackCoordsForTour(tour) {
  const dest = `${tour?.destination_location || ''} ${tour?.title || ''}`.toLowerCase();
  const presets = [
    { keys: ['đà lạt', 'da lat', 'lâm đồng'], lat: 11.9404, lng: 108.4583 },
    { keys: ['đà nẵng', 'da nang'], lat: 16.0544, lng: 108.2022 },
    { keys: ['hội an', 'hoi an'], lat: 15.8801, lng: 108.338 },
    { keys: ['huế', 'hue'], lat: 16.4637, lng: 107.5909 },
    { keys: ['nha trang', 'khánh hòa'], lat: 12.2388, lng: 109.1967 },
    { keys: ['phú quốc', 'phu quoc'], lat: 10.2899, lng: 103.984 },
    { keys: ['hạ long', 'ha long', 'quảng ninh'], lat: 20.9101, lng: 107.1839 },
    { keys: ['sapa', 'sa pa', 'lào cai'], lat: 22.3364, lng: 103.8438 },
    { keys: ['hà nội', 'ha noi'], lat: 21.0285, lng: 105.8542 },
    { keys: ['hồ chí minh', 'sài gòn', 'tp.hcm', 'hcm'], lat: 10.7769, lng: 106.7009 },
    { keys: ['vũng tàu', 'vung tau'], lat: 10.346, lng: 107.0843 },
    { keys: ['cần thơ', 'can tho'], lat: 10.0452, lng: 105.7469 },
    { keys: ['quy nhơn', 'quy nhon'], lat: 13.7829, lng: 109.2197 },
    { keys: ['ninh bình', 'ninh binh', 'tràng an'], lat: 20.2506, lng: 105.9745 },
    { keys: ['bangkok', 'thái lan', 'thailand'], lat: 13.7563, lng: 100.5018 },
    { keys: ['singapore'], lat: 1.3521, lng: 103.8198 },
    { keys: ['tokyo', 'nhật bản', 'japan'], lat: 35.6762, lng: 139.6503 },
    { keys: ['seoul', 'hàn quốc', 'korea'], lat: 37.5665, lng: 126.978 },
  ];

  for (const p of presets) {
    if (p.keys.some((k) => dest.includes(k))) {
      return { lat: p.lat, lng: p.lng };
    }
  }
  return { lat: 16.0544, lng: 108.2022 };
}

module.exports = {
  VALID_CUSTOMER_ORDER_STATUSES,
  STOP_STATUS_LABELS,
  stripHtml,
  createHttpError,
  isJourneyAdmin,
  isAssignedGuide,
  isTourLead,
  assertCanOperate,
  hasValidOrderForDeparture,
  canUserViewJourney,
  getJourneyRecipientIds,
  buildJourneyStats,
  recalculateJourneyProgress,
  toLocalDateStr,
  getFallbackCoordsForTour,
};
