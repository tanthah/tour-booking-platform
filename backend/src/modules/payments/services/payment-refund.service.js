const Payment = require('../models/payment.model');
const Order = require('../../bookings/models/order.model');
const OrderLog = require('../../bookings/models/orderLog.model');
const Refund = require('../../cancellations/models/refund.model');
const {
  refundZaloPayTransaction,
  queryZaloPayRefundStatus,
  getYYMMDD,
  getConfig,
} = require('../../../infrastructure/zalopay/zalopay.client');
const { releaseSlotsForOrder } = require('../../bookings/services/booking.helper');
const couponService = require('../../promotions/services/coupon.service');
const refundService = require('../../cancellations/services/refund.service');
const notificationService = require('../../notifications/services/notification.service');
const EVENTS = require('../../notifications/events/notification.events');

/**
 * Sinh mã giao dịch hoàn tiền phía Merchant theo chuẩn ZaloPay: yymmdd_appid_unique (tối đa 45 ký tự)
 */
function buildMerchantRefundId(appId) {
  const timeSuffix = Date.now().toString().slice(-6);
  const randSuffix = Math.floor(100 + Math.random() * 900);
  return `${getYYMMDD()}_${appId}_${timeSuffix}${randSuffix}`;
}

/**
 * Định dạng thông báo lỗi chi tiết từ phản hồi ZaloPay (kèm sub_return_message nếu có)
 */
function formatZaloPayErrorMessage(refundRes = {}) {
  const baseMsg = (refundRes.return_message || '').trim();
  const subMsg = (refundRes.sub_return_message || '').trim();
  const code = refundRes.return_code ?? 'unknown';
  const subCode = refundRes.sub_return_code;

  if (subMsg && subMsg !== baseMsg) {
    const codeTag = subCode !== null && subCode !== undefined ? ` [${subCode}]` : '';
    return baseMsg ? `${baseMsg}: ${subMsg}${codeTag}` : `${subMsg}${codeTag}`;
  }
  if (baseMsg) {
    return `${baseMsg} (mã lỗi ${code})`;
  }
  return `Mã lỗi ZaloPay (${code})`;
}

/**
 * Phân bổ số tiền cần hoàn qua danh sách giao dịch ZaloPay thành công của đơn hàng.
 * - Ưu tiên hoàn trên 1 giao dịch duy nhất nếu có giao dịch đủ số tiền.
 * - Nếu đơn thanh toán nhiều đợt (đặt cọc 30% + phần còn lại 70%) và số tiền hoàn vượt 1 giao dịch lẻ,
 *   tự động chia phần hoàn hợp lệ theo từng zp_trans_id (không vượt số tiền gốc của từng giao dịch).
 */
function allocateRefundAcrossPayments(payments = [], targetAmount = 0) {
  const normalizedTarget = Math.round(Number(targetAmount) || 0);
  if (normalizedTarget <= 0) {
    const err = new Error('Số tiền hoàn không hợp lệ.');
    err.statusCode = 400;
    throw err;
  }

  const validPayments = (payments || []).filter(
    (p) =>
      p &&
      typeof p.zp_trans_id === 'string' &&
      p.zp_trans_id.trim().length > 0 &&
      Math.round(Number(p.amount) || 0) > 0
  );

  if (validPayments.length === 0) {
    const err = new Error(
      'Không tìm thấy giao dịch ZaloPay thành công có mã zp_trans_id hợp lệ của đơn hàng này để hoàn tiền.'
    );
    err.statusCode = 400;
    throw err;
  }

  const totalPaidZaloPay = validPayments.reduce(
    (sum, p) => sum + Math.round(Number(p.amount) || 0),
    0
  );

  if (normalizedTarget > totalPaidZaloPay) {
    const err = new Error(
      `Số tiền cần hoàn (${normalizedTarget.toLocaleString('vi-VN')} đ) vượt quá tổng số tiền đã thanh toán qua ZaloPay (${totalPaidZaloPay.toLocaleString('vi-VN')} đ).`
    );
    err.statusCode = 400;
    throw err;
  }

  // Ưu tiên 1 giao dịch đủ số tiền (tránh tách nhiều request khi không cần thiết)
  const singleMatch = validPayments.find(
    (p) => Math.round(Number(p.amount) || 0) >= normalizedTarget
  );
  if (singleMatch) {
    return [{ payment: singleMatch, amount: normalizedTarget }];
  }

  // Chia qua nhiều giao dịch ZaloPay (ví dụ: phần còn lại 70% + đặt cọc 30%)
  const allocations = [];
  let remaining = normalizedTarget;
  for (const payment of validPayments) {
    if (remaining <= 0) break;
    const cap = Math.round(Number(payment.amount) || 0);
    const take = Math.min(remaining, cap);
    if (take > 0) {
      allocations.push({ payment, amount: take });
      remaining -= take;
    }
  }

  return allocations;
}

