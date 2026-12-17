const Order = require('../models/order.model');
const OrderLog = require('../models/orderLog.model');
const CancellationRequest = require('../../cancellations/models/cancellationRequest.model');
const TourDeparture = require('../../departures/models/tourDeparture.model');
const TourJourney = require('../../journeys/models/tourJourney.model');
const couponService = require('../../promotions/services/coupon.service');
const refundService = require('../../cancellations/services/refund.service');
const { confirmSlotsForOrder, releaseSlotsForOrder } = require('./booking.helper');
const { getCancelFeePercent, calculateRefundAmount } = require('./booking.policy');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');
const { buildMongoRegexFilter } = require('../../../common/utils/regex.util');
const { PAYMENT } = require('../../../config/business.config');

const getAllOrdersAdmin = async (queryParams) => {
  const page = parseInt(queryParams.page, 10) || 1;
  const limit = parseInt(queryParams.limit, 10) || 10;
  const skip = (page - 1) * limit;

  const filter = {};
  if (queryParams.order_status) filter.order_status = queryParams.order_status;
  if (queryParams.payment_status) filter.payment_status = queryParams.payment_status;

  // MED-04: Escape $regex để chống lỗi cú pháp MongoDB và ReDoS
  const safeSearch = buildMongoRegexFilter(queryParams.search, 'i');
  if (safeSearch) {
    filter.$or = [
      { order_code: safeSearch },
      { 'customer_info.full_name': safeSearch },
      { 'customer_info.phone': safeSearch },
    ];
  }

  const [orders, total, statusAgg] = await Promise.all([
    Order.find(filter).select('-booking_customers.id_number').sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
    Order.aggregate([
      { $group: { _id: '$order_status', count: { $sum: 1 } } },
    ]),
  ]);

  const summary = {
    total: 0,
    pending_payment: 0,
    deposit_confirmed: 0,
    confirmed: 0,
    awaiting_staff: 0,
    completed: 0,
    cancelled: 0,
  };
  const keyMap = {
    PENDING_PAYMENT: 'pending_payment',
    DEPOSIT_CONFIRMED: 'deposit_confirmed',
    CONFIRMED: 'confirmed',
    AWAITING_STAFF: 'awaiting_staff',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
  };
  statusAgg.forEach((item) => {
    summary.total += item.count;
    const key = keyMap[item._id];
    if (key) summary[key] = item.count;
  });

  return { orders, summary, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

const getOrderDetailAdmin = async (orderId) => {
  const order = await Order.findById(orderId).lean();
  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.');
    err.statusCode = 404;
    throw err;
  }
  return order;
};

/**
 * Kiểm tra đơn hàng có đủ điều kiện đánh dấu hoàn thành (COMPLETED) thủ công hay không:
 * - Đơn phải đang ở trạng thái CONFIRMED (không chấp nhận AWAITING_STAFF, PENDING_PAYMENT, DEPOSIT_CONFIRMED, CANCELLED)
 * - Không có yêu cầu hủy đang chờ kiểm tra/duyệt (PENDING_REVIEW, REVIEWED)
 * - Chuyến đi (TourJourney hoặc TourDeparture) phải đã kết thúc (COMPLETED)
 */
const assertOrderCanBeMarkedCompleted = async (order) => {
  if (order.order_status !== 'CONFIRMED') {
    const err = new Error(
      'Chỉ có thể đánh dấu hoàn thành cho đơn hàng đã xác nhận thanh toán đủ (CONFIRMED).'
    );
    err.statusCode = 400;
    throw err;
  }

  const hasPendingCancel = await CancellationRequest.exists({
    order_id: order._id,
    status: { $in: ['PENDING_REVIEW', 'REVIEWED'] },
  });
  if (hasPendingCancel) {
    const err = new Error(
      'Đơn hàng đang có yêu cầu hủy chờ xử lý, không thể đánh dấu hoàn thành.'
    );
    err.statusCode = 400;
    throw err;
  }

  const items = Array.isArray(order.items) ? order.items : [];
  for (const item of items) {
    if (item.departure_id) {
      const [journey, departure] = await Promise.all([
        TourJourney.findOne({ departure_id: item.departure_id, deleted_at: null })
          .select('status completed_at')
          .lean(),
        TourDeparture.findById(item.departure_id).select('status start_datetime').lean(),
      ]);

      const journeyCompleted = journey?.status === 'COMPLETED';
      const departureCompleted = departure?.status === 'COMPLETED';
      if (!journeyCompleted && !departureCompleted) {
        const err = new Error(
          'Chuyến đi chưa kết thúc (hành trình và đợt khởi hành chưa ở trạng thái COMPLETED), chưa thể đánh dấu đơn hàng hoàn thành.'
        );
        err.statusCode = 400;
        throw err;
      }
    } else if (item.departure_date && new Date(item.departure_date) > new Date()) {
      const err = new Error(
        'Chuyến đi chưa kết thúc, chưa thể đánh dấu đơn hàng hoàn thành.'
      );
      err.statusCode = 400;
      throw err;
    }
  }
};

/**
 * Tự động chuyển toàn bộ đơn CONFIRMED (không có yêu cầu hủy đang chờ xử lý) của một đợt khởi hành sang COMPLETED
 * khi hành trình kết thúc (completeJourney). Các đơn AWAITING_STAFF / đang chờ hủy sẽ không bị tự chuyển.
 */
const completeEligibleOrdersForDeparture = async ({
  departureId,
  journeyId = null,
  actorId = null,
  completedAt = new Date(),
} = {}) => {
  if (!departureId) return { completedCount: 0, orderIds: [] };

  const confirmedOrders = await Order.find({
    'items.departure_id': departureId,
    order_status: 'CONFIRMED',
  })
    .select('_id')
    .lean();

  if (confirmedOrders.length === 0) {
    return { completedCount: 0, orderIds: [] };
  }

  const candidateIds = confirmedOrders.map((o) => o._id);
  const pendingCancelIds = await CancellationRequest.distinct('order_id', {
    order_id: { $in: candidateIds },
    status: { $in: ['PENDING_REVIEW', 'REVIEWED'] },
  });
  const excludedSet = new Set(pendingCancelIds.map((id) => String(id)));
  const eligibleIds = candidateIds.filter((id) => !excludedSet.has(String(id)));

  if (eligibleIds.length === 0) {
    return { completedCount: 0, orderIds: [] };
  }

  const updateRes = await Order.updateMany(
    { _id: { $in: eligibleIds }, order_status: 'CONFIRMED' },
    { $set: { order_status: 'COMPLETED', payment_expires_at: null } }
  );

  await OrderLog.insertMany(
    eligibleIds.map((orderId) => ({
      order_id: orderId,
      performed_by: actorId || null,
      action: 'STATUS_CHANGED',
      description:
        'Hệ thống tự động chuyển đơn sang Hoàn thành (COMPLETED) sau khi hành trình kết thúc.',
      metadata: {
        auto_completed: true,
        journey_id: journeyId || null,
        departure_id: departureId,
        completed_at: completedAt,
      },
    }))
  ).catch(() => {});

  return {
    completedCount: updateRes?.modifiedCount ?? eligibleIds.length,
    orderIds: eligibleIds,
  };
};

const updateOrderStatus = async (orderId, statusData, staffId = null) => {
  const { order_status, payment_status, cancel_reason } = statusData;
  const order = await Order.findById(orderId);
  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  if (payment_status === 'PAID') {
    order.payment_status = 'PAID';
    order.order_status = 'CONFIRMED';
    order.paid_amount = order.total_amount;
    order.remaining_amount = 0;
    order.payment_expires_at = null;
    await order.save();
    await confirmSlotsForOrder(order);
    await couponService.confirmCouponUsed(order._id);
    await OrderLog.create({
      order_id: order._id,
      performed_by: staffId,
      action: 'FULL_PAID',
      description: 'Xác nhận thanh toán đủ 100%, tour đã được chốt chỗ thành công.',
      metadata: { paid_amount: order.total_amount },
    });
    return order;
  }

  if (order_status === 'COMPLETED') {
    if (order.order_status === 'COMPLETED') {
      return order;
    }
    await assertOrderCanBeMarkedCompleted(order);
    order.order_status = 'COMPLETED';
    order.payment_expires_at = null;
    await order.save();
    await OrderLog.create({
      order_id: order._id,
      performed_by: staffId,
      action: 'STATUS_CHANGED',
      description: 'Nhân viên xác nhận đánh dấu đơn hàng đã hoàn thành (COMPLETED).',
      metadata: { manual_completed: true },
    });
    return order;
  }

  if (order_status === 'CANCELLED') {
    order.order_status = 'CANCELLED';
    order.cancel_reason = cancel_reason || 'Admin hủy đơn';
    order.cancel_type = 'STAFF';
    await order.save();
    await releaseSlotsForOrder(order);
    await couponService.releaseCouponReservation(order._id);
    await OrderLog.create({
      order_id: order._id,
      performed_by: staffId,
      action: 'STATUS_CHANGED',
      description: `Đơn hàng đã bị hủy bởi nhân viên: ${order.cancel_reason}`,
    });

    const firstTourName = order.items?.[0]?.tour_name || 'Tour du lịch';
    notificationService.sendCustomerNotification(EVENTS.CANCEL_APPROVED, order.user_id, {
      orderId: order._id.toString(),
      orderCode: order.order_code,
      tourName: firstTourName,
      refundAmount: 0,
      cancelFeePercent: 0,
      reason: order.cancel_reason,
    });

    return order;
  }

  if (payment_status) order.payment_status = payment_status;
  if (order_status) order.order_status = order_status;
  if (cancel_reason) order.cancel_reason = cancel_reason;
  await order.save();

  await OrderLog.create({
    order_id: order._id,
    performed_by: staffId,
    action: 'STATUS_CHANGED',
    description: `Cập nhật trạng thái: Đơn [${order.order_status}], Thanh toán [${order.payment_status}].`,
  });
  return order;
};

const confirmDeposit = async (orderId, staffId = null) => {
  const order = await Order.findById(orderId);
  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.');
    err.statusCode = 404;
    throw err;
  }
  if (order.order_status !== 'PENDING_PAYMENT') {
    const err = new Error('Chỉ có thể xác nhận cọc cho đơn đang chờ thanh toán (PENDING_PAYMENT).');
    err.statusCode = 400;
    throw err;
  }

  const deposit = order.deposit_amount || Math.ceil(order.total_amount * PAYMENT.DEPOSIT_RATE);
  order.payment_type = 'DEPOSIT_30';
  order.deposit_amount = deposit;
  order.paid_amount = deposit;
  order.remaining_amount = Math.max(0, order.total_amount - deposit);
  order.payment_status = 'DEPOSIT_PAID';
  order.order_status = 'DEPOSIT_CONFIRMED';
  order.payment_expires_at = null;
  await order.save();
  await confirmSlotsForOrder(order);

  await OrderLog.create({
    order_id: order._id,
    performed_by: staffId,
    action: 'DEPOSIT_PAID',
    description: `Xác nhận đặt cọc 30% thành công: ${deposit.toLocaleString('vi-VN')} đ. Còn nợ: ${order.remaining_amount.toLocaleString('vi-VN')} đ.`,
    metadata: { deposit_amount: deposit, remaining_amount: order.remaining_amount },
  });
  return order;
};

