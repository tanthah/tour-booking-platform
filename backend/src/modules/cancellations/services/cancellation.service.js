const CancellationRequest = require('../models/cancellationRequest.model');
const Order = require('../../bookings/models/order.model');
const OrderLog = require('../../bookings/models/orderLog.model');
const refundService = require('./refund.service');
const couponService = require('../../promotions/services/coupon.service');
const { releaseSlotsForOrder } = require('../../bookings/services/booking.helper');
const {
  getDaysBeforeDeparture,
  getCancelFeePercent,
  calculateRefundAmount,
} = require('../../bookings/services/booking.policy');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const { buildMongoRegexFilter } = require('../../../common/utils/regex.util');

/**
 * Tìm ngày khởi hành sớm nhất trong đơn hàng và tính ước tính phí hủy / tiền hoàn theo booking.policy.js
 */
function estimateCancellationFee(order, overrideFeePercent = null) {
  const earliestDate = order?.items?.reduce((earliest, it) => {
    if (!it.departure_date) return earliest;
    const d = new Date(it.departure_date);
    if (Number.isNaN(d.getTime())) return earliest;
    return !earliest || d < earliest ? d : earliest;
  }, null);

  const daysBeforeDeparture = earliestDate ? getDaysBeforeDeparture(earliestDate) : 0;
  const policyFeePercent = earliestDate ? getCancelFeePercent(earliestDate) : 100;
  const feePercent =
    overrideFeePercent !== null && overrideFeePercent !== undefined
      ? Number(overrideFeePercent)
      : policyFeePercent;

  const { cancelFeeAmount, refundAmount } = calculateRefundAmount(
    order?.paid_amount || 0,
    order?.total_amount || 0,
    feePercent
  );

  return {
    departureDate: earliestDate,
    daysBeforeDeparture,
    policyFeePercent,
    cancelFeePercent: feePercent,
    cancelFeeAmount,
    refundAmount,
    paidAmount: Number(order?.paid_amount || 0),
    orderTotalAmount: Number(order?.total_amount || 0),
  };
}

/**
 * Khách hàng gửi yêu cầu hủy tour (Bước 0 của quy trình 2 bước — Q3)
 * - Tạo bản ghi CancellationRequest ở trạng thái PENDING_REVIEW
 * - KHÔNG hủy đơn hay giải phóng chỗ ngay cho đến khi Admin duyệt ở Bước 2
 * - Gửi thông báo Web cho khách (skipEmail: true để tránh spam) + thông báo kênh Admin cho nhân viên có quyền duyệt
 */
