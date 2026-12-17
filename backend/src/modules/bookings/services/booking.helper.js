const Tour = require('../../tours/models/tour.model');
const { resolveTourPrices } = require('../../tours/services/tour.pricing');
const departureService = require('../../departures/services/departure.service');
const departureSlotService = require('../../departures/services/departure-slot.service');
const Order = require('../models/order.model');
const OrderLog = require('../models/orderLog.model');
const Payment = require('../../payments/models/payment.model');
const couponService = require('../../promotions/services/coupon.service');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const { BOOKING } = require('../../../config/business.config');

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
 * Tự động hủy các đơn chưa thanh toán (paid_amount = 0) đã hết hạn giữ chỗ và không còn QR hiệu lực,
 * đồng thời dọn các đơn treo cũ chưa có payment_expires_at (created_at quá UNPAID_HOLD_MS).
 * Dùng cập nhật nguyên tử (CAS) để chống giải phóng chỗ/coupon trùng khi chạy đồng thời.
 */
const cancelExpiredUnpaidOrders = async () => {
  const now = new Date();
  const legacyCutoff = new Date(now.getTime() - BOOKING.UNPAID_HOLD_MS);

  const candidates = await Order.find({
    order_status: 'PENDING_PAYMENT',
    $and: [
      { $or: [{ paid_amount: 0 }, { paid_amount: { $exists: false } }, { paid_amount: null }] },
      {
        $or: [
          { payment_expires_at: { $ne: null, $lte: now } },
          { payment_expires_at: null, created_at: { $lte: legacyCutoff } },
        ],
      },
    ],
  })
    .select('_id order_code user_id items payment_expires_at created_at')
    .lean();

  let expiredCount = 0;
  for (const ord of candidates) {
    // Không hủy nếu đơn vẫn đang có giao dịch QR ZaloPay pending còn hiệu lực
    const hasActiveQr = await Payment.exists({
      order_id: ord._id,
      status: 'pending',
      expires_at: { $gt: now },
    });
    if (hasActiveQr) continue;

    const isLegacyHanging = !ord.payment_expires_at;
    const cancelReason = isLegacyHanging
      ? `Tự động hủy đơn chưa thanh toán quá hạn giữ chỗ (${BOOKING.UNPAID_HOLD_MINUTES} phút)`
      : `Hết thời hạn giữ chỗ thanh toán (${BOOKING.UNPAID_HOLD_MINUTES} phút)`;

    const cancelledOrder = await Order.findOneAndUpdate(
      {
        _id: ord._id,
        order_status: 'PENDING_PAYMENT',
        $or: [{ paid_amount: 0 }, { paid_amount: { $exists: false } }, { paid_amount: null }],
      },
      {
        $set: {
          order_status: 'CANCELLED',
          payment_status: 'FAILED',
          cancel_reason: cancelReason,
        },
      },
      { new: true }
    );

    if (!cancelledOrder) continue;

    try {
      await releaseSlotsForOrder(cancelledOrder);
    } catch {
      // Bỏ qua lỗi giải phóng slot nếu đợt khởi hành đã bị xóa
    }

    try {
      await couponService.releaseCouponReservation(cancelledOrder._id);
    } catch {
      // Bỏ qua lỗi hoàn lượt coupon nếu đơn không dùng coupon
    }

    await OrderLog.create({
      order_id: cancelledOrder._id,
      action: 'PAYMENT_EXPIRED',
      description: `${cancelReason}. Hệ thống tự động hủy đơn, giải phóng chỗ giữ tạm và hoàn lượt mã giảm giá (nếu có).`,
      metadata: {
        payment_expires_at: ord.payment_expires_at || null,
        legacy_hanging_cleanup: isLegacyHanging,
      },
    });

    if (cancelledOrder.user_id) {
      notificationService
        .sendCustomerNotification(EVENTS.ORDER_AUTO_CANCELLED, cancelledOrder.user_id, {
          orderId: cancelledOrder._id.toString(),
          orderCode: cancelledOrder.order_code,
          tourName: cancelledOrder.items?.[0]?.tour_name || 'Tour du lịch',
          reason: cancelReason,
          skipEmail: true,
        })
        .catch(() => {});
    }

    expiredCount++;
  }

  return { expiredCount };
};

/**
 * Chuyển đơn đã cọc 30% (DEPOSIT_CONFIRMED) quá hạn thanh toán 70% (D-16) sang "Chờ nhân viên xử lý" (AWAITING_STAFF).
 * Đơn chưa thanh toán (PENDING_PAYMENT, paid_amount = 0) do cancelExpiredUnpaidOrders tự hủy và giải phóng chỗ.
 */
const flagOverdueOrders = async () => {
  const now = new Date();
  const overdueOrders = await Order.find({
    order_status: 'DEPOSIT_CONFIRMED',
    payment_deadline: { $ne: null, $lte: now },
  }).select('_id order_status payment_deadline');

  let flaggedCount = 0;
  for (const ord of overdueOrders) {
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: ord._id, order_status: 'DEPOSIT_CONFIRMED' },
      { $set: { order_status: 'AWAITING_STAFF' } },
      { new: true }
    );

    if (updatedOrder) {
      await OrderLog.create({
        order_id: updatedOrder._id,
        action: 'OVERDUE_FLAGGED',
        description: 'Đơn hàng đã cọc quá hạn thanh toán phần còn lại, chuyển sang Chờ nhân viên xử lý.',
        metadata: { prev_status: ord.order_status, deadline: ord.payment_deadline },
      });
      notificationService
        .notifyAdminsByPermission(PERMISSIONS.BOOKING_MANAGE, {
          eventType: EVENTS.ADMIN_ORDER_OVERDUE,
          link: `/admin/orders/${updatedOrder._id}`,
          metadata: {
            orderId: updatedOrder._id.toString(),
            orderCode: updatedOrder.order_code || '',
            body: `Đơn #${updatedOrder.order_code || ''} đã quá hạn thanh toán phần còn lại và chuyển sang Chờ nhân viên xử lý.`,
          },
        })
        .catch(() => {});
      flaggedCount++;
    }
  }
  return { flaggedCount };
};

const expirePendingOrders = cancelExpiredUnpaidOrders;

module.exports = {
  generateOrderCode,
  buildOrderItems,
  reserveSlotsForOrderItems,
  mapBookingCustomers,
  confirmSlotsForOrder,
  releaseSlotsForOrder,
  cancelExpiredUnpaidOrders,
  flagOverdueOrders,
  expirePendingOrders,
};
