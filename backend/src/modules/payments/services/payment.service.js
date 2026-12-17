const Payment = require('../models/payment.model');
const Order = require('../../bookings/models/order.model');
const OrderLog = require('../../bookings/models/orderLog.model');
const Refund = require('../../cancellations/models/refund.model');
const bookingService = require('../../bookings/services/booking.service');
const {
  createZaloPayTransaction,
  queryZaloPayTransaction,
  getConfig,
} = require('../../../infrastructure/zalopay/zalopay.client');
const { verifyCallbackMac } = require('../../../infrastructure/zalopay/zalopay-signature.util');
const { confirmSlotsForOrder } = require('../../bookings/services/booking.helper');
const couponService = require('../../promotions/services/coupon.service');
const { processZaloPayRefund, expirePendingPayments } = require('./payment-refund.service');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const { PAYMENT } = require('../../../config/business.config');

/**
 * Tính số tiền cần thanh toán theo loại (cọc 30%, phần còn lại, hoặc toàn bộ)
 */
function resolvePaymentAmount(order, paymentType) {
  if (['CANCELLED', 'COMPLETED'].includes(order.order_status)) {
    const err = new Error('Đơn hàng đã hoàn thành hoặc đã bị hủy, không thể thanh toán.');
    err.statusCode = 400;
    throw err;
  }

  if (paymentType === 'deposit') {
    if (order.paid_amount > 0 || ['DEPOSIT_PAID', 'PAID'].includes(order.payment_status)) {
      const err = new Error('Đơn hàng đã thanh toán tiền cọc trước đó.');
      err.statusCode = 400;
      throw err;
    }
    return order.deposit_amount || Math.ceil(order.total_amount * PAYMENT.DEPOSIT_RATE);
  }

  if (paymentType === 'remaining') {
    if (order.payment_status === 'PAID' || order.remaining_amount <= 0) {
      const err = new Error('Đơn hàng đã thanh toán đủ 100%, không còn số dư.');
      err.statusCode = 400;
      throw err;
    }
    return order.remaining_amount || (order.total_amount - order.paid_amount);
  }

  if (order.payment_status === 'PAID') {
    const err = new Error('Đơn hàng đã thanh toán hoàn tất.');
    err.statusCode = 400;
    throw err;
  }
  return order.total_amount - (order.paid_amount || 0);
}

/**
 * Tạo giao dịch ZaloPay (QR có hiệu lực 15 phút)
 */
