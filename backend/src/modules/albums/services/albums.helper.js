const Order = require('../../bookings/models/order.model');
const TourDeparture = require('../../departures/models/tourDeparture.model');
const TourJourney = require('../../journeys/models/tourJourney.model');
const SouvenirCard = require('../models/souvenirCard.model');
const permissionService = require('../../rbac/services/permission.service');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const { cloudinary } = require('../../../config/cloudinary.config');

const VALID_ORDER_STATUSES = ['DEPOSIT_CONFIRMED', 'CONFIRMED', 'COMPLETED'];
const VALID_PAYMENT_STATUSES = ['DEPOSIT_PAID', 'PAID'];

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function isSouvenirAdmin(user) {
  if (!user) return false;
  const roleCode = user.role_id?.code?.toLowerCase() || '';
  if (roleCode === 'admin') return true;
  if (Array.isArray(user.roles) && user.roles.includes('ADMIN')) return true;
  return await permissionService.hasPermission(user, PERMISSIONS.SOUVENIR_CARD_REVIEW);
}

async function canManageSouvenir(user) {
  if (!user) return false;
  if (await isSouvenirAdmin(user)) return true;
  return await permissionService.hasPermission(user, PERMISSIONS.SOUVENIR_ALBUM_VIEW);
}

async function hasValidOrderForDeparture(userId, departureId) {
  if (!userId || !departureId) return false;
  const order = await Order.findOne({
    user_id: userId,
    'items.departure_id': departureId,
    order_status: { $in: VALID_ORDER_STATUSES },
    payment_status: { $in: VALID_PAYMENT_STATUSES },
    cancel_type: null,
  })
    .select('_id')
    .lean();
  return !!order;
}

/**
 * Lấy danh sách toàn bộ hành khách hợp lệ của một đợt khởi hành
 * Loại bỏ các đơn đã hủy hoặc hoàn tiền (BR16)
 */
async function getValidDepartureCustomers(departureId) {
  if (!departureId) return [];

  const orders = await Order.find({
    'items.departure_id': departureId,
    order_status: { $in: VALID_ORDER_STATUSES },
    payment_status: { $in: VALID_PAYMENT_STATUSES },
    cancel_type: null,
  })
    .select('_id order_code user_id customer_info items booking_customers')
    .populate('user_id', 'full_name email phone')
    .lean();

  const customers = [];

  for (const order of orders) {
    const matchingItemIds = new Set(
      (order.items || [])
        .filter((item) => item.departure_id && item.departure_id.toString() === departureId.toString())
        .map((item) => item._id.toString())
    );

    (order.booking_customers || []).forEach((bc) => {
      if (bc.order_item_id && matchingItemIds.has(bc.order_item_id.toString())) {
        customers.push({
          order_id: order._id,
          order_code: order.order_code,
          owner_user_id: order.user_id?._id || order.user_id,
          owner_email: order.user_id?.email || order.customer_info?.email || null,
          order_item_id: bc.order_item_id,
          booking_customer_id: bc._id,
          full_name: bc.full_name,
          phone: bc.phone,
          email: bc.email || order.customer_info?.email || null,
          date_of_birth: bc.date_of_birth,
          gender: bc.gender,
          id_number: bc.id_number,
          note: bc.note,
        });
      }
    });
  }

  return customers;
}

/**
 * Kiểm tra đợt khởi hành đã hoàn thành chưa (BR01)
 */
async function isDepartureCompleted(departureId) {
  const departure = await TourDeparture.findById(departureId).lean();
  if (!departure || departure.deleted_at) {
    return { completed: false, departure: null, reason: 'Đợt khởi hành không tồn tại' };
  }

  if (departure.status === 'COMPLETED') {
    return { completed: true, departure };
  }

  const journey = await TourJourney.findOne({
    departure_id: departureId,
    deleted_at: null,
  }).lean();

  if (journey && journey.status === 'COMPLETED' && journey.completed_at) {
    return { completed: true, departure, journey };
  }

  return {
    completed: false,
    departure,
    journey,
    reason: 'Đợt khởi hành hoặc hành trình chưa ở trạng thái hoàn thành (COMPLETED)',
  };
}