/**
 * Hoàn tất trạng thái Refund, Order, Payment & gửi thông báo khách hàng khi ZaloPay xác nhận hoàn tiền thành công (return_code = 1)
 */
async function finalizeCompletedRefund({
  refund,
  adminId,
  notes,
  paymentIds = [],
  mRefundIds = [],
  zpRefundIds = [],
  returnMessage = '',
  gatewayChannel = '',
}) {
  const joinedMRefundId = mRefundIds.filter(Boolean).join(',');
  const joinedZpRefundId = zpRefundIds.filter(Boolean).join(',');

  refund.status = 'COMPLETED';
  refund.provider = 'zalopay';
  if (paymentIds[0]) refund.payment_id = paymentIds[0];
  if (joinedMRefundId) refund.m_refund_id = joinedMRefundId;
  if (joinedZpRefundId) refund.zp_refund_id = joinedZpRefundId;
  refund.transaction_id = joinedZpRefundId || joinedMRefundId || refund.transaction_id;
  refund.return_code = 1;
  refund.return_message = returnMessage || 'Hoàn tiền thành công';
  refund.approved_by = adminId;
  if (!refund.approved_at) refund.approved_at = new Date();
  refund.completed_at = new Date();
  if (notes) refund.note = notes;
  await refund.save();

  const updatedOrder = await Order.findByIdAndUpdate(
    refund.order_id,
    { $set: { payment_status: 'REFUNDED' } },
    { new: true }
  ).lean();

  if (paymentIds.length > 0) {
    await Payment.updateMany(
      { _id: { $in: paymentIds } },
      { $set: { status: 'refunded' } }
    ).catch(() => {});
  }

  await OrderLog.create({
    order_id: refund.order_id,
    performed_by: adminId,
    action: 'REFUND_COMPLETED',
    description: `Hoàn tiền ZaloPay thành công: ${refund.refund_amount.toLocaleString('vi-VN')} đ.`,
    metadata: {
      refund_id: refund._id,
      m_refund_id: joinedMRefundId || null,
      zp_refund_id: joinedZpRefundId || null,
      amount: refund.refund_amount,
      gateway_channel: gatewayChannel || null,
    },
  });

  if (updatedOrder?.user_id) {
    notificationService.sendCustomerNotification(EVENTS.REFUND_SUCCESS, updatedOrder.user_id, {
      orderId: updatedOrder._id.toString(),
      orderCode: updatedOrder.order_code,
      refundId: refund._id.toString(),
      refundAmount: refund.refund_amount,
      paymentMethod: 'ZaloPay',
      transactionId: refund.transaction_id || '',
      recipientName: updatedOrder.customer_info?.full_name,
      recipientEmail: updatedOrder.customer_info?.email,
    });
  }

  return {
    refund,
    m_refund_id: joinedMRefundId || null,
    zp_refund_id: joinedZpRefundId || null,
    return_code: 1,
    return_message: refund.return_message,
  };
}

/**
 * Ghi nhận hoàn tiền thất bại vào Refund + OrderLog + gửi cảnh báo Admin
 */
