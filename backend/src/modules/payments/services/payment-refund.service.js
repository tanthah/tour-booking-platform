const Payment = require('../models/payment.model');
const Order = require('../../bookings/models/order.model');
const OrderLog = require('../../bookings/models/orderLog.model');
const Refund = require('../../cancellations/models/refund.model');
const {
  refundZaloPayTransaction,
  getYYMMDD,
  getConfig,
} = require('../../../infrastructure/zalopay/zalopay.client');
const { releaseSlotsForOrder } = require('../../bookings/services/booking.helper');
const couponService = require('../../promotions/services/coupon.service');
const refundService = require('../../cancellations/services/refund.service');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');

/**
 * Xử lý hoàn tiền qua ZaloPay Gateway API (HEAD_ONLY opt-in refund.process hoặc Admin)
 * Bổ sung phát thông báo Web + Email EVENTS.REFUND_SUCCESS khi hoàn tiền thành công (MED-04)
 */
async function processZaloPayRefund({ cancellationId, adminId, notes }) {
  let refund = await Refund.findById(cancellationId);
  if (!refund) {
    refund = await Refund.findOne({ order_id: cancellationId });
  }

  if (!refund) {
    const err = new Error('Không tìm thấy yêu cầu hoàn tiền tương ứng.');
    err.statusCode = 404;
    throw err;
  }

  if (refund.status === 'COMPLETED') {
    const err = new Error('Yêu cầu hoàn tiền này đã được hoàn thành trước đó.');
    err.statusCode = 400;
    throw err;
  }

  const successfulPayment = await Payment.findOne({
    order_id: refund.order_id,
    status: 'success',
    zp_trans_id: { $exists: true, $ne: null },
  }).sort({ paid_at: -1 });

  if (!successfulPayment) {
    const err = new Error('Không tìm thấy giao dịch ZaloPay thành công của đơn hàng này để hoàn tiền.');
    err.statusCode = 400;
    throw err;
  }

  const config = getConfig();
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  const m_refund_id = `${getYYMMDD()}_${config.app_id}_${randomNum}`;

  let refundRes;
  try {
    refundRes = await refundZaloPayTransaction({
      m_refund_id,
      zp_trans_id: successfulPayment.zp_trans_id,
      amount: refund.refund_amount,
      description: notes || `Hoàn tiền tour - Đơn hàng #${refund.order_id}`,
    });
  } catch (gatewayErr) {
    const failReason = gatewayErr.message || 'Lỗi kết nối ZaloPay Gateway';
    refund.status = 'FAILED';
    refund.note = failReason;
    await refund.save().catch(() => {});

    const orderDoc = await Order.findById(refund.order_id).select('order_code').lean().catch(() => null);
    await OrderLog.create({
      order_id: refund.order_id,
      performed_by: adminId,
      action: 'REFUND_FAILED',
      description: `Hoàn tiền ZaloPay thất bại: ${failReason}`,
      metadata: { refund_id: refund._id, m_refund_id, error: failReason },
    }).catch(() => {});

    await refundService.notifyRefundFailed({
      refund,
      order: orderDoc,
      staffId: adminId,
      note: failReason,
    });

    const err = new Error(`Hoàn tiền thất bại từ ZaloPay: ${failReason}`);
    err.statusCode = 400;
    throw err;
  }

  if (refundRes.return_code === 1 || refundRes.return_code === 3) {
    const isCompleted = refundRes.return_code === 1;
    refund.status = isCompleted ? 'COMPLETED' : 'PROCESSING';
    refund.transaction_id = refundRes.zp_refund_id ? String(refundRes.zp_refund_id) : m_refund_id;
    refund.approved_by = adminId;
    refund.approved_at = new Date();
    if (isCompleted) refund.completed_at = new Date();
    if (notes) refund.note = notes;
    await refund.save();

    const updatedOrder = await Order.findByIdAndUpdate(
      refund.order_id,
      { $set: { payment_status: 'REFUNDED' } },
      { new: true }
    ).lean();

    if (isCompleted) {
      await Payment.findByIdAndUpdate(successfulPayment._id, {
        $set: { status: 'refunded' },
      }).catch(() => {});
    }

    await OrderLog.create({
      order_id: refund.order_id,
      performed_by: adminId,
      action: isCompleted ? 'REFUND_COMPLETED' : 'REFUND_PROCESSING',
      description: `Hoàn tiền ZaloPay ${isCompleted ? 'thành công' : 'đang xử lý'}: ${refund.refund_amount.toLocaleString('vi-VN')} đ.`,
      metadata: { m_refund_id, zp_refund_id: refundRes.zp_refund_id, amount: refund.refund_amount },
    });

    // MED-04: Phát thông báo Web + Email hoàn tiền thành công cho khách hàng
    if (isCompleted && updatedOrder?.user_id) {
      notificationService.sendCustomerNotification(EVENTS.REFUND_SUCCESS, updatedOrder.user_id, {
        orderId: updatedOrder._id.toString(),
        orderCode: updatedOrder.order_code,
        refundAmount: refund.refund_amount,
        paymentMethod: 'ZaloPay',
        transactionId: refund.transaction_id,
        recipientName: updatedOrder.customer_info?.full_name,
        recipientEmail: updatedOrder.customer_info?.email,
      });
    }

    return {
      refund,
      zp_refund_id: refundRes.zp_refund_id,
      return_code: refundRes.return_code,
      return_message: refundRes.return_message,
    };
  }

  const failReason = refundRes.return_message || `Mã lỗi ZaloPay (${refundRes.return_code ?? 'unknown'})`;
  refund.status = 'FAILED';
  refund.note = failReason;
  await refund.save().catch(() => {});

  const failedOrderDoc = await Order.findById(refund.order_id).select('order_code').lean().catch(() => null);
  await OrderLog.create({
    order_id: refund.order_id,
    performed_by: adminId,
    action: 'REFUND_FAILED',
    description: `Hoàn tiền ZaloPay thất bại: ${failReason}`,
    metadata: { refund_id: refund._id, m_refund_id, return_code: refundRes.return_code, return_message: refundRes.return_message },
  }).catch(() => {});

  await refundService.notifyRefundFailed({
    refund,
    order: failedOrderDoc,
    staffId: adminId,
    note: failReason,
  });

  const err = new Error(`Hoàn tiền thất bại từ ZaloPay: ${failReason}`);
  err.statusCode = 400;
  throw err;
}

