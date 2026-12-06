const Order = require('../../bookings/models/order.model');
const Refund = require('../../cancellations/models/refund.model');
const Tour = require('../../tours/models/tour.model');
const User = require('../../auth/models/user.model');
const Role = require('../../rbac/models/role.model');
const { APP_TIMEZONE } = require('../../../config/app.config');
const {
  MS_PER_DAY,
  toStartOfDay,
  toEndOfDay,
  roundMoney,
} = require('../../../common/utils/date-money.util');

const DEFAULT_TIMEZONE = APP_TIMEZONE || 'Asia/Ho_Chi_Minh';
const PAID_PAYMENT_STATUSES = ['DEPOSIT_PAID', 'PAID'];

/**
 * Chuẩn hóa khoảng thời gian [startDate, endDate] và kỳ so sánh liền trước.
 */
function resolveDateRange({ from, to, preset = '30d', granularity } = {}) {
  const now = new Date();
  let startDate;
  let endDate;
  let resolvedPreset = preset || '30d';

  if (from || to) {
    resolvedPreset = 'custom';
    endDate = to ? toEndOfDay(to) : toEndOfDay(now);
    startDate = from
      ? toStartOfDay(from)
      : toStartOfDay(new Date(endDate.getTime() - 29 * MS_PER_DAY));
  } else if (resolvedPreset === '7d') {
    endDate = toEndOfDay(now);
    startDate = toStartOfDay(new Date(now.getTime() - 6 * MS_PER_DAY));
  } else if (resolvedPreset === '90d') {
    endDate = toEndOfDay(now);
    startDate = toStartOfDay(new Date(now.getTime() - 89 * MS_PER_DAY));
  } else if (resolvedPreset === 'month') {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    endDate = toEndOfDay(now);
  } else if (resolvedPreset === '12m') {
    startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1, 0, 0, 0, 0);
    endDate = toEndOfDay(now);
  } else {
    resolvedPreset = '30d';
    endDate = toEndOfDay(now);
    startDate = toStartOfDay(new Date(now.getTime() - 29 * MS_PER_DAY));
  }

  const durationMs = Math.max(MS_PER_DAY, endDate.getTime() - startDate.getTime() + 1);
  const previousEndDate = new Date(startDate.getTime() - 1);
  const previousStartDate = new Date(previousEndDate.getTime() - durationMs + 1);

  const daySpan = Math.ceil(durationMs / MS_PER_DAY);
  const resolvedGranularity =
    granularity === 'day' || granularity === 'month'
      ? granularity
      : resolvedPreset === '12m' || daySpan > 92
        ? 'month'
        : 'day';

  return {
    startDate,
    endDate,
    previousStartDate,
    previousEndDate,
    preset: resolvedPreset,
    granularity: resolvedGranularity,
  };
}

function calcGrowthPercent(currentValue, previousValue) {
  const cur = Number(currentValue) || 0;
  const prev = Number(previousValue) || 0;
  if (prev === 0) {
    return cur > 0 ? 100 : 0;
  }
  return Math.round(((cur - prev) / prev) * 1000) / 10;
}