const companyCancelOrder = async (orderId, staffId = null, reason = 'Công ty thông báo hủy tour') => {
  const order = await Order.findById(orderId);
  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.');
    err.statusCode = 404;
    throw err;
  }
  if (['CANCELLED', 'COMPLETED'].includes(order.order_status)) {
    const err = new Error('Đơn hàng không thể hủy do đã hoàn thành hoặc đã bị hủy trước đó.');
    err.statusCode = 400;
    throw err;
  }

  const paidAmount = order.paid_amount || 0;
  order.order_status = 'CANCELLED';
  order.cancel_type = 'COMPANY';
  order.cancel_reason = reason;
  order.cancel_fee_percent = 0;
  order.cancel_fee_amount = 0;
  await order.save();
  await releaseSlotsForOrder(order);
  await couponService.releaseCouponReservation(order._id);

  let refund = null;
  if (paidAmount > 0) {
    refund = await refundService.createRefund(
      order._id,
      order.user_id,
      paidAmount,
      order.payment_method,
      `Công ty hủy tour: hoàn 100% số tiền đã đóng (${paidAmount.toLocaleString('vi-VN')} đ)`
    );
  }

  await OrderLog.create({
    order_id: order._id,
    performed_by: staffId,
    action: 'COMPANY_CANCELLED',
    description: `Công ty hủy tour: ${reason}. Số tiền hoàn: ${paidAmount.toLocaleString('vi-VN')} đ.`,
    metadata: { refund_amount: paidAmount },
  });

  const firstTourName = order.items?.[0]?.tour_name || 'Tour du lịch';
  notificationService.sendCustomerNotification(EVENTS.DEPARTURE_CANCELLED, order.user_id, {
    orderId: order._id.toString(),
    orderCode: order.order_code,
    tourName: firstTourName,
    reason,
  });

  return { order, refund };
};