async function requestCancellation(userId, orderId, cancelReason = '') {
  const order = await Order.findById(orderId);
  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  if (order.user_id.toString() !== userId.toString()) {
    const err = new Error('Bạn không có quyền gửi yêu cầu hủy cho đơn hàng này.');
    err.statusCode = 403;
    throw err;
  }

  if (order.order_status === 'AWAITING_STAFF') {
    const err = new Error('Đơn hàng đang chờ nhân viên xử lý, vui lòng liên hệ bộ phận hỗ trợ.');
    err.statusCode = 400;
    throw err;
  }

  if (['CANCELLED', 'COMPLETED'].includes(order.order_status)) {
    const err = new Error('Đơn hàng đã hoàn thành hoặc đã bị hủy trước đó.');
    err.statusCode = 400;
    throw err;
  }

  // Chặn gửi trùng yêu cầu khi đang có yêu cầu chờ kiểm tra / chờ duyệt
  const existingPending = await CancellationRequest.findOne({
    order_id: order._id,
    status: { $in: ['PENDING_REVIEW', 'REVIEWED'] },
  }).lean();

  if (existingPending) {
    const err = new Error('Đơn hàng này đã có yêu cầu hủy đang được xử lý.');
    err.statusCode = 400;
    throw err;
  }

  const estimate = estimateCancellationFee(order);
  const normalizedReason = (cancelReason || '').trim() || 'Khách hàng yêu cầu hủy tour';

  const cancellationRequest = await CancellationRequest.create({
    order_id: order._id,
    user_id: userId,
    reason: normalizedReason,
    status: 'PENDING_REVIEW',
    departure_date: estimate.departureDate,
    days_before_departure: estimate.daysBeforeDeparture,
    order_total_amount: estimate.orderTotalAmount,
    paid_amount: estimate.paidAmount,
    cancel_fee_percent: estimate.cancelFeePercent,
    cancel_fee_amount: estimate.cancelFeeAmount,
    estimated_refund_amount: estimate.refundAmount,
  });

  await OrderLog.create({
    order_id: order._id,
    performed_by: userId,
    action: 'CANCEL_REQUESTED',
    description: `Khách hàng gửi yêu cầu hủy tour (Chờ nhân viên tiếp nhận). Phí dự kiến: ${estimate.cancelFeePercent}% (${estimate.cancelFeeAmount.toLocaleString('vi-VN')} đ), Hoàn dự kiến: ${estimate.refundAmount.toLocaleString('vi-VN')} đ. Lý do: ${normalizedReason}`,
    metadata: {
      cancellation_request_id: cancellationRequest._id,
      feePercent: estimate.cancelFeePercent,
      cancelFeeAmount: estimate.cancelFeeAmount,
      refundAmount: estimate.refundAmount,
    },
  });

  const firstTourName = order.items?.[0]?.tour_name || 'Tour du lịch';

  // Thông báo Web + Email xác nhận đã tiếp nhận yêu cầu hủy cho khách hàng
  notificationService.sendCustomerNotification(EVENTS.CANCEL_REQUESTED, userId, {
    orderId: order._id.toString(),
    orderCode: order.order_code,
    tourName: firstTourName,
    cancellationRequestId: cancellationRequest._id.toString(),
    reason: normalizedReason,
    recipientName: order.customer_info?.full_name,
    recipientEmail: order.customer_info?.email,
  });

  // Thông báo kênh Admin tới Nhân viên có quyền booking.cancel_review & Admin có refund.approve
  notificationService.notifyAdminsByPermission(
    [PERMISSIONS.BOOKING_CANCEL_REVIEW, PERMISSIONS.REFUND_APPROVE],
    {
      eventType: EVENTS.ADMIN_CANCEL_REQUEST,
      link: `/admin/cancellations/${cancellationRequest._id}`,
      metadata: {
        orderId: order._id.toString(),
        orderCode: order.order_code,
        cancellationRequestId: cancellationRequest._id.toString(),
        customerName: order.customer_info?.full_name || '',
        tourName: firstTourName,
        reason: normalizedReason,
      },
    }
  );

  return {
    cancellationRequest,
    estimate,
    order,
  };
}

/**
 * Lấy danh sách yêu cầu hủy, ước tính phí & lịch sử hoàn tiền của 1 đơn hàng (kiểm soát quyền sở hữu — MED-01)
 */
async function getOrderCancellationsForUser(orderId, userId, isStaffOrAdmin = false) {
  const order = await Order.findById(orderId).lean();
  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  const isOwner = Boolean(
    userId && order.user_id && order.user_id.toString() === userId.toString()
  );
  if (!isOwner && !isStaffOrAdmin) {
    const err = new Error('Bạn không có quyền xem thông tin hủy tour của đơn hàng này.');
    err.statusCode = 403;
    throw err;
  }

  const [cancellationRequests, refunds] = await Promise.all([
    CancellationRequest.find({ order_id: orderId })
      .populate('reviewed_by', 'full_name email')
      .populate('approved_by', 'full_name email')
      .populate('refund_id')
      .sort({ created_at: -1 })
      .lean(),
    refundService.getRefundsByOrder(orderId),
  ]);

  const estimate = estimateCancellationFee(order);

  return {
    cancellationRequests,
    refunds,
    estimate,
  };
}

/**
 * Danh sách yêu cầu hủy của khách hàng hiện tại
 */