function buildCustomerFilter(customerRoleId) {
  if (customerRoleId) {
    return {
      deleted_at: null,
      $or: [
        { role_id: customerRoleId },
        { role_id: null, roles: 'CUSTOMER' },
      ],
    };
  }
  return {
    deleted_at: null,
    roles: 'CUSTOMER',
  };
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function formatKeyInTimezone(date, granularity, timeZone = DEFAULT_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value || String(date.getFullYear());
  const month = parts.find((p) => p.type === 'month')?.value || pad2(date.getMonth() + 1);
  const day = parts.find((p) => p.type === 'day')?.value || pad2(date.getDate());

  return granularity === 'month' ? `${year}-${month}` : `${year}-${month}-${day}`;
}

function formatBucketLabel(key, granularity) {
  if (granularity === 'month') {
    const [year, month] = key.split('-');
    return `${month}/${year}`;
  }
  const [, month, day] = key.split('-');
  return `${day}/${month}`;
}

function buildTimeBuckets(startDate, endDate, granularity) {
  const buckets = [];
  const seen = new Set();

  if (granularity === 'month') {
    const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1, 12, 0, 0, 0);
    const limit = new Date(endDate.getFullYear(), endDate.getMonth(), 1, 12, 0, 0, 0);
    while (cursor <= limit) {
      const key = `${cursor.getFullYear()}-${pad2(cursor.getMonth() + 1)}`;
      if (!seen.has(key)) {
        seen.add(key);
        buckets.push({ key, label: formatBucketLabel(key, 'month') });
      }
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return buckets;
  }

  const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate(), 12, 0, 0, 0);
  const limit = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 12, 0, 0, 0);
  while (cursor <= limit) {
    const key = formatKeyInTimezone(cursor, 'day');
    if (!seen.has(key)) {
      seen.add(key);
      buckets.push({ key, label: formatBucketLabel(key, 'day') });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return buckets;
}

/**
 * Tổng hợp chỉ số Dashboard theo khoảng thời gian (chỉ đọc).
 * Khi `includeRevenue = false`, tuyệt đối không trả số liệu doanh thu (kiểm soát quyền `dashboard.revenue`).
 */
async function getDashboardSummary({ from, to, preset, includeRevenue = false } = {}) {
  const range = resolveDateRange({ from, to, preset });
  const { startDate, endDate, previousStartDate, previousEndDate } = range;

  const customerRole = await Role.findOne({ code: 'customer' }).select('_id').lean();
  const customerBaseFilter = buildCustomerFilter(customerRole?._id || null);

  const periodMatch = { created_at: { $gte: startDate, $lte: endDate } };
  const prevPeriodMatch = { created_at: { $gte: previousStartDate, $lte: previousEndDate } };

  const paidOrderBaseMatch = {
    order_status: { $ne: 'CANCELLED' },
    payment_status: { $in: PAID_PAYMENT_STATUSES },
    paid_amount: { $gt: 0 },
  };

  const [
    orderStatusAgg,
    totalOrdersAllTime,
    previousPeriodOrders,
    paidOrdersInPeriod,
    totalCustomers,
    activeCustomers,
    newCustomersInPeriod,
    prevNewCustomers,
    tourStatusAgg,
    hotToursCount,
    topToursAgg,
    revenueStats,
  ] = await Promise.all([
    Order.aggregate([
      { $match: periodMatch },
      { $group: { _id: '$order_status', count: { $sum: 1 } } },
    ]),
    Order.countDocuments({}),
    Order.countDocuments(prevPeriodMatch),
    Order.countDocuments({ ...periodMatch, ...paidOrderBaseMatch }),
    User.countDocuments(customerBaseFilter),
    User.countDocuments({ ...customerBaseFilter, status: 'ACTIVE' }),
    User.countDocuments({ ...customerBaseFilter, created_at: { $gte: startDate, $lte: endDate } }),
    User.countDocuments({ ...customerBaseFilter, created_at: { $gte: previousStartDate, $lte: previousEndDate } }),
    Tour.aggregate([
      { $match: { deleted_at: null } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Tour.countDocuments({ deleted_at: null, is_hot: true }),
    Order.aggregate([
      { $match: { ...periodMatch, order_status: { $ne: 'CANCELLED' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.tour_id',
          tour_name: { $first: '$items.tour_name' },
          tour_code: { $first: '$items.tour_code' },
          order_count: { $sum: 1 },
          passenger_count: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.subtotal' },
        },
      },
      { $sort: { order_count: -1, passenger_count: -1 } },
      { $limit: 5 },
    ]),
    includeRevenue
      ? Promise.all([
          Order.aggregate([
            { $match: { ...periodMatch, ...paidOrderBaseMatch } },
            { $group: { _id: null, total: { $sum: '$paid_amount' }, count: { $sum: 1 } } },
          ]),
          Order.aggregate([
            { $match: { ...prevPeriodMatch, ...paidOrderBaseMatch } },
            { $group: { _id: null, total: { $sum: '$paid_amount' } } },
          ]),
          Order.aggregate([
            { $match: paidOrderBaseMatch },
            { $group: { _id: null, total: { $sum: '$paid_amount' } } },
          ]),
          Refund.aggregate([
            {
              $match: {
                status: 'COMPLETED',
                $or: [
                  { completed_at: { $gte: startDate, $lte: endDate } },
                  { completed_at: null, updated_at: { $gte: startDate, $lte: endDate } },
                ],
              },
            },
            { $group: { _id: null, total: { $sum: '$refund_amount' }, count: { $sum: 1 } } },
          ]),
          Refund.aggregate([
            {
              $match: {
                status: 'COMPLETED',
                $or: [
                  { completed_at: { $gte: previousStartDate, $lte: previousEndDate } },
                  { completed_at: null, updated_at: { $gte: previousStartDate, $lte: previousEndDate } },
                ],
              },
            },
            { $group: { _id: null, total: { $sum: '$refund_amount' } } },
          ]),
        ])
      : Promise.resolve(null),
  ]);

  const byStatus = {
    PENDING_PAYMENT: 0,
    DEPOSIT_CONFIRMED: 0,
    CONFIRMED: 0,
    AWAITING_STAFF: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };
  let totalOrdersInPeriod = 0;
  for (const row of orderStatusAgg) {
    if (Object.prototype.hasOwnProperty.call(byStatus, row._id)) {
      byStatus[row._id] = row.count;
    }
    totalOrdersInPeriod += row.count;
  }

  const tourByStatus = { ACTIVE: 0, DRAFT: 0, INACTIVE: 0 };
  let totalTours = 0;
  for (const row of tourStatusAgg) {
    if (Object.prototype.hasOwnProperty.call(tourByStatus, row._id)) {
      tourByStatus[row._id] = row.count;
    }
    totalTours += row.count;
  }

  let revenue = null;
  if (includeRevenue && revenueStats) {
    const [curPaidAgg, prevPaidAgg, allTimePaidAgg, curRefundAgg, prevRefundAgg] = revenueStats;
    const grossRevenue = roundMoney(curPaidAgg[0]?.total || 0);
    const refundedAmount = roundMoney(curRefundAgg[0]?.total || 0);
    const netRevenue = Math.max(0, grossRevenue - refundedAmount);

    const prevGross = roundMoney(prevPaidAgg[0]?.total || 0);
    const prevRefund = roundMoney(prevRefundAgg[0]?.total || 0);
    const prevNet = Math.max(0, prevGross - prevRefund);

    revenue = {
      gross_revenue: grossRevenue,
      refunded_amount: refundedAmount,
      refund_count: curRefundAgg[0]?.count || 0,
      net_revenue: netRevenue,
      all_time_gross_revenue: roundMoney(allTimePaidAgg[0]?.total || 0),
      previous_period_net_revenue: prevNet,
      growth_percent: calcGrowthPercent(netRevenue, prevNet),
    };
  }

  const topTours = topToursAgg.map((item) => {
    const entry = {
      tour_id: item._id,
      tour_name: item.tour_name || 'Tour du lịch',
      tour_code: item.tour_code || '',
      order_count: item.order_count || 0,
      passenger_count: item.passenger_count || 0,
    };
    if (includeRevenue) {
      entry.revenue = roundMoney(item.revenue || 0);
    }
    return entry;
  });

  return {
    range: {
      from: startDate.toISOString(),
      to: endDate.toISOString(),
      preset: range.preset,
    },
    can_view_revenue: Boolean(includeRevenue),
    revenue,
    orders: {
      total_in_period: totalOrdersInPeriod,
      total_all_time: totalOrdersAllTime,
      paid_in_period: paidOrdersInPeriod,
      by_status: byStatus,
      previous_period_total: previousPeriodOrders,
      growth_percent: calcGrowthPercent(totalOrdersInPeriod, previousPeriodOrders),
    },
    customers: {
      total: totalCustomers,
      active: activeCustomers,
      new_in_period: newCustomersInPeriod,
      previous_period_new: prevNewCustomers,
      growth_percent: calcGrowthPercent(newCustomersInPeriod, prevNewCustomers),
    },
    tours: {
      total: totalTours,
      active: tourByStatus.ACTIVE,
      draft: tourByStatus.DRAFT,
      inactive: tourByStatus.INACTIVE,
      hot_count: hotToursCount,
      top_tours: topTours,
    },
  };
}

/**
 * Tổng hợp chuỗi dữ liệu biểu đồ doanh thu theo ngày hoặc tháng (yêu cầu quyền `dashboard.revenue`).
 */
async function getRevenueChart({ from, to, preset, granularity } = {}) {
  const range = resolveDateRange({ from, to, preset, granularity });
  const { startDate, endDate } = range;
  const resolvedGranularity = range.granularity;
  const dateFormat = resolvedGranularity === 'month' ? '%Y-%m' : '%Y-%m-%d';

  const [orderAgg, refundAgg] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          created_at: { $gte: startDate, $lte: endDate },
          order_status: { $ne: 'CANCELLED' },
          payment_status: { $in: PAID_PAYMENT_STATUSES },
          paid_amount: { $gt: 0 },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: dateFormat,
              date: '$created_at',
              timezone: DEFAULT_TIMEZONE,
            },
          },
          gross_revenue: { $sum: '$paid_amount' },
          order_count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Refund.aggregate([
      {
        $match: {
          status: 'COMPLETED',
          $or: [
            { completed_at: { $gte: startDate, $lte: endDate } },
            { completed_at: null, updated_at: { $gte: startDate, $lte: endDate } },
          ],
        },
      },
      {
        $addFields: {
          effective_date: { $ifNull: ['$completed_at', '$updated_at'] },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: dateFormat,
              date: '$effective_date',
              timezone: DEFAULT_TIMEZONE,
            },
          },
          refunded_amount: { $sum: '$refund_amount' },
          refund_count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const orderMap = new Map(orderAgg.map((row) => [row._id, row]));
  const refundMap = new Map(refundAgg.map((row) => [row._id, row]));
  const buckets = buildTimeBuckets(startDate, endDate, resolvedGranularity);

  let totalGross = 0;
  let totalRefunded = 0;
  let totalOrders = 0;

  const series = buckets.map(({ key, label }) => {
    const orderBucket = orderMap.get(key);
    const refundBucket = refundMap.get(key);
    const gross = roundMoney(orderBucket?.gross_revenue || 0);
    const refunded = roundMoney(refundBucket?.refunded_amount || 0);
    const net = Math.max(0, gross - refunded);
    const orderCount = orderBucket?.order_count || 0;

    totalGross += gross;
    totalRefunded += refunded;
    totalOrders += orderCount;

    return {
      key,
      label,
      gross_revenue: gross,
      refunded_amount: refunded,
      net_revenue: net,
      order_count: orderCount,
    };
  });

  return {
    range: {
      from: startDate.toISOString(),
      to: endDate.toISOString(),
      preset: range.preset,
      granularity: resolvedGranularity,
    },
    totals: {
      gross_revenue: totalGross,
      refunded_amount: totalRefunded,
      net_revenue: Math.max(0, totalGross - totalRefunded),
      paid_order_count: totalOrders,
    },
    series,
  };
}

module.exports = {
  resolveDateRange,
  calcGrowthPercent,
  buildTimeBuckets,
  getDashboardSummary,
  getRevenueChart,
};
