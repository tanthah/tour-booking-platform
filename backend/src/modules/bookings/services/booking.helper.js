const Tour = require('../../tours/models/tour.model');
const { resolveTourPrices } = require('../../tours/services/tour.pricing');
const departureService = require('../../departures/services/departure.service');
const departureSlotService = require('../../departures/services/departure-slot.service');
const Order = require('../models/order.model');
const OrderLog = require('../models/orderLog.model');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

/**
 * Sinh mã đơn hàng duy nhất: ORD-YYYYMMDD-XXXX (4 ký tự hex)
 */
const generateOrderCode = () => {
  const now = new Date();
  const dateStr = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('');
  const rand = Math.random().toString(16).slice(2, 6).toUpperCase();
  return `ORD-${dateStr}-${rand}`;
};

/**
 * Xây dựng danh sách order items kèm snapshot giá & thông tin từ DB
 */
const buildOrderItems = async (cartItems, departuresMap = {}) => {
  const tourIds = cartItems.map((item) => item.tour_id);
  const tours = await Tour.find({ _id: { $in: tourIds }, deleted_at: null });
  const tourMap = {};
  tours.forEach((t) => { tourMap[t._id.toString()] = t; });

  const departureIds = cartItems
    .map((item) => (item._id && departuresMap[item._id.toString()]) || item.departure_id)
    .filter(Boolean);
  const departures = departureIds.length > 0
    ? await departureService.getDeparturesByIds(departureIds)
    : [];
  const depMap = {};
  departures.forEach((d) => { depMap[d._id.toString()] = d; });

  const orderItems = [];
  let subtotal = 0;

  for (const cartItem of cartItems) {
    const tour = tourMap[cartItem.tour_id.toString()];
    if (!tour) {
      const err = new Error(`Tour ${cartItem.tour_id} không tồn tại hoặc đã bị xóa.`);
      err.statusCode = 400;
      throw err;
    }

    const { priceAdult, priceChild, priceBaby } = resolveTourPrices(tour);

    const qtyAdult = cartItem.quantity_adult ?? cartItem.quantity ?? 1;
    const qtyChild = cartItem.quantity_child ?? 0;
    const qtyBaby = cartItem.quantity_baby ?? 0;
    const totalQty = qtyAdult + qtyChild + qtyBaby;

    const itemSubtotal =
      (priceAdult * qtyAdult) + (priceChild * qtyChild) + (priceBaby * qtyBaby);
    subtotal += itemSubtotal;

    const cartItemId = cartItem._id ? cartItem._id.toString() : '';
    const departureId = (cartItemId && departuresMap[cartItemId]) || cartItem.departure_id || null;
    const dep = departureId ? depMap[departureId.toString()] : null;

    orderItems.push({
      tour_id: tour._id,
      departure_id: departureId,
      tour_name: tour.title,
      tour_code: tour.code,
      main_image: tour.main_image,
      departure_date: dep?.start_datetime || dep?.departure_date || tour.departure_date || null,
      departure_location: dep?.meeting_point || dep?.departure_location || '',
      meeting_point: dep?.meeting_point || dep?.departure_location || '',
      duration: tour.duration || '',
      price_adult: priceAdult,
      price_child: priceChild,
      price_baby: priceBaby,
      quantity_adult: qtyAdult,
      quantity_child: qtyChild,
      quantity_baby: qtyBaby,
      quantity: totalQty,
      subtotal: itemSubtotal,
    });
  }

  return { orderItems, subtotal };
};

/**
 * Giữ chỗ tạm trên TourDeparture (ủy quyền sang departure-slot.service.js — MED-01/MED-02)
 */
const reserveSlotsForOrderItems = async (orderItems, session) => {
  await departureSlotService.reserveSlotsForItems(orderItems, session);
};

/**
 * Gắn danh sách booking_customers vào order_item_id tương ứng
 */