async function recordFailedRefund({
  refund,
  adminId,
  orderDoc,
  failReason,
  paymentId = null,
  mRefundId = null,
  returnCode = null,
  returnMessage = null,
  metadata = {},
}) {
  refund.status = 'FAILED';
  refund.provider = 'zalopay';
  if (paymentId) refund.payment_id = paymentId;
  if (mRefundId) refund.m_refund_id = mRefundId;
  if (returnCode !== null && returnCode !== undefined) refund.return_code = returnCode;
  refund.return_message = returnMessage || failReason;
  refund.note = failReason;
  await refund.save().catch(() => {});

  const resolvedOrder =
    orderDoc ||
    (await Order.findById(refund.order_id).select('order_code').lean().catch(() => null));

  await OrderLog.create({
    order_id: refund.order_id,
    performed_by: adminId,
    action: 'REFUND_FAILED',
    description: `Hoàn tiền ZaloPay thất bại: ${failReason}`,
    metadata: {
      refund_id: refund._id,
      m_refund_id: mRefundId,
      return_code: returnCode,
      return_message: returnMessage,
      error: failReason,
      ...metadata,
    },
  }).catch(() => {});

  await refundService.notifyRefundFailed({
    refund,
    order: resolvedOrder,
    staffId: adminId,
    note: failReason,
  });
}

/**
 * Đồng bộ trạng thái cho giao dịch hoàn tiền đang PROCESSING (đã gửi sang ZaloPay trước đó, tránh hoàn trùng)
 */