const resolveOverdueOrder = async (orderId, staffId, payload) => {
  const { action, new_deadline, cancel_reason } = payload;
  const order = await Order.findById(orderId);
  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  if (action === 'EXTEND') {
    if (!new_deadline) {
      const err = new Error('Vui lòng chọn hạn thanh toán mới.');
      err.statusCode = 400;
      throw err;
    }
    const targetStatus = order.payment_status === 'DEPOSIT_PAID' ? 'DEPOSIT_CONFIRMED' : 'PENDING_PAYMENT';
    order.order_status = targetStatus;
    order.payment_deadline = new Date(new_deadline);
    await order.save();

    await OrderLog.create({
      order_id: order._id,
      performed_by: staffId,
      action: 'STATUS_CHANGED',
      description: `Gia hạn thanh toán đến ${new Date(new_deadline).toLocaleDateString('vi-VN')}, chuyển lại trạng thái [${targetStatus}].`,
      metadata: { new_deadline },
    });
    return order;
  }

  if (action === 'CANCEL') {
    const earliestDate = order.items?.reduce((earliest, it) => {
      if (!it.departure_date) return earliest;
      const d = new Date(it.departure_date);
      return !earliest || d < earliest ? d : earliest;
    }, null);

    const feePercent = earliestDate ? getCancelFeePercent(earliestDate) : 100;
    const { cancelFeeAmount, refundAmount } = calculateRefundAmount(order.paid_amount, order.total_amount, feePercent);

    order.order_status = 'CANCELLED';
    order.cancel_type = 'STAFF';
    order.cancel_reason = cancel_reason || 'Nhân viên hủy đơn do quá hạn thanh toán';
    order.cancel_fee_percent = feePercent;
    order.cancel_fee_amount = cancelFeeAmount;
    await order.save();
    await releaseSlotsForOrder(order);
    await couponService.releaseCouponReservation(order._id);

    let refund = null;
    if (refundAmount > 0) {
      refund = await refundService.createRefund(
        order._id,
        order.user_id,
        refundAmount,
        order.payment_method,
        `Nhân viên hủy đơn quá hạn: hoàn ${refundAmount.toLocaleString('vi-VN')} đ (phí ${feePercent}%)`
      );
    }

    await OrderLog.create({
      order_id: order._id,
      performed_by: staffId,
      action: 'CANCEL_APPROVED',
      description: `Nhân viên hủy đơn quá hạn. Phí hủy ${feePercent}% (${cancelFeeAmount.toLocaleString('vi-VN')} đ), Hoàn ${refundAmount.toLocaleString('vi-VN')} đ.`,
      metadata: { feePercent, cancelFeeAmount, refundAmount },
    });

    const firstTourName = order.items?.[0]?.tour_name || 'Tour du lịch';
    notificationService.sendCustomerNotification(EVENTS.CANCEL_APPROVED, order.user_id, {
      orderId: order._id.toString(),
      orderCode: order.order_code,
      tourName: firstTourName,
      paidAmount: order.paid_amount || 0,
      refundAmount,
      cancelFeePercent: feePercent,
      reason: order.cancel_reason,
      recipientName: order.customer_info?.full_name,
      recipientEmail: order.customer_info?.email,
    });

    return { order, refund };
  }

  if (action === 'CONFIRM_PAID') {
    order.payment_status = 'PAID';
    order.order_status = 'CONFIRMED';
    order.paid_amount = order.total_amount;
    order.remaining_amount = 0;
    order.payment_expires_at = null;
    await order.save();
    await confirmSlotsForOrder(order);
    await couponService.confirmCouponUsed(order._id);
    await OrderLog.create({
      order_id: order._id,
      performed_by: staffId,
      action: 'FULL_PAID',
      description: 'Nhân viên xác nhận đã nhận đủ 100% tiền đơn quá hạn, chuyển sang Đã xác nhận.',
    });
    return order;
  }

  const err = new Error('Hành động xử lý không hợp lệ (EXTEND, CANCEL hoặc CONFIRM_PAID).');
  err.statusCode = 400;
  throw err;
};

