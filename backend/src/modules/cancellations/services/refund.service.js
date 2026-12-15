const Refund = require('../models/refund.model');
const Order = require('../../bookings/models/order.model');
const OrderLog = require('../../bookings/models/orderLog.model');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');
const mailerService = require('../../../infrastructure/mailer/mailer.service');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

/**
 * Bắn cả chuông lẫn email cảnh báo hoàn tiền thất bại tới Admin + nhân viên có refund.approve/refund.process (trừ actor).
 */
const notifyRefundFailed = async ({ refund, order, staffId = null, note = '' }) => {
  const perms = [PERMISSIONS.REFUND_APPROVE, PERMISSIONS.REFUND_PROCESS];
  const orderCode = order?.order_code || '';
  const reasonText = note || 'Cần kiểm tra lại.';
  const link = refund.cancellation_request_id
    ? `/admin/cancellations/${refund.cancellation_request_id}`
    : '/admin/cancellations';

  notificationService
    .notifyAdminsByPermission(perms, {
      eventType: EVENTS.ADMIN_REFUND_FAILED,
      link,
      metadata: {
        orderId: refund.order_id.toString(),
        orderCode,
        refundId: refund._id.toString(),
        cancellationRequestId: refund.cancellation_request_id?.toString() || null,
        body: `Hoàn tiền cho đơn #${orderCode} thất bại: ${reasonText}`,
      },
      excludeUserId: staffId,
    })
    .catch(() => {});

  // Gửi email cảnh báo tới đúng nhóm người nhận có quyền (sau hotfix H1)
  notificationService
    .findEligibleAdminRecipients(perms, staffId)
    .then((recipients) =>
      Promise.allSettled(
        recipients
          .filter((r) => r.email)
          .map((recipient) =>
            mailerService.sendAdminRefundFailedEmail({
              to: recipient.email,
              recipientName: recipient.full_name || 'bạn',
              orderCode,
              refundAmount: refund.refund_amount,
              reason: reasonText,
              cancellationRequestId: refund.cancellation_request_id?.toString() || '',
              idempotencyKey: `ADMIN_REFUND_FAILED:${refund._id}:${recipient._id}:${Date.now().toString().slice(0, 8)}`,
            })
          )
      )
    )
    .catch((err) => {
      console.error('[RefundService] Lỗi gửi email ADMIN_REFUND_FAILED:', err.message);
    });
};

/**
 * Refund Service — Quản lý quy trình hoàn tiền theo 4 trạng thái (Phase 24)
 * PENDING → PROCESSING → COMPLETED / FAILED
 */

const createRefund = async (
  orderId,
  userId,
  refundAmount,
  refundMethod,
  note = '',
  extra = {}
) => {
  if (refundAmount <= 0) return null;

  const refund = await Refund.create({
    order_id: orderId,
    cancellation_request_id: extra.cancellation_request_id || null,
    user_id: userId,
    refund_amount: refundAmount,
    refund_method: refundMethod || 'COUNTER',
    status: 'PENDING',
    note: note || 'Yêu cầu hoàn tiền tự động khi hủy đơn',
  });

  await OrderLog.create({
    order_id: orderId,
    action: 'REFUND_CREATED',
    description: `Tạo yêu cầu hoàn tiền: ${refundAmount.toLocaleString('vi-VN')} đ qua ${refundMethod || 'COUNTER'}.`,
    metadata: {
      refund_id: refund._id,
      refund_amount: refundAmount,
      cancellation_request_id: extra.cancellation_request_id || null,
    },
  });

  return refund;
};