async function syncProcessingZaloPayRefund({ refund, adminId, notes, orderDoc }) {
  const mRefundIds = String(refund.m_refund_id || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  const results = [];
  for (const mRefundId of mRefundIds) {
    try {
      const queryRes = await queryZaloPayRefundStatus(mRefundId);
      results.push({ m_refund_id: mRefundId, ...queryRes });
    } catch (gatewayErr) {
      const failReason = gatewayErr.message || 'Lỗi truy vấn trạng thái hoàn tiền ZaloPay';
      const err = new Error(`Không thể kiểm tra trạng thái hoàn tiền ZaloPay: ${failReason}`);
      err.statusCode = 502;
      throw err;
    }
  }

  const failedItem = results.find((r) => r.return_code !== 1 && r.return_code !== 3);
  if (failedItem) {
    const failReason = formatZaloPayErrorMessage(failedItem);
    await recordFailedRefund({
      refund,
      adminId,
      orderDoc,
      failReason,
      paymentId: refund.payment_id,
      mRefundId: refund.m_refund_id,
      returnCode: failedItem.return_code,
      returnMessage: failedItem.return_message,
      metadata: { sync_results: results },
    });

    const err = new Error(`Hoàn tiền thất bại từ ZaloPay: ${failReason}`);
    err.statusCode = 400;
    throw err;
  }

  const allCompleted = results.length > 0 && results.every((r) => r.return_code === 1);
  if (allCompleted) {
    const zpIds = results
      .map((r) => r.zp_refund_id || r.refund_id)
      .filter(Boolean);
    let paymentIds = refund.payment_id ? [refund.payment_id] : [];
    if (mRefundIds.length > 1) {
      const orderPayments = await Payment.find({
        order_id: refund.order_id,
        status: 'success',
        zp_trans_id: { $nin: [null, ''] },
      })
        .select('_id')
        .lean();
      paymentIds = orderPayments.map((p) => p._id);
    }
    return finalizeCompletedRefund({
      refund,
      adminId,
      notes,
      paymentIds,
      mRefundIds,
      zpRefundIds: zpIds.length > 0 ? zpIds : refund.zp_refund_id ? [refund.zp_refund_id] : [],
      returnMessage: results[results.length - 1]?.return_message || 'Hoàn tiền thành công',
      gatewayChannel: results[results.length - 1]?.gateway_channel || 'openapi_v2_query',
    });
  }

  // Vẫn đang PROCESSING trên ZaloPay (return_code = 3)
  const processingMsg =
    results[results.length - 1]?.return_message || 'ZaloPay đang xử lý yêu cầu hoàn tiền';
  refund.return_code = 3;
  refund.return_message = processingMsg;
  if (notes) refund.note = notes;
  await refund.save();

  return {
    refund,
    m_refund_id: refund.m_refund_id,
    zp_refund_id: refund.zp_refund_id,
    return_code: 3,
    return_message: processingMsg,
  };
}

/**
 * Xử lý hoàn tiền qua ZaloPay Gateway API (HEAD_ONLY opt-in refund.process hoặc Admin)
 * - Nếu bản ghi đang PROCESSING và đã có m_refund_id: truy vấn /v2/query_refund để đồng bộ kết quả (chống hoàn tiền trùng).
 * - Hỗ trợ hoàn tiền đơn thanh toán 1 đợt hoặc 2 đợt (đặt cọc 30% + phần còn lại 70%).
 * - Bổ sung phát thông báo Web + Email EVENTS.REFUND_SUCCESS khi hoàn tiền thành công (MED-04).
 */
async function processZaloPayRefund({ cancellationId, adminId, notes }) {
  let refund = await Refund.findById(cancellationId);
  if (!refund) {
    refund = await Refund.findOne({ cancellation_request_id: cancellationId });
  }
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

  const orderDoc = await Order.findById(refund.order_id)
    .select('order_code user_id customer_info')
    .lean();

  // Nếu đã gửi yêu cầu hoàn tiền sang ZaloPay trước đó (PROCESSING + có m_refund_id) -> chỉ đồng bộ trạng thái
  if (refund.status === 'PROCESSING' && refund.m_refund_id) {
    return syncProcessingZaloPayRefund({ refund, adminId, notes, orderDoc });
  }

  const successfulPayments = await Payment.find({
    order_id: refund.order_id,
    status: 'success',
    zp_trans_id: { $nin: [null, ''] },
  }).sort({ paid_at: -1, createdAt: -1 });

  const allocations = allocateRefundAcrossPayments(successfulPayments, refund.refund_amount);

  const config = getConfig();
  const baseDescription =
    (notes || '').trim() ||
    `Hoàn tiền tour - Đơn hàng #${orderDoc?.order_code || refund.order_id}`;

  const attempts = [];
  for (let i = 0; i < allocations.length; i += 1) {
    const { payment, amount } = allocations[i];
    const m_refund_id = buildMerchantRefundId(config.app_id);
    const description =
      allocations.length > 1
        ? `${baseDescription} (Đợt ${i + 1}/${allocations.length})`
        : baseDescription;

    let refundRes;
    try {
      refundRes = await refundZaloPayTransaction({
        m_refund_id,
        zp_trans_id: payment.zp_trans_id,
        amount,
        description,
      });
    } catch (gatewayErr) {
      const failReason = gatewayErr.message || 'Lỗi kết nối ZaloPay Gateway';
      attempts.push({
        payment_id: payment._id,
        zp_trans_id: payment.zp_trans_id,
        m_refund_id,
        amount,
        error: failReason,
      });

      await recordFailedRefund({
        refund,
        adminId,
        orderDoc,
        failReason,
        paymentId: payment._id,
        mRefundId: m_refund_id,
        returnCode: null,
        returnMessage: failReason,
        metadata: { attempts },
      });

      const err = new Error(`Hoàn tiền thất bại từ ZaloPay: ${failReason}`);
      err.statusCode = 400;
      throw err;
    }

    const zpRefundId = refundRes.zp_refund_id || refundRes.refund_id || null;
    attempts.push({
      payment_id: payment._id,
      zp_trans_id: payment.zp_trans_id,
      m_refund_id,
      zp_refund_id: zpRefundId,
      amount,
      return_code: refundRes.return_code,
      return_message: refundRes.return_message,
      sub_return_code: refundRes.sub_return_code ?? null,
      sub_return_message: refundRes.sub_return_message || '',
      gateway_channel: refundRes.gateway_channel || null,
    });

    if (refundRes.return_code !== 1 && refundRes.return_code !== 3) {
      const failReason = formatZaloPayErrorMessage(refundRes);
      await recordFailedRefund({
        refund,
        adminId,
        orderDoc,
        failReason,
        paymentId: payment._id,
        mRefundId: m_refund_id,
        returnCode: refundRes.return_code,
        returnMessage: refundRes.return_message || failReason,
        metadata: {
          sub_return_code: refundRes.sub_return_code ?? null,
          sub_return_message: refundRes.sub_return_message || '',
          attempts,
        },
      });

      const err = new Error(`Hoàn tiền thất bại từ ZaloPay: ${failReason}`);
      err.statusCode = 400;
      throw err;
    }

    // Nếu từng đợt đã thành công ngay (return_code === 1) thì đánh dấu payment tương ứng
    if (refundRes.return_code === 1 && allocations.length > 1) {
      await Payment.findByIdAndUpdate(payment._id, {
        $set: { status: 'refunded' },
      }).catch(() => {});
    }
  }

  const allCompleted = attempts.every((a) => a.return_code === 1);
  const paymentIds = attempts.map((a) => a.payment_id);
  const mRefundIds = attempts.map((a) => a.m_refund_id);
  const zpRefundIds = attempts.map((a) => a.zp_refund_id).filter(Boolean);
  const lastAttempt = attempts[attempts.length - 1];

  if (allCompleted) {
    return finalizeCompletedRefund({
      refund,
      adminId,
      notes,
      paymentIds,
      mRefundIds,
      zpRefundIds,
      returnMessage: lastAttempt?.return_message || 'Hoàn tiền thành công',
      gatewayChannel: lastAttempt?.gateway_channel || null,
    });
  }

  // Trường hợp ZaloPay tiếp nhận và đang xử lý bất đồng bộ (return_code === 3):
  // KHÔNG đánh dấu Order.payment_status = 'REFUNDED' cho tới khi hoàn tất.
  const joinedMRefundId = mRefundIds.join(',');
  const joinedZpRefundId = zpRefundIds.join(',');

  refund.status = 'PROCESSING';
  refund.provider = 'zalopay';
  refund.payment_id = paymentIds[0] || null;
  refund.m_refund_id = joinedMRefundId;
  refund.zp_refund_id = joinedZpRefundId || null;
  refund.transaction_id = joinedZpRefundId || joinedMRefundId;
  refund.return_code = 3;
  refund.return_message =
    lastAttempt?.return_message || 'ZaloPay đã tiếp nhận và đang xử lý hoàn tiền';
  refund.approved_by = adminId;
  refund.approved_at = new Date();
  if (notes) refund.note = notes;
  await refund.save();

  await OrderLog.create({
    order_id: refund.order_id,
    performed_by: adminId,
    action: 'REFUND_PROCESSING',
    description: `ZaloPay đã tiếp nhận yêu cầu hoàn tiền (đang xử lý): ${refund.refund_amount.toLocaleString('vi-VN')} đ.`,
    metadata: {
      refund_id: refund._id,
      m_refund_id: joinedMRefundId,
      zp_refund_id: joinedZpRefundId || null,
      amount: refund.refund_amount,
      attempts,
    },
  });

  return {
    refund,
    m_refund_id: joinedMRefundId,
    zp_refund_id: joinedZpRefundId || null,
    return_code: 3,
    return_message: refund.return_message,
  };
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

      // Bảo vệ kép: nếu đơn vẫn còn một giao dịch QR pending khác còn hiệu lực thì chưa hủy đơn
      const hasOtherActiveQr = await Payment.exists({
        order_id: p.order_id,
        status: 'pending',
        expires_at: { $gt: now },
      });
      if (hasOtherActiveQr) continue;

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
  allocateRefundAcrossPayments,
  formatZaloPayErrorMessage,
  buildMerchantRefundId,
};
