const Payment = require('../models/payment.model');
const Order = require('../../bookings/models/order.model');
const { queryZaloPayTransaction } = require('../../../infrastructure/zalopay/zalopay.client');
const { updateOrderOnPaymentSuccess } = require('./payment.service');
const { buildMongoRegexFilter } = require('../../../common/utils/regex.util');

/**
 * Danh sách giao dịch thanh toán cho Admin (HIGH-03, II.5 #1, Q4d)
 */
async function listPayments({
  page = 1,
  limit = 15,
  status,
  payment_type,
  search = '',
} = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (status) filter.status = status;
  if (payment_type) filter.payment_type = payment_type;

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

    const orClauses = [{ app_trans_id: safeSearch }, { zp_trans_id: safeSearch }];
    if (orderIds.length > 0) {
      orClauses.push({ order_id: { $in: orderIds } });
    }
    filter.$or = orClauses;
  }

  const [items, total, summaryAgg] = await Promise.all([
    Payment.find(filter)
      .populate('order_id', 'order_code order_status payment_status total_amount paid_amount remaining_amount customer_info')
      .populate('customer_id', 'full_name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Payment.countDocuments(filter),
    Payment.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          amount: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const summary = {
    total_amount_success: 0,
    count_success: 0,
    count_pending: 0,
    count_failed_or_expired: 0,
    count_refunded: 0,
  };

  for (const row of summaryAgg) {
    if (row._id === 'success') {
      summary.count_success = row.count;
      summary.total_amount_success = row.amount;
    } else if (row._id === 'pending') {
      summary.count_pending = row.count;
    } else if (row._id === 'refunded') {
      summary.count_refunded = row.count;
    } else {
      summary.count_failed_or_expired += row.count;
    }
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
 * Chi tiết 1 giao dịch thanh toán cho Admin (II.5 #1)
 */
async function getPaymentDetail(paymentId) {
  const payment = await Payment.findById(paymentId)
    .populate('order_id', 'order_code order_status payment_status payment_type total_amount deposit_amount paid_amount remaining_amount payment_deadline customer_info items')
    .populate('customer_id', 'full_name email phone')
    .lean();

  if (!payment) {
    const err = new Error('Giao dịch thanh toán không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  return payment;
}

/**
 * Đồng bộ trạng thái giao dịch trực tiếp từ ZaloPay Query API (II.5 #2, Q4d)
 */
async function syncPaymentStatus(paymentId) {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    const err = new Error('Giao dịch thanh toán không tồn tại.');
    err.statusCode = 404;
    throw err;
  }

  const previousStatus = payment.status;
  const queryRes = await queryZaloPayTransaction(payment.app_trans_id);

  if (queryRes?.return_code === 1) {
    if (['pending', 'expired'].includes(payment.status)) {
      await updateOrderOnPaymentSuccess(payment, queryRes.zp_trans_id, queryRes);
    }
  } else if (queryRes?.return_code === 2 && payment.status === 'pending') {
    payment.status = 'failed';
    payment.raw_response = queryRes;
    await payment.save();
  } else if (payment.status === 'pending' && new Date() > payment.expires_at) {
    payment.status = 'expired';
    payment.raw_response = queryRes;
    await payment.save();
  }

  const updatedDetail = await getPaymentDetail(payment._id);
  return {
    payment: updatedDetail,
    previous_status: previousStatus,
    current_status: updatedDetail.status,
    status_changed: previousStatus !== updatedDetail.status,
    zalopay_query: {
      return_code: queryRes?.return_code ?? null,
      return_message: queryRes?.return_message || '',
      sub_return_code: queryRes?.sub_return_code ?? null,
      sub_return_message: queryRes?.sub_return_message || '',
      zp_trans_id: queryRes?.zp_trans_id || null,
    },
  };
}

module.exports = {
  listPayments,
  getPaymentDetail,
  syncPaymentStatus,
};