const addOrderNote = async (orderId, staffId, content) => {
  if (!content || !content.trim()) {
    const err = new Error('Nội dung ghi chú không được để trống.');
    err.statusCode = 400;
    throw err;
  }
  return OrderLog.create({
    order_id: orderId,
    performed_by: staffId,
    action: 'STAFF_NOTE',
    description: content.trim(),
  });
};

const getOrderLogs = async (orderId, options = {}) => {
  const { userId = null, isStaff = false } = options;

  const order = await Order.findById(orderId).select('user_id').lean();
  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  // Chặn IDOR (CRIT-01): không phải nhân viên có quyền booking.view thì bắt buộc phải là chủ đơn
  if (!isStaff) {
    const isOwner = Boolean(userId && order.user_id && order.user_id.toString() === userId.toString());
    if (!isOwner) {
      const err = new Error('Bạn không có quyền xem nhật ký đơn hàng này.');
      err.statusCode = 403;
      throw err;
    }
  }

  const filter = { order_id: orderId };
  // Khách hàng tuyệt đối không được thấy ghi chú nội bộ nhân viên (STAFF_NOTE)
  if (!isStaff) {
    filter.action = { $ne: 'STAFF_NOTE' };
  }

  return OrderLog.find(filter)
    .populate('performed_by', 'full_name email')
    .sort({ created_at: -1 })
    .lean();
};

module.exports = {
  getAllOrdersAdmin,
  getOrderDetailAdmin,
  assertOrderCanBeMarkedCompleted,
  completeEligibleOrdersForDeparture,
  updateOrderStatus,
  confirmDeposit,
  companyCancelOrder,
  resolveOverdueOrder,
  addOrderNote,
  getOrderLogs,
};