async function createPayment(userId, { orderId, paymentType = 'deposit' }) {
  // Kiểm tra sở hữu đơn hàng qua tầng bookings service (chống IDOR)
  const orderSnapshot = await bookingService.getOrderDetail(userId, orderId, []);
  if (orderSnapshot.user_id.toString() !== userId.toString()) {
    const err = new Error('Bạn không có quyền thanh toán cho đơn hàng này.');
    err.statusCode = 403;
    throw err;
  }

  const amount = resolvePaymentAmount(orderSnapshot, paymentType);
  if (amount <= 0) {
    const err = new Error('Số tiền thanh toán không hợp lệ.');
    err.statusCode = 400;
    throw err;
  }

  // Tái sử dụng giao dịch pending còn hạn (dưới 15 phút)
  const existingPayment = await Payment.findOne({
    order_id: orderSnapshot._id,
    payment_type: paymentType,
    status: 'pending',
    expires_at: { $gt: new Date() },
  });

  if (existingPayment?.order_url) {
    return {
      payment: existingPayment,
      order_url: existingPayment.order_url,
      zp_trans_token: existingPayment.zp_trans_token,
      expires_at: existingPayment.expires_at,
    };
  }

  // Chặn tạo QR mới nếu đơn chưa thanh toán đã quá hạn giữ chỗ (tránh race trước tick scheduler)
  const now = new Date();
  const isUnpaidPendingOrder =
    orderSnapshot.order_status === 'PENDING_PAYMENT' && Number(orderSnapshot.paid_amount || 0) === 0;
  if (
    isUnpaidPendingOrder &&
    orderSnapshot.payment_expires_at &&
    now > new Date(orderSnapshot.payment_expires_at)
  ) {
    const err = new Error(
      'Đơn hàng đã hết thời hạn giữ chỗ thanh toán. Vui lòng tạo đơn đặt tour mới.'
    );
    err.statusCode = 400;
    throw err;
  }

  const zpResult = await createZaloPayTransaction({
    orderId: orderSnapshot._id,
    orderCode: orderSnapshot.order_code,
    customerId: userId,
    amount,
    paymentType,
  });

  if (zpResult.return_code !== 1) {
    const err = new Error(zpResult.return_message || 'Không thể tạo giao dịch qua ZaloPay.');
    err.statusCode = 400;
    throw err;
  }

  const expires_at = new Date(Date.now() + PAYMENT.QR_EXPIRY_MS);

  const payment = await Payment.create({
    order_id: orderSnapshot._id,
    customer_id: userId,
    provider: 'zalopay',
    payment_type: paymentType,
    amount,
    status: 'pending',
    app_trans_id: zpResult.app_trans_id,
    order_url: zpResult.order_url,
    zp_trans_token: zpResult.zp_trans_token,
    expires_at,
    raw_response: zpResult,
  });

  const orderUpdate = { payment_method: 'ZALOPAY' };
  if (isUnpaidPendingOrder) {
    const currentHold = orderSnapshot.payment_expires_at
      ? new Date(orderSnapshot.payment_expires_at)
      : null;
    // Giữ nguyên hoặc gia hạn tối thiểu đến hết hạn QR 15 phút để scheduler không hủy khi QR còn sống
    orderUpdate.payment_expires_at =
      currentHold && currentHold > expires_at ? currentHold : expires_at;
  }

  await Order.findByIdAndUpdate(orderSnapshot._id, {
    $set: orderUpdate,
  });

  await OrderLog.create({
    order_id: orderSnapshot._id,
    performed_by: userId,
    action: 'PAYMENT_QR_CREATED',
    description: `Tạo giao dịch ZaloPay (${paymentType === 'deposit' ? 'Đặt cọc 30%' : paymentType === 'remaining' ? 'Thanh toán số dư' : 'Thanh toán 100%'}) số tiền ${amount.toLocaleString('vi-VN')} đ. Mã GD: ${zpResult.app_trans_id}`,
    metadata: { app_trans_id: zpResult.app_trans_id, amount, paymentType },
  });

  return {
    payment,
    order_url: zpResult.order_url,
    zp_trans_token: zpResult.zp_trans_token,
    expires_at,
  };
}

/**
 * Cập nhật Order nguyên tử sau khi ZaloPay báo thanh toán thành công (CRIT-05).
 * Chấp nhận cả giao dịch ở trạng thái `pending` và `expired` (trường hợp callback đến trễ sau khi đơn đã hủy):
 * - Nếu đơn đã CANCELLED: KHÔNG tự khôi phục chỗ (tránh vượt sức chứa), ghi nhận giao dịch đã thu tiền,
 *   tự động tạo yêu cầu hoàn tiền 100% (PENDING) và cảnh báo Admin/Kế toán xử lý.
 */