/**
 * Quét và giải phóng các giao dịch pending đã hết hạn 15 phút (CRIT-06)
 */
async function expirePendingPayments() {
  const now = new Date();

  const expiredPayments = await Payment.find({
    status: 'pending',
    expires_at: { $lte: now },
  }).select('_id order_id app_trans_id expires_at');

  for (const p of expiredPayments) {
    try {
      const updatedPayment = await Payment.findOneAndUpdate(
        {
          _id: p._id,
          status: 'pending',
          expires_at: { $lte: now },
        },
        { $set: { status: 'expired' } },
        { new: true, runValidators: false }
      );

      if (!updatedPayment) continue;

      const expiredOrder = await Order.findOneAndUpdate(
        {
          _id: p.order_id,
          order_status: 'PENDING_PAYMENT',
          $or: [{ paid_amount: 0 }, { paid_amount: { $exists: false } }, { paid_amount: null }],
        },
        {
          $set: {
            order_status: 'CANCELLED',
            payment_status: 'FAILED',
            cancel_reason: 'Hết hạn thanh toán mã QR ZaloPay (quá 15 phút)',
          },
        },
        { new: true }
      );

      if (expiredOrder) {
        try {
          await releaseSlotsForOrder(expiredOrder);
        } catch {
          // Bỏ qua lỗi giải phóng slot nếu có sự cố
        }

        try {
          await couponService.releaseCouponReservation(expiredOrder._id);
        } catch {
          // Bỏ qua lỗi hoàn lượt coupon nếu đơn không dùng coupon
        }

        const transactionId = p.app_trans_id || `PAYMENT_ID:${p._id}`;

        await OrderLog.create({
          order_id: expiredOrder._id,
          action: 'PAYMENT_EXPIRED',
          description:
            `Giao dịch ZaloPay #${transactionId} đã hết hạn 15 phút. ` +
            'Hệ thống tự động hủy đơn chờ thanh toán và giải phóng chỗ giữ tạm.',
          metadata: {
            app_trans_id: p.app_trans_id || null,
            payment_id: p._id,
          },
        });

        // Luồng 2 (X10-A): Quá hạn QR 15 phút -> chỉ gửi thông báo chuông (skipEmail: true)
        if (expiredOrder.user_id) {
          notificationService
            .sendCustomerNotification(EVENTS.ORDER_AUTO_CANCELLED, expiredOrder.user_id, {
              orderId: expiredOrder._id.toString(),
              orderCode: expiredOrder.order_code,
              tourName: expiredOrder.items?.[0]?.tour_name || 'Tour du lịch',
              skipEmail: true,
            })
            .catch(() => {});
        }
      }
    } catch (error) {
      console.error(`[Payment Expire Error] Payment ID: ${p._id}`, error);
    }
  }
}

module.exports = {
  processZaloPayRefund,
  expirePendingPayments,
};