const processRefund = async (refundId, staffId) => {
  const refund = await Refund.findById(refundId);
  if (!refund) {
    const err = new Error('Yêu cầu hoàn tiền không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  if (!['PENDING', 'FAILED'].includes(refund.status)) {
    const err = new Error(
      'Chỉ có thể xử lý yêu cầu hoàn tiền đang ở trạng thái Chờ duyệt (PENDING) hoặc Thất bại (FAILED).'
    );
    err.statusCode = 400;
    throw err;
  }

  refund.status = 'PROCESSING';
  refund.approved_at = new Date();
  refund.approved_by = staffId;
  await refund.save();

  await OrderLog.create({
    order_id: refund.order_id,
    performed_by: staffId,
    action: 'REFUND_PROCESSING',
    description: 'Nhân viên đã duyệt và đang tiến hành hoàn tiền cho khách hàng.',
    metadata: { refund_id: refund._id },
  });

  return refund;
};

const completeRefund = async (refundId, staffId, transactionId = null) => {
  const refund = await Refund.findById(refundId);
  if (!refund) {
    const err = new Error('Yêu cầu hoàn tiền không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  if (refund.status !== 'PROCESSING') {
    const err = new Error('Chỉ có thể hoàn thành yêu cầu hoàn tiền đang xử lý (PROCESSING).');
    err.statusCode = 400;
    throw err;
  }

  refund.status = 'COMPLETED';
  refund.completed_at = new Date();
  if (transactionId) refund.transaction_id = transactionId;
  await refund.save();

  const order = await Order.findByIdAndUpdate(
    refund.order_id,
    { $set: { payment_status: 'REFUNDED' } },
    { new: true }
  ).lean();

  await OrderLog.create({
    order_id: refund.order_id,
    performed_by: staffId,
    action: 'REFUND_COMPLETED',
    description: `Hoàn tiền thành công: ${refund.refund_amount.toLocaleString('vi-VN')} đ.${transactionId ? ` Mã GD: ${transactionId}` : ''}`,
    metadata: { refund_id: refund._id, transaction_id: transactionId },
  });

  // Thông báo hoàn tiền thành công (Web + Email) cho khách hàng
  notificationService.sendCustomerNotification(EVENTS.REFUND_SUCCESS, refund.user_id, {
    orderId: refund.order_id.toString(),
    orderCode: order?.order_code || '',
    refundId: refund._id.toString(),
    refundAmount: refund.refund_amount,
    paymentMethod: refund.refund_method,
    transactionId: transactionId || '',
    recipientName: order?.customer_info?.full_name,
    recipientEmail: order?.customer_info?.email,
  });

  return refund;
};

const failRefund = async (refundId, staffId, note = '') => {
  const refund = await Refund.findById(refundId);
  if (!refund) {
    const err = new Error('Yêu cầu hoàn tiền không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  refund.status = 'FAILED';
  if (note) refund.note = note;
  await refund.save();

  const order = await Order.findById(refund.order_id).select('order_code').lean();

  await OrderLog.create({
    order_id: refund.order_id,
    performed_by: staffId,
    action: 'REFUND_FAILED',
    description: `Hoàn tiền thất bại: ${note || 'Không xác định'}`,
    metadata: { refund_id: refund._id, note },
  });

  await notifyRefundFailed({ refund, order, staffId, note });

  return refund;
};

const getRefundsByOrder = async (orderId) => {
  return Refund.find({ order_id: orderId })
    .populate('approved_by', 'full_name email')
    .sort({ created_at: -1 })
    .lean();
};

/**
 * Lấy lịch sử hoàn tiền của 1 đơn hàng có kiểm tra quyền sở hữu trong service (gỡ MED-01 khỏi controller)
 */
const getOrderRefundsForUser = async (orderId, userId, isStaffOrAdmin = false) => {
  const order = await Order.findById(orderId).select('user_id').lean();
  if (!order) {
    const err = new Error('Đơn hàng không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  const isOwner = Boolean(
    userId && order.user_id && order.user_id.toString() === userId.toString()
  );
  if (!isOwner && !isStaffOrAdmin) {
    const err = new Error('Bạn không có quyền xem thông tin hoàn tiền của đơn này.');
    err.statusCode = 403;
    throw err;
  }

  return getRefundsByOrder(orderId);
};

const getAllRefundsAdmin = async (queryParams = {}) => {
  const page = Math.max(1, parseInt(queryParams.page, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(queryParams.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const filter = {};
  if (queryParams.status) filter.status = queryParams.status;

  const [refunds, total] = await Promise.all([
    Refund.find(filter)
      .populate('order_id', 'order_code order_status total_amount paid_amount customer_info')
      .populate('cancellation_request_id', 'status reason cancel_fee_percent')
      .populate('user_id', 'full_name email phone')
      .populate('approved_by', 'full_name email')
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Refund.countDocuments(filter),
  ]);

  return {
    refunds,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

module.exports = {
  createRefund,
  processRefund,
  completeRefund,
  failRefund,
  notifyRefundFailed,
  getRefundsByOrder,
  getOrderRefundsForUser,
  getAllRefundsAdmin,
};