async function updateOrderOnPaymentSuccess(payment, zp_trans_id, dataJson) {
  const paidAt = new Date();
  const zpTransIdStr = zp_trans_id ? String(zp_trans_id) : '';

  const lockedPayment = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $in: ['pending', 'expired'] } },
    {
      $set: {
        status: 'success',
        zp_trans_id: zpTransIdStr,
        paid_at: paidAt,
        raw_response: dataJson,
      },
    },
    { new: true }
  );

  if (!lockedPayment) {
    return null;
  }

  payment.status = lockedPayment.status;
  payment.zp_trans_id = lockedPayment.zp_trans_id;
  payment.paid_at = lockedPayment.paid_at;
  payment.raw_response = lockedPayment.raw_response;

  const order = await Order.findById(lockedPayment.order_id);
  if (!order) return lockedPayment;

  // Trường hợp callback/đối soát ZaloPay báo thành công NHƯNG đơn hàng đã bị hủy trước đó
  if (order.order_status === 'CANCELLED') {
    order.paid_amount = (order.paid_amount || 0) + lockedPayment.amount;
    await order.save();

    let refund = await Refund.findOne({ payment_id: lockedPayment._id });
    if (!refund) {
      refund = await Refund.create({
        order_id: order._id,
        user_id: order.user_id,
        payment_id: lockedPayment._id,
        provider: 'zalopay',
        refund_amount: lockedPayment.amount,
        refund_method: 'ZALOPAY',
        status: 'PENDING',
        note: `Thanh toán ZaloPay đến sau khi đơn đã hủy (mã GD: ${zpTransIdStr || lockedPayment.app_trans_id}). Cần hoàn tiền 100% cho khách.`,
      });
    }

    await OrderLog.create({
      order_id: order._id,
      performed_by: lockedPayment.customer_id,
      action: 'REFUND_CREATED',
      description:
        `Nhận xác nhận thanh toán ZaloPay (${lockedPayment.amount.toLocaleString('vi-VN')} đ, mã GD: ${zpTransIdStr || lockedPayment.app_trans_id}) sau khi đơn hàng đã bị hủy. ` +
        'Hệ thống không tự khôi phục chỗ để tránh vượt sức chứa và đã tự động tạo yêu cầu hoàn tiền 100% chờ xử lý.',
      metadata: {
        late_callback: true,
        app_trans_id: lockedPayment.app_trans_id,
        zp_trans_id: zpTransIdStr,
        payment_id: lockedPayment._id,
        refund_id: refund._id,
        amount: lockedPayment.amount,
      },
    });

    notificationService
      .notifyAdminsByPermission(
        [PERMISSIONS.REFUND_APPROVE, PERMISSIONS.REFUND_PROCESS, PERMISSIONS.BOOKING_MANAGE],
        {
          eventType: EVENTS.ADMIN_CANCEL_PENDING_APPROVAL,
          title: `Thanh toán đến trễ cho đơn đã hủy #${order.order_code}`,
          body: `ZaloPay báo thanh toán thành công ${lockedPayment.amount.toLocaleString('vi-VN')} đ cho đơn #${order.order_code} đã hủy. Hệ thống đã tạo yêu cầu hoàn tiền 100%, vui lòng kiểm tra và hoàn trả cho khách.`,
          link: `/admin/orders/${order._id}`,
          metadata: {
            lateCallback: true,
            orderId: order._id.toString(),
            orderCode: order.order_code,
            paymentId: lockedPayment._id.toString(),
            refundId: refund._id.toString(),
            amount: lockedPayment.amount,
          },
        }
      )
      .catch(() => {});

    return lockedPayment;
  }

  order.paid_amount = (order.paid_amount || 0) + lockedPayment.amount;
  order.remaining_amount = Math.max(0, order.total_amount - order.paid_amount);
  order.payment_expires_at = null;

  if (lockedPayment.payment_type === 'deposit') {
    order.order_status = 'DEPOSIT_CONFIRMED';
    order.payment_status = 'DEPOSIT_PAID';
  } else if (order.remaining_amount === 0) {
    order.order_status = 'CONFIRMED';
    order.payment_status = 'PAID';
  }

  try {
    await confirmSlotsForOrder(order);
  } catch {
    // Đã chốt chỗ trước đó
  }
  await order.save();

  // Xác nhận lượt sử dụng coupon (RESERVED -> USED) sau thanh toán ZaloPay thành công (MED-04)
  try {
    await couponService.confirmCouponUsed(order._id);
  } catch (couponErr) {
    console.error('[Payment] confirmCouponUsed error:', couponErr.message);
  }

  await OrderLog.create({
    order_id: order._id,
    performed_by: lockedPayment.customer_id,
    action: lockedPayment.payment_type === 'deposit' ? 'DEPOSIT_PAID' : lockedPayment.payment_type === 'remaining' ? 'REMAINING_PAID' : 'FULL_PAID',
    description: `ZaloPay xác nhận thanh toán thành công: ${lockedPayment.amount.toLocaleString('vi-VN')} đ. Mã GD: ${zpTransIdStr || lockedPayment.app_trans_id}`,
    metadata: { app_trans_id: lockedPayment.app_trans_id, zp_trans_id: zpTransIdStr, amount: lockedPayment.amount },
  });

  const firstTourName = order.items?.[0]?.tour_name || 'Tour du lịch';
  notificationService.sendCustomerNotification(EVENTS.PAYMENT_SUCCESS, order.user_id, {
    orderId: order._id.toString(),
    orderCode: order.order_code,
    tourName: firstTourName,
    paidAmount: lockedPayment.amount,
    paymentType: lockedPayment.payment_type,
    remainingAmount: order.remaining_amount,
    paymentDeadline: order.payment_deadline,
    transactionId: zpTransIdStr || lockedPayment.app_trans_id,
    paymentMethod: order.payment_method || 'ZaloPay',
    recipientName: order.customer_info?.full_name,
    recipientEmail: order.customer_info?.email,
  });

  return lockedPayment;
}