/**
 * Tạo URL an toàn có chữ ký / có hạn dùng cho ảnh cá nhân của khách hàng
 */
function generateSecurePhotoUrl(photo, options = {}) {
  if (!photo || !photo.public_id) {
    return photo?.url || '';
  }

  const expiresInSeconds = options.expiresInSeconds || 3600;
  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;

  try {
    return cloudinary.url(photo.public_id, {
      sign_url: true,
      secure: true,
      expires_at: expiresAt,
      type: 'upload',
      transformation: options.transformation || [{ quality: 'auto', fetch_format: 'auto' }],
    });
  } catch (err) {
    return photo.url || '';
  }
}

/**
 * Render template lời chúc cá nhân hóa
 */
function renderGreetingTemplate(template, params = {}) {
  if (!template) return '';
  let result = template;
  result = result.replace(/\{\{\s*customer_name\s*\}\}/g, params.customer_name || 'Quý khách');
  result = result.replace(/\{\{\s*tour_name\s*\}\}/g, params.tour_name || 'chuyến đi');
  result = result.replace(/\{\{\s*departure_date\s*\}\}/g, params.departure_date || '');
  result = result.replace(/\{\{\s*departure_location\s*\}\}/g, params.departure_location || '');
  return result;
}

/**
 * Kiểm tra khách hàng có quyền xem thiệp không
 * Chỉ chủ đơn (owner_user_id) và thiệp ở trạng thái PUBLISHED mới được xem (BR04, BR05, BR15)
 */
function canCustomerViewCard(user, card) {
  if (!user || !card) return false;
  if (card.status !== 'PUBLISHED') return false;
  if (card.deleted_at) return false;

  const ownerId = card.owner_user_id?._id
    ? card.owner_user_id._id.toString()
    : card.owner_user_id?.toString();

  return ownerId === user._id.toString();
}

/**
 * Kiểm tra quyền riêng tư ảnh phía khách hàng (CRIT-04 / Q1):
 * Khách hàng CHỈ được xem và tải ảnh được gắn riêng cho mình (qua `assigned_customers` thuộc đơn hợp lệ
 * hoặc nằm trong `personal_photo_ids` của thiệp PUBLISHED thuộc chính khách đó).
 * Ảnh chung `SHARED` không gắn riêng cho khách sẽ bị từ chối (HTTP 403).
 */
async function canCustomerViewPhoto(user, photo) {
  if (!user || !photo || photo.deleted_at) return false;

  const userId = user._id;

  // 1. Kiểm tra qua danh sách hành khách được gắn trực tiếp trên ảnh
  if (Array.isArray(photo.assigned_customers) && photo.assigned_customers.length > 0) {
    const assignedOrderIds = photo.assigned_customers.map((c) => c.order_id);
    const orderMatch = await Order.findOne({
      _id: { $in: assignedOrderIds },
      user_id: userId,
      order_status: { $in: VALID_ORDER_STATUSES },
      payment_status: { $in: VALID_PAYMENT_STATUSES },
      cancel_type: null,
    })
      .select('_id')
      .lean();

    if (orderMatch) {
      // Đảm bảo khách có ít nhất 1 thiệp PUBLISHED thuộc đợt khởi hành/album này (BR15)
      const publishedCardExists = await SouvenirCard.exists({
        album_id: photo.album_id,
        owner_user_id: userId,
        status: 'PUBLISHED',
        deleted_at: null,
      });
      if (publishedCardExists) return true;
    }
  }

  // 2. Hoặc ảnh được gắn trực tiếp vào personal_photo_ids của thiệp PUBLISHED của chính khách đó
  const cardMatch = await SouvenirCard.exists({
    owner_user_id: userId,
    status: 'PUBLISHED',
    deleted_at: null,
    personal_photo_ids: photo._id,
  });

  return !!cardMatch;
}

module.exports = {
  VALID_ORDER_STATUSES,
  VALID_PAYMENT_STATUSES,
  createHttpError,
  isSouvenirAdmin,
  canManageSouvenir,
  hasValidOrderForDeparture,
  getValidDepartureCustomers,
  isDepartureCompleted,
  generateSecurePhotoUrl,
  renderGreetingTemplate,
  canCustomerViewCard,
  canCustomerViewPhoto,
};