const mapBookingCustomers = (bookingCustomers, cartItems, order) => {
  const itemIdMap = {};
  cartItems.forEach((ci, idx) => {
    itemIdMap[ci._id.toString()] = order.items[idx]._id;
  });

  const countByCartItemId = {};
  for (const cust of bookingCustomers) {
    const key = cust.cart_item_id;
    countByCartItemId[key] = (countByCartItemId[key] || 0) + 1;
  }

  for (let i = 0; i < cartItems.length; i++) {
    const ci = cartItems[i];
    const orderItem = order.items[i];
    const cartItemId = ci._id.toString();
    const actualCount = countByCartItemId[cartItemId] || 0;
    const expectedCount = orderItem.quantity;

    if (actualCount !== expectedCount) {
      const err = new Error(
        `Số lượng thông tin khách (${actualCount}) không khớp với tổng số chỗ đã đặt (${expectedCount}) cho tour "${orderItem.tour_name}".`
      );
      err.statusCode = 400;
      throw err;
    }
  }

  return bookingCustomers.map((cust) => {
    const orderItemId = itemIdMap[cust.cart_item_id];
    if (!orderItemId) {
      const err = new Error(`cart_item_id "${cust.cart_item_id}" không hợp lệ.`);
      err.statusCode = 400;
      throw err;
    }
    return {
      order_item_id: orderItemId,
      full_name: cust.full_name,
      phone: cust.phone,
      email: cust.email || null,
      date_of_birth: cust.date_of_birth || null,
      gender: cust.gender || null,
      id_number: cust.id_number || null,
      note: cust.note || '',
    };
  });
};

/**
 * Chuyển reserved → booked cho toàn bộ items trong đơn khi thanh toán thành công (MED-01/MED-02)
 */
const confirmSlotsForOrder = async (order) => {
  await departureSlotService.confirmSlotsForItems(order?.items || []);
};

/**
 * Giải phóng chỗ khi hủy đơn (MED-01/MED-02)
 */
const releaseSlotsForOrder = async (order) => {
  const isReserved = !['PAID', 'DEPOSIT_PAID'].includes(order?.payment_status);
  await departureSlotService.releaseSlotsForItems(order?.items || [], { isReserved });
};

/**
 * Chuyển đơn quá hạn thanh toán sang "Chờ nhân viên xử lý" (AWAITING_STAFF)
 * Chạy định kỳ qua expire-order.job.js (không chạy đồng bộ trong HTTP GET — MED-04)
 */
const flagOverdueOrders = async () => {
  const now = new Date();
  const overdueOrders = await Order.find({
    order_status: { $in: ['PENDING_PAYMENT', 'DEPOSIT_CONFIRMED'] },
    $or: [
      { payment_deadline: { $ne: null, $lte: now } },
      { payment_expires_at: { $ne: null, $lte: now }, payment_deadline: null },
    ],
  }).select('_id order_status payment_deadline payment_expires_at');

  let flaggedCount = 0;
  for (const ord of overdueOrders) {
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: ord._id, order_status: { $in: ['PENDING_PAYMENT', 'DEPOSIT_CONFIRMED'] } },
      { $set: { order_status: 'AWAITING_STAFF' } },
      { new: true }
    );

    if (updatedOrder) {
      await OrderLog.create({
        order_id: updatedOrder._id,
        action: 'OVERDUE_FLAGGED',
        description: 'Đơn hàng quá hạn thanh toán, chuyển sang Chờ nhân viên xử lý.',
        metadata: { prev_status: ord.order_status, deadline: ord.payment_deadline || ord.payment_expires_at },
      });
      notificationService
        .notifyAdminsByPermission(PERMISSIONS.BOOKING_MANAGE, {
          eventType: EVENTS.ADMIN_ORDER_OVERDUE,
          link: `/admin/orders/${updatedOrder._id}`,
          metadata: {
            orderId: updatedOrder._id.toString(),
            orderCode: updatedOrder.order_code || '',
            body: `Đơn #${updatedOrder.order_code || ''} đã quá hạn thanh toán và chuyển sang Chờ nhân viên xử lý.`,
          },
        })
        .catch(() => {});
      flaggedCount++;
    }
  }
  return { flaggedCount };
};

const expirePendingOrders = flagOverdueOrders;

module.exports = {
  generateOrderCode,
  buildOrderItems,
  reserveSlotsForOrderItems,
  mapBookingCustomers,
  confirmSlotsForOrder,
  releaseSlotsForOrder,
  flagOverdueOrders,
  expirePendingOrders,
};