/**
 * Xử lý callback IPN ngầm từ ZaloPay Server (xác minh chữ ký HMAC-SHA256 bằng key2)
 */
async function handleZaloPayCallback({ data: dataStr, mac: reqMac } = {}) {
  const config = getConfig();
  if (!dataStr || !reqMac || !verifyCallbackMac(dataStr, reqMac, config.key2)) {
    return { return_code: -1, return_message: 'mac not equal' };
  }

  let dataJson;
  try {
    dataJson = JSON.parse(dataStr);
  } catch {
    return { return_code: 0, return_message: 'invalid json data' };
  }

  const { app_trans_id, zp_trans_id } = dataJson;
  const payment = await Payment.findOne({ app_trans_id });
  if (!payment) {
    return { return_code: 0, return_message: 'payment not found' };
  }

  // Idempotency
  if (['success', 'refunded'].includes(payment.status)) {
    return { return_code: 1, return_message: 'success' };
  }

  await updateOrderOnPaymentSuccess(payment, zp_trans_id, dataJson);
  return { return_code: 1, return_message: 'success' };
}

/**
 * Lấy trạng thái thanh toán và kiểm tra hết hạn (chống IDOR)
 */
async function getPaymentStatus(paymentId, userId, userRoles = []) {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    const err = new Error('Giao dịch thanh toán không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  const isOwner = payment.customer_id.toString() === userId.toString();
  const isStaffOrAdmin = userRoles.some((r) => ['ADMIN', 'STAFF'].includes(r));
  if (!isOwner && !isStaffOrAdmin) {
    const err = new Error('Bạn không có quyền truy cập thông tin giao dịch này.');
    err.statusCode = 403;
    throw err;
  }

  if (payment.status === 'pending') {
    try {
      const queryRes = await queryZaloPayTransaction(payment.app_trans_id);
      if (queryRes.return_code === 1) {
        const updated = await updateOrderOnPaymentSuccess(payment, queryRes.zp_trans_id, queryRes);
        if (!updated) {
          const refreshed = await Payment.findById(payment._id);
          if (refreshed) {
            payment.status = refreshed.status;
            payment.paid_at = refreshed.paid_at;
          }
        }
      }
    } catch {
      // Tiếp tục kiểm tra hết hạn nếu query lỗi
    }
  }

  if (payment.status === 'pending' && new Date() > payment.expires_at) {
    payment.status = 'expired';
    await payment.save();
  }

  const remainingSeconds = Math.max(0, Math.floor((payment.expires_at.getTime() - Date.now()) / 1000));

  return {
    paymentId: payment._id,
    orderId: payment.order_id,
    status: payment.status,
    amount: payment.amount,
    payment_type: payment.payment_type,
    order_url: payment.order_url,
    expires_at: payment.expires_at,
    remaining_seconds: remainingSeconds,
    paid_at: payment.paid_at,
  };
}

/**
 * Lấy danh sách lịch sử thanh toán của một đơn hàng (kiểm tra quyền qua bookingService)
 */
async function getPaymentsByOrder(orderId, userId, userRoles = []) {
  await bookingService.getOrderDetail(userId, orderId, userRoles);
  return Payment.find({ order_id: orderId }).sort({ createdAt: -1 }).lean();
}

module.exports = {
  resolvePaymentAmount,
  createPayment,
  updateOrderOnPaymentSuccess,
  handleZaloPayCallback,
  getPaymentStatus,
  getPaymentsByOrder,
  processZaloPayRefund,
  expirePendingPayments,
};