async function getMyCancellations(userId, queryParams = {}) {
  const page = Math.max(1, parseInt(queryParams.page, 10) || 1);
  const limit = Math.max(1, Math.min(50, parseInt(queryParams.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const filter = { user_id: userId };
  if (queryParams.status) filter.status = queryParams.status;

  const [items, total] = await Promise.all([
    CancellationRequest.find(filter)
      .populate('order_id', 'order_code order_status payment_status total_amount paid_amount items')
      .populate('refund_id', 'status refund_amount refund_method transaction_id zp_refund_id completed_at')
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CancellationRequest.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

/**
 * Danh sách tất cả yêu cầu hủy cho Admin / Staff (HIGH-03, II.5 #3–7)
 */
async function listCancellationsAdmin({ page = 1, limit = 15, status, search = '' } = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (status) filter.status = status;

  const safeSearch = buildMongoRegexFilter(search, 'i');
  if (safeSearch) {
    const matchedOrders = await Order.find({
      $or: [
        { order_code: safeSearch },
        { 'customer_info.full_name': safeSearch },
        { 'customer_info.phone': safeSearch },
      ],
    })
      .select('_id')
      .limit(100)
      .lean();
    const orderIds = matchedOrders.map((o) => o._id);

    const orClauses = [{ reason: safeSearch }];
    if (orderIds.length > 0) {
      orClauses.push({ order_id: { $in: orderIds } });
    }
    filter.$or = orClauses;
  }

  const [items, total, statusAgg] = await Promise.all([
    CancellationRequest.find(filter)
      .populate('order_id', 'order_code order_status payment_status payment_method total_amount paid_amount customer_info items')
      .populate('user_id', 'full_name email phone')
      .populate('reviewed_by', 'full_name email')
      .populate('approved_by', 'full_name email')
      .populate('refund_id', 'status refund_amount refund_method transaction_id zp_refund_id completed_at')
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    CancellationRequest.countDocuments(filter),
    CancellationRequest.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const summary = {
    pending_review: 0,
    reviewed: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  };

  for (const row of statusAgg) {
    summary.total += row.count;
    if (row._id === 'PENDING_REVIEW') summary.pending_review = row.count;
    if (row._id === 'REVIEWED') summary.reviewed = row.count;
    if (row._id === 'APPROVED') summary.approved = row.count;
    if (row._id === 'REJECTED') summary.rejected = row.count;
  }

  return {
    items,
    summary,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
}

/**
 * Chi tiết 1 yêu cầu hủy tour cho Admin / Staff
 */
async function getCancellationDetailAdmin(cancellationId) {
  const cancellation = await CancellationRequest.findById(cancellationId)
    .populate('order_id')
    .populate('user_id', 'full_name email phone')
    .populate('reviewed_by', 'full_name email')
    .populate('approved_by', 'full_name email')
    .populate('refund_id')
    .lean();

  if (!cancellation) {
    const err = new Error('Yêu cầu hủy tour không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  const orderId = cancellation.order_id?._id || cancellation.order_id;
  const refunds = orderId ? await refundService.getRefundsByOrder(orderId) : [];
  const liveEstimate = cancellation.order_id
    ? estimateCancellationFee(cancellation.order_id)
    : null;

  return {
    cancellationRequest: cancellation,
    refunds,
    liveEstimate,
  };
}

/**
 * Bước 1: Nhân viên tiếp nhận & kiểm tra yêu cầu hủy (booking.cancel_review)
 * Chuyển trạng thái PENDING_REVIEW → REVIEWED và báo cho Admin/Trưởng phòng có quyền refund.approve
 */
async function reviewCancellation(cancellationId, staffId, { review_note = '', recommended_fee_percent = null } = {}) {
  const cancellation = await CancellationRequest.findById(cancellationId);
  if (!cancellation) {
    const err = new Error('Yêu cầu hủy tour không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  if (cancellation.status !== 'PENDING_REVIEW') {
    const err = new Error('Chỉ có thể tiếp nhận kiểm tra yêu cầu hủy đang ở trạng thái Chờ kiểm tra (PENDING_REVIEW).');
    err.statusCode = 400;
    throw err;
  }

  const order = await Order.findById(cancellation.order_id).lean();
  const feePercent =
    recommended_fee_percent !== null && recommended_fee_percent !== undefined && recommended_fee_percent !== ''
      ? Number(recommended_fee_percent)
      : cancellation.cancel_fee_percent;

  const recalc = calculateRefundAmount(
    order?.paid_amount ?? cancellation.paid_amount,
    order?.total_amount ?? cancellation.order_total_amount,
    feePercent
  );

  cancellation.status = 'REVIEWED';
  cancellation.reviewed_by = staffId;
  cancellation.reviewed_at = new Date();
  cancellation.review_note = (review_note || '').trim();
  cancellation.recommended_fee_percent = feePercent;
  cancellation.recommended_refund_amount = recalc.refundAmount;
  await cancellation.save();

  await OrderLog.create({
    order_id: cancellation.order_id,
    performed_by: staffId,
    action: 'STAFF_NOTE',
    description: `Nhân viên đã kiểm tra yêu cầu hủy (Đề xuất phí ${feePercent}%, hoàn ${recalc.refundAmount.toLocaleString('vi-VN')} đ). ${cancellation.review_note ? `Ghi chú: ${cancellation.review_note}` : ''}`.trim(),
    metadata: {
      cancellation_request_id: cancellation._id,
      recommended_fee_percent: feePercent,
      recommended_refund_amount: recalc.refundAmount,
    },
  });

  // Thông báo Admin / Trưởng phòng có quyền refund.approve vào phê duyệt Bước 2
  notificationService.notifyAdminsByPermission(PERMISSIONS.REFUND_APPROVE, {
    eventType: EVENTS.ADMIN_CANCEL_PENDING_APPROVAL,
    link: `/admin/cancellations/${cancellation._id}`,
    metadata: {
      orderId: cancellation.order_id.toString(),
      orderCode: order?.order_code || '',
      cancellationRequestId: cancellation._id.toString(),
      body: `Nhân viên đã kiểm tra yêu cầu hủy đơn #${order?.order_code || ''} (đề xuất hoàn ${recalc.refundAmount.toLocaleString('vi-VN')} đ). Chờ phê duyệt.`,
    },
    excludeUserId: staffId,
  });

  return getCancellationDetailAdmin(cancellation._id);
}

/**
 * Bước 2: Admin / Trưởng phòng phê duyệt yêu cầu hủy (refund.approve)
 * - Cập nhật Order sang CANCELLED
 * - Giải phóng chỗ ngồi (booked_slots / reserved_slots) & hoàn lượt coupon
 * - Tạo bản ghi Refund (nếu số tiền hoàn > 0) để tiến hành hoàn tiền ở Bước 3
 * - Gửi thông báo Web + Email EVENTS.CANCEL_APPROVED cho khách hàng
 */
async function approveCancellation(cancellationId, adminId, { approval_note = '', cancel_fee_percent = null } = {}) {
  const cancellation = await CancellationRequest.findById(cancellationId);
  if (!cancellation) {
    const err = new Error('Yêu cầu hủy tour không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  if (!['PENDING_REVIEW', 'REVIEWED'].includes(cancellation.status)) {
    const err = new Error('Yêu cầu hủy này đã được xử lý trước đó.');
    err.statusCode = 400;
    throw err;
  }

  const order = await Order.findById(cancellation.order_id);
  if (!order) {
    const err = new Error('Đơn hàng liên kết không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  if (['CANCELLED', 'COMPLETED'].includes(order.order_status)) {
    const err = new Error('Đơn hàng đã hoàn thành hoặc đã bị hủy trước đó.');
    err.statusCode = 400;
    throw err;
  }

  const resolvedFeePercent =
    cancel_fee_percent !== null && cancel_fee_percent !== undefined && cancel_fee_percent !== ''
      ? Number(cancel_fee_percent)
      : cancellation.recommended_fee_percent !== null && cancellation.recommended_fee_percent !== undefined
        ? cancellation.recommended_fee_percent
        : cancellation.cancel_fee_percent;

  const { cancelFeeAmount, refundAmount } = calculateRefundAmount(
    order.paid_amount,
    order.total_amount,
    resolvedFeePercent
  );

  // Cập nhật đơn hàng sang trạng thái CANCELLED
  order.order_status = 'CANCELLED';
  order.cancel_type = 'CUSTOMER';
  order.cancel_reason = cancellation.reason;
  order.cancel_fee_percent = resolvedFeePercent;
  order.cancel_fee_amount = cancelFeeAmount;
  await order.save();

  // Giải phóng chỗ ngồi & hoàn lại lượt sử dụng coupon
  await releaseSlotsForOrder(order);
  await couponService.releaseCouponReservation(order._id);

  // Tạo bản ghi hoàn tiền nếu có số tiền hoàn > 0
  let refund = null;
  if (refundAmount > 0) {
    refund = await refundService.createRefund(
      order._id,
      order.user_id,
      refundAmount,
      order.payment_method,
      `Duyệt hủy tour theo yêu cầu: hoàn ${refundAmount.toLocaleString('vi-VN')} đ (phí hủy ${resolvedFeePercent}%)`,
      { cancellation_request_id: cancellation._id }
    );
  }

  cancellation.status = 'APPROVED';
  cancellation.approved_by = adminId;
  cancellation.approved_at = new Date();
  cancellation.approval_note = (approval_note || '').trim();
  cancellation.approved_fee_percent = resolvedFeePercent;
  cancellation.approved_refund_amount = refundAmount;
  cancellation.refund_id = refund?._id || null;
  await cancellation.save();

  await OrderLog.create({
    order_id: order._id,
    performed_by: adminId,
    action: 'CANCEL_APPROVED',
    description: `Admin đã phê duyệt hủy đơn. Phí hủy ${resolvedFeePercent}% (${cancelFeeAmount.toLocaleString('vi-VN')} đ), Hoàn ${refundAmount.toLocaleString('vi-VN')} đ.${cancellation.approval_note ? ` Ghi chú: ${cancellation.approval_note}` : ''}`,
    metadata: {
      cancellation_request_id: cancellation._id,
      feePercent: resolvedFeePercent,
      cancelFeeAmount,
      refundAmount,
      refund_id: refund?._id || null,
    },
  });

  const firstTourName = order.items?.[0]?.tour_name || 'Tour du lịch';

  // Thông báo Web + Email phê duyệt hủy tour cho khách hàng
  notificationService.sendCustomerNotification(EVENTS.CANCEL_APPROVED, order.user_id, {
    orderId: order._id.toString(),
    orderCode: order.order_code,
    tourName: firstTourName,
    paidAmount: order.paid_amount || 0,
    refundAmount,
    cancelFeePercent: resolvedFeePercent,
    reason: cancellation.reason,
    recipientName: order.customer_info?.full_name,
    recipientEmail: order.customer_info?.email,
  });

  const detail = await getCancellationDetailAdmin(cancellation._id);
  return {
    ...detail,
    order,
    refund,
  };
}

/**
 * Bước 2 (nhánh từ chối): Admin / Trưởng phòng từ chối yêu cầu hủy (refund.approve)
 */
async function rejectCancellation(cancellationId, adminId, { reason = '' } = {}) {
  const cancellation = await CancellationRequest.findById(cancellationId);
  if (!cancellation) {
    const err = new Error('Yêu cầu hủy tour không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  if (!['PENDING_REVIEW', 'REVIEWED'].includes(cancellation.status)) {
    const err = new Error('Yêu cầu hủy này đã được xử lý trước đó.');
    err.statusCode = 400;
    throw err;
  }

  const normalizedReason = (reason || '').trim();
  if (!normalizedReason) {
    const err = new Error('Vui lòng nhập lý do từ chối yêu cầu hủy.');
    err.statusCode = 400;
    throw err;
  }

  const order = await Order.findById(cancellation.order_id).lean();

  cancellation.status = 'REJECTED';
  cancellation.approved_by = adminId;
  cancellation.approved_at = new Date();
  cancellation.rejected_reason = normalizedReason;
  await cancellation.save();

  await OrderLog.create({
    order_id: cancellation.order_id,
    performed_by: adminId,
    action: 'CANCEL_REJECTED',
    description: `Admin từ chối yêu cầu hủy tour. Lý do: ${normalizedReason}`,
    metadata: {
      cancellation_request_id: cancellation._id,
      reason: normalizedReason,
    },
  });

  const firstTourName = order?.items?.[0]?.tour_name || 'Tour du lịch';

  notificationService.sendCustomerNotification(EVENTS.CANCEL_REJECTED, cancellation.user_id, {
    orderId: cancellation.order_id.toString(),
    orderCode: order?.order_code || '',
    tourName: firstTourName,
    reason: normalizedReason,
    recipientName: order?.customer_info?.full_name,
    recipientEmail: order?.customer_info?.email,
  });

  return getCancellationDetailAdmin(cancellation._id);
}

module.exports = {
  estimateCancellationFee,
  requestCancellation,
  getOrderCancellationsForUser,
  getMyCancellations,
  listCancellationsAdmin,
  getCancellationDetailAdmin,
  reviewCancellation,
  approveCancellation,
  rejectCancellation,
};
